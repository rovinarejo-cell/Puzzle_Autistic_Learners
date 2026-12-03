"""Run the integrated prototype workflows against a running Vite build."""

import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def link(page, name):
    return page.get_by_role('link', name=name, exact=True)


def heading(page, name):
    return page.get_by_role('heading', name=name, exact=True)


def answer(page, option):
    page.get_by_role('radio', name=option, exact=True).check()
    button(page, 'Check answer').click()


def records(page):
    return page.evaluate("""Object.keys(localStorage)
      .filter(key => key.startsWith('puzzle-grove.response-session.v1.'))
      .map(key => JSON.parse(localStorage.getItem(key)))""")


def session_for(page, domain):
    return next(item for item in records(page) if item['domain'] == domain)


def metric(container, label, value):
    detail = container.locator('dt').get_by_text(label, exact=True).locator('xpath=following-sibling::dd')
    expect(detail).to_have_text(str(value))


def run(browser, base, screenshots):
    console_errors = []
    bad_requests = []
    expected_origin = urlsplit(base).netloc

    def watch(context):
        def watch_page(page):
            page.set_default_timeout(7000)
            page.on('pageerror', lambda error: console_errors.append(str(error)))
            page.on('console', lambda message: console_errors.append(f'{message.text} ({message.location})') if message.type == 'error' else None)
        context.on('page', watch_page)
        context.on('response', lambda response: bad_requests.append(f'{response.status} {response.url}') if response.status >= 400 else None)
        context.on('requestfailed', lambda request: bad_requests.append(f'{request.failure} {request.url}')
                   if request.failure != 'net::ERR_ABORTED' else None)
        context.on('request', lambda request: bad_requests.append(f'Unexpected external request: {request.url}')
                   if urlsplit(request.url).netloc != expected_origin else None)
        return context

    def capture(page, name):
        if screenshots:
            page.screenshot(path=str(screenshots / f'{name}.png'), full_page=True, animations='disabled')

    context = watch(browser.new_context(viewport={'width': 1440, 'height': 1000}))
    page = context.new_page()
    page.goto(base + '/')
    page.keyboard.press('Tab')
    expect(link(page, 'Skip to content')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.get_by_role('main')).to_be_focused()
    page.mouse.click(4, 180)
    capture(page, '01-welcome')
    link(page, 'Get started').click()
    expect(page.get_by_role('main')).to_be_focused()
    button(page, 'Continue as teacher').click()
    expect(heading(page, 'Facilitator sign-in')).to_be_visible()
    button(page, 'Register facilitator').click()
    page.get_by_label('Name', exact=True).fill('Teacher Demo')
    page.get_by_label('Role', exact=True).select_option('Teacher')
    button(page, 'Save facilitator profile').click()
    expect(heading(page, 'Teacher dashboard')).to_be_visible()
    button(page, 'Create learner profile').click()
    expect(page.get_by_label('Display name or pseudonym')).to_be_focused()
    button(page, 'Save learner profile').click()
    expect(heading(page, 'New learner profile')).to_be_visible()
    page.get_by_label('Display name or pseudonym').fill('  River Demo  ')
    for name, selection in (
        ('Age group', '8–10'), ('Preferred visual theme', 'Soft blue'),
        ('Preferred instruction format', 'Pictures and text'), ('Preferred response method', 'Choose an answer'),
    ):
        page.get_by_label(name, exact=True).select_option(selection)
    button(page, 'Save learner profile').click()
    button(page, 'Select River Demo').click()
    review_path = link(page, 'View selected learner’s progress').get_attribute('href')
    with context.expect_page() as review_tab:
        page.evaluate('path => window.open(path)', review_path)
    review = review_tab.value
    expect(heading(review, 'Learner activity')).to_be_visible()
    page.goto(base + '/roles')
    button(page, 'Continue as learner').click()
    button(page, 'Sign in as River Demo').click()
    expect(heading(page, 'Welcome, River Demo')).to_be_visible()
    page.reload()
    expect(heading(page, 'Welcome, River Demo')).to_be_visible()
    capture(page, '02-learner-dashboard')
    print('PASS 1: learner creation, validation, selection, dashboard, and refresh', flush=True)

    link(page, 'Browse reasoning areas').click()
    capture(page, '03-reasoning-domains')
    link(page, 'Start Pattern Recognition').click()
    expect(heading(page, 'Shape partners')).to_be_visible()
    expect(page.get_by_label('Activity steps')).to_be_visible()
    expect(button(page, 'Check answer')).to_be_disabled()
    button(page, 'Show hint').click()
    expect(page.locator('mark')).to_contain_text('Look at the first two shapes')
    expect(page.locator('#puzzle-instruction')).to_have_class('play-instruction instruction-highlight')
    capture(page, '04-puzzle-and-visual-hint')
    answer(page, 'Square')
    expect(page.get_by_role('status')).to_contain_text('Good try')
    button(page, 'Show steps').click()
    expect(page.locator('.support-panel ol li')).to_have_count(3)
    button(page, 'Show example').click()
    expect(page.get_by_text('Worked example with different items')).to_be_visible()
    button(page, 'Repeat instruction').click()
    expect(page.locator('#puzzle-instruction')).to_be_focused()
    button(page, 'Try again').click()
    answer(page, 'Circle')
    expect(page.get_by_role('status')).to_contain_text('Well done!')
    button(page, 'End session').click()
    metric(page.locator('.session-activity'), 'Activities completed', 1)
    metric(page.locator('.session-activity'), 'Responses recorded', 2)
    expect(page.get_by_text('Guided support · 1')).to_be_visible()
    expect(heading(page, 'Next suggested activity')).to_be_visible()
    capture(page, '05-session-summary')
    metric(review.locator('.progress-metrics'), 'Puzzles completed', 1)
    review.close()
    saved = session_for(page, 'pattern')
    assert [attempt['correct'] for attempt in saved['attempts']] == [False, True]
    assert [attempt['attemptNumber'] for attempt in saved['attempts']] == [1, 2]
    assert len(saved['hints']) == 1
    assert {item['support'] for item in saved['supportUses']} == {
        'visual-hint', 'guided', 'demonstration', 'repeat-instruction',
    }
    page.reload()
    assert any(session == saved for session in records(page))
    print('PASS 2: pattern response, hint, retry, support log, and reload', flush=True)

    page.goto(base + '/domains/sequence/play')
    slot = lambda pos: page.get_by_role('list', name='Answer positions').get_by_role('button', name=f'Position {pos}')
    for item, position in [('Seed', 1), ('Seedling', 2)]:
        button(page, item).focus()
        page.keyboard.press('Enter')
        slot(position).focus()
        page.keyboard.press('Enter')
    button(page, 'Flowering plant').drag_to(slot(3))
    expect(slot(3)).to_contain_text('Flowering plant')
    button(page, 'Check answer').click()
    expect(page.get_by_role('status')).to_contain_text('Well done')
    button(page, 'End session').click()
    assert session_for(page, 'sequence')['attempts'][0]['response']['itemOrder'] == ['Seed', 'Seedling', 'Flowering plant']

    def put(picture, group, drag=False):
        piece = page.locator('.group-pieces').get_by_role('button', name=picture)
        tray = page.locator('.group-bins').get_by_role('button', name=group)
        if drag:
            piece.drag_to(tray)
        else:
            piece.click()
            tray.click()

    page.goto(base + '/domains/classification/play')
    expect(page.locator('.puzzle-glyph').first).to_have_attribute('aria-hidden', 'true')
    for index, (picture, group) in enumerate([
        ('Apple', 'Fruits'), ('Banana', 'Fruits'), ('Car', 'Vehicles'),
        ('Bus', 'Vehicles'), ('Book', 'School items'), ('Pencil', 'School items'),
    ]):
        put(picture, group, drag=index == 0)
    button(page, 'Check answer').click()
    expect(page.get_by_role('status')).to_contain_text('Well done')
    button(page, 'End session').click()
    assert session_for(page, 'classification')['attempts'][0]['response']['groups']['Apple'] == 'Fruits'

    page.goto(base + '/domains/flexibility/play')
    cards = ['small blue circle', 'large blue square', 'large green circle',
             'small green triangle', 'small orange square', 'large orange triangle']
    for label in cards:
        put(label, 'Fits this rule' if label in cards[:2] else 'Does not fit')
    button(page, 'Check answer').click()
    button(page, 'Choose a different rule').click()
    answer(page, 'shape is circle')
    button(page, 'Sort with the new rule').click()
    for label in cards:
        put(label, 'Fits this rule' if label in (cards[0], cards[2]) else 'Does not fit')
    button(page, 'Check answer').click()
    expect(page.get_by_role('status')).to_contain_text('Well done')
    button(page, 'End session').click()
    assert [item['response']['step'] for item in session_for(page, 'flexibility')['attempts']] == [
        'first-sort', 'alternative-rule', 'next-sort',
    ]
    print('PASS 3: pattern, sequencing, classification, and both flexibility rules', flush=True)

    for wrong, hints, expected, first_offer in (
        (0, 0, 'Independent', 'Show hint'),
        (1, 0, 'Visual hint', 'Show hint'),
        (2, 0, 'Guided support', 'Show steps'),
        (0, 3, 'Guided support', 'Show steps'),
        (4, 0, 'Demonstration', 'Show example'),
    ):
        isolated = watch(browser.new_context(viewport={'width': 390, 'height': 900}))
        player = isolated.new_page()
        player.goto(base + '/domains/pattern/play')
        reason = player.locator('.play-decision summary')
        reason.click()
        expect(player.get_by_text('Rule: Insufficient data', exact=False)).to_be_visible()
        for _ in range(hints):
            button(player, 'Show hint').click()
            button(player, 'Hide hint').click()
        for _ in range(wrong):
            answer(player, 'Square')
            button(player, 'Try again').click()
        for option in ('Circle', 'Blue', 'Shell'):
            answer(player, option)
            button(player, 'Continue').click()
        support = player.get_by_role('region', name='Optional puzzle support')
        expect(support).to_contain_text(f'Recommended support: {expected}')
        expect(support.get_by_role('button').first).to_have_text(first_offer)
        expect(player.locator('.support-panel')).to_be_hidden()
        if wrong == hints == 0:
            answer(player, '4 dots')
            button(player, 'Continue').click()
            expect(heading(player, 'Pairs of colour')).to_be_visible()
            expect(player.get_by_text('Rule: Consistent success', exact=False)).to_be_visible()
        if wrong == 1:
            expect(player.get_by_text('Rule: Developing performance', exact=False)).to_be_visible()
        if wrong >= 2 or hints >= 3:
            expect(player.get_by_text('Rule: Additional support', exact=False)).to_be_visible()
        if wrong == 4:
            player.get_by_text('Display settings', exact=True).click()
            player.get_by_label('Text size', exact=True).select_option('extra-large')
            player.get_by_role('checkbox', name='Reduce motion').check()
            assert player.evaluate('document.documentElement.scrollWidth <= innerWidth')
            answer(player, '4 dots')
            expect(player.get_by_role('status')).to_contain_text('Well done')
            assert not records(player)[0].get('supportUses')
            player.reload()
            expect(player.locator('.play-page')).to_have_attribute('data-text-size', 'extra-large')
            expect(player.locator('.play-page')).to_have_attribute('data-reduced-motion', 'true')
        isolated.close()
    assert all(session_for(page, domain)['adaptationDecisions'][0]['rule'] == 'insufficient-data'
               for domain in ('sequence', 'classification', 'flexibility'))
    print('PASS 4–5: adaptive branches, domain isolation, optional support, independent completion, and accessibility settings', flush=True)

    page.goto(base + '/learner/progress')
    metrics = page.locator('.progress-metrics')
    for name, value in (
        ('Puzzles attempted', 4), ('Puzzles completed', 4), ('Correct first attempts', 3),
        ('Completed after hints or retries', 1), ('Hints used', 1),
    ):
        metric(metrics, name, value)
    series = page.locator('figure').filter(has_text='Correct and incorrect responses by domain')
    expect(series.locator('li').filter(has_text='Cognitive Flexibility').locator('.chart-line strong').first).to_have_text('3')
    expect(series.locator('li').filter(has_text='Pattern Recognition').locator('.chart-line strong').last).to_have_text('1')
    expect(series.locator('li').filter(has_text='Cognitive Flexibility').locator('.chart-bar').first).to_have_attribute('style', 'width: 100%;')
    for title in ('Puzzles attempted by domain', 'Difficulty levels attempted over sessions', 'Hint usage over time'):
        expect(page.locator('figcaption').get_by_text(title, exact=True)).to_be_visible()
    capture(page, '06-learner-progress')
    print('PASS 6: known progress totals, chart values, hints, and session summary', flush=True)

    page.goto(base + '/teacher')
    expect(page.get_by_text('Selected learner: River Demo', exact=True)).to_be_visible()
    capture(page, '07-teacher-dashboard')
    link(page, 'Inspect puzzle library').click()
    expect(page.get_by_role('status')).to_have_text('61 of 61 puzzles')
    page.get_by_label('Reasoning area', exact=True).select_option('flexibility')
    page.get_by_label('Difficulty', exact=True).select_option('3')
    expect(page.get_by_role('status')).to_have_text('5 of 61 puzzles')
    page.locator('summary').first.click()
    capture(page, '08-puzzle-library')
    page.goto(base + '/teacher')
    link(page, 'Set up activity').click()
    page.get_by_label('Reasoning domain', exact=True).select_option('pattern')
    page.get_by_label('Starting difficulty', exact=True).select_option('2')
    expect(page.get_by_text('Pairs of colour · Level 2', exact=True)).to_be_visible()
    capture(page, '09-facilitator-selection')
    button(page, 'Accept suggested activity').click()
    with context.expect_page() as learner_tab:
        link(page, 'Open learner activity (new tab)').click()
    learner = learner_tab.value
    expect(heading(learner, 'Pairs of colour')).to_be_visible()
    expect(button(learner, 'Accept suggested activity')).to_have_count(0)
    answer(learner, 'Blue')
    button(learner, 'Continue').click()
    expect(learner.get_by_text('Your facilitator will choose the next activity.')).to_be_visible()
    expect(page.locator('.facilitator-panel').filter(has_text='Next suggested activity').locator('.adaptation-details')).to_be_visible()
    alternatives = page.get_by_label('Choose another available puzzle', exact=True)
    alternative_id = alternatives.locator('option').nth(1).get_attribute('value')
    alternatives.select_option(alternative_id)
    button(page, 'Use selected puzzle').click()
    expect(learner.get_by_text('Puzzle 2 of 5')).to_be_visible()
    learner.reload()
    expect(learner.get_by_text('Puzzle 2 of 5')).to_be_visible()
    button(page, 'End session').click()
    expect(heading(learner, 'Session complete')).to_be_visible()
    link(page, 'Review learner activity').click()
    page.get_by_label('Filter activity by reasoning domain').select_option('pattern')
    page.locator('summary').first.click()
    expect(heading(page, 'Responses recorded')).to_be_visible()
    expect(heading(page, 'Difficulty adaptation history')).to_be_visible()
    expect(page.get_by_text(f'Facilitator chose {alternative_id}', exact=False)).to_be_visible()
    capture(page, '10-facilitator-review')
    page.goto(base + '/teacher/adaptation')
    expect(heading(page, 'Adaptation history')).to_be_visible()
    print('PASS 7: facilitator review, explanation, approval, override, separate tab, and end session', flush=True)

    for width in (1440, 768, 390):
        page.set_viewport_size({'width': width, 'height': 900})
        for path in ['/', '/roles', '/learner', '/learner/progress', '/teacher', '/teacher/puzzles',
                     '/teacher/adaptation', '/domains', '/domains/pattern/play',
                     '/domains/sequence/play', '/domains/classification/play', '/domains/flexibility/play',
                     '/teacher/learners/unknown/activity', '/teacher/learners/unknown/setup',
                     '/teacher/sessions/unknown', '/learner/facilitated/unknown', '/missing']:
            response = page.goto(base + path)
            assert response and response.ok, path
            expect(page.get_by_role('main').get_by_role('heading', level=1)).to_have_count(1)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, path)
    page.goto(base + '/domains/unknown/play')
    expect(heading(page, 'Reasoning area not found')).to_be_visible()

    page.goto(base + '/teacher/sign-in')
    button(page, 'Sign in as Teacher Demo').click()
    expect(heading(page, 'Teacher dashboard')).to_be_visible()
    page.goto(base + '/learner/sign-in')
    button(page, 'Register learner').click()
    page.get_by_label('Display name or pseudonym').fill('Sky Demo')
    for label, option in (('Age group', '8–10'), ('Preferred visual theme', 'Soft blue'),
                          ('Preferred instruction format', 'Short text'), ('Preferred response method', 'Choose an answer')):
        page.get_by_label(label, exact=True).select_option(option)
    button(page, 'Save learner profile').click()
    expect(heading(page, 'Welcome, Sky Demo')).to_be_visible()
    page.goto(base + '/teacher')
    expect(page.get_by_text('Selected learner: River Demo')).to_be_visible()
    open_learner = context.new_page()
    open_learner.goto(base + '/domains/pattern/play')
    page.once('dialog', lambda dialog: dialog.dismiss())
    button(page, 'Reset demonstration data').click()
    expect(heading(page, 'River Demo')).to_be_visible()
    page.once('dialog', lambda dialog: dialog.accept())
    button(page, 'Reset demonstration data').click()
    expect(heading(page, 'River Demo')).to_have_count(0)
    expect(heading(open_learner, 'Session unavailable')).to_be_visible()
    assert records(page) == []
    assert not console_errors, console_errors
    assert not bad_requests, bad_requests
    print('PASS technical browser checks: error-free routes, no missing assets or external requests, responsive layout, and reset across open tabs', flush=True)
    context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', default='http://127.0.0.1:4173')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        try:
            run(browser, args.base_url.rstrip('/'), args.screenshots)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
