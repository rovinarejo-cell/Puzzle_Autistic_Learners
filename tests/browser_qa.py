"""Exercise account isolation and shared progress against a running Node-backed preview."""

import argparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright


def run(browser, base):
    suffix = uuid4().hex[:10]
    password = 'Demo-password-123'
    teacher_context = browser.new_context()
    learner_context = browser.new_context()
    outsider_context = browser.new_context()
    teacher = teacher_context.new_page()
    student = learner_context.new_page()
    outsider = outsider_context.new_page()
    errors = []
    for page in (teacher, student, outsider):
        page.on('pageerror', lambda error: errors.append(str(error)))

    def button(page, title):
        return page.get_by_role('button', name=title, exact=True)

    def register(page, username, name):
        page.goto(base + '/teacher/sign-in')
        button(page, 'Register as a teacher').click()
        page.get_by_label('Display name').fill(name)
        page.get_by_label('Email or username').fill(username)
        page.get_by_label('Password', exact=True).fill(password)
        button(page, 'Create teacher account').click()
        expect(page.get_by_role('heading', name='Teacher dashboard')).to_be_visible()

    student.goto(base + '/domains/pattern/play')
    expect(student.get_by_role('heading', name='Learner sign-in')).to_be_visible()
    assert '/learner/sign-in' in student.url
    register(teacher, 'teacher-' + suffix, 'Teacher Demo')
    button(teacher, 'Create learner account').click()
    username = 'river-' + suffix
    teacher.get_by_label('Learner username').fill(username)
    teacher.get_by_label('Display name or pseudonym').fill('River Demo')
    for label, option in [('Age group', '8–10'), ('Preferred visual theme', 'Soft blue'),
                          ('Preferred instruction format', 'Pictures and text'), ('Preferred response method', 'Choose an answer')]:
        teacher.get_by_label(label, exact=True).select_option(option)
    button(teacher, 'Save learner profile').click()
    code_label = teacher.get_by_role('status').locator('p').filter(has_text='Access code:')
    expect(code_label).to_be_visible()
    code = code_label.locator('strong').inner_text()
    teacher.get_by_role('link', name='Review activity', exact=True).click()

    student.get_by_label('Username', exact=True).fill(username)
    student.get_by_label('Access code', exact=True).fill(code)
    button(student, 'Sign in').click()
    expect(student.get_by_role('heading', name='Shape partners')).to_be_visible()
    button(student, 'Show hint').click()
    student.get_by_role('radio', name='Square', exact=True).check()
    button(student, 'Check answer').click()
    button(student, 'Try again').click()
    student.get_by_role('radio', name='Circle', exact=True).check()
    button(student, 'Check answer').click()
    expect(student.get_by_role('status')).to_contain_text('Well done')
    button(student, 'End session').click()
    expect(student.get_by_role('heading', name='Session complete')).to_be_visible()
    expect(teacher.locator('summary').filter(has_text='2 responses recorded')).to_be_visible(timeout=12000)
    teacher.locator('summary').filter(has_text='2 responses recorded').click()
    expect(teacher.get_by_text('Level 1 · Attempt 2 · Correct response')).to_be_visible()
    teacher.reload()
    expect(teacher.locator('summary').filter(has_text='2 responses recorded')).to_be_visible()

    register(outsider, 'outsider-' + suffix, 'Other Teacher')
    outsider.goto(teacher.url)
    expect(outsider.get_by_text('This learner profile is unavailable.')).to_be_visible()
    student.goto(base + '/teacher')
    expect(student.get_by_role('heading', name='Teacher sign-in')).to_be_visible()

    teacher.goto(base + '/teacher')
    teacher.get_by_role('link', name='Set up activity', exact=True).click()
    button(teacher, 'Accept suggested activity').click()
    activity_url = teacher.get_by_role('link', name='Open learner activity link').get_attribute('href')
    student.goto(base + activity_url)
    expect(student.get_by_role('heading', name='Shape partners')).to_be_visible()
    student.get_by_role('radio', name='Circle', exact=True).check()
    button(student, 'Check answer').click()
    button(student, 'Continue').click()
    expect(teacher.get_by_text('Ready for facilitator selection.')).to_be_visible(timeout=12000)
    button(teacher, 'Accept suggested activity').click()
    expect(student.get_by_role('heading', name='A colour gap')).to_be_visible(timeout=12000)
    button(teacher, 'End session').click()
    expect(student.get_by_role('heading', name='Session complete')).to_be_visible(timeout=12000)
    teacher.goto(base + '/teacher')
    teacher.once('dialog', lambda dialog: dialog.accept())
    button(teacher, 'Generate new access code').click()
    code_notice = teacher.get_by_role('status').filter(has_text='Access code:')
    expect(code_notice).to_be_focused()
    new_code = code_notice.locator('p').filter(has_text='Access code:').locator('strong').inner_text()
    assert new_code != code
    student.goto(base + '/learner/progress')
    expect(student.get_by_role('heading', name='Learner sign-in')).to_be_visible()
    student.get_by_label('Username', exact=True).fill(username)
    student.get_by_label('Access code', exact=True).fill(code)
    button(student, 'Sign in').click()
    expect(student.get_by_role('alert')).to_contain_text('incorrect')
    student.get_by_label('Access code', exact=True).fill(new_code)
    button(student, 'Sign in').click()
    expect(student.get_by_role('heading', name='Your progress')).to_be_visible()
    expect(student.locator('summary').filter(has_text='2 responses recorded')).to_be_visible()
    assert not errors, errors
    print('PASS: registration, learner code, role redirects, separate browser profiles, live progress, ownership, and facilitated play.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', default='http://127.0.0.1:4173')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        try:
            run(browser, args.base_url.rstrip('/'))
        finally:
            browser.close()


if __name__ == '__main__':
    main()
