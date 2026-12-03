import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { createAccountsApi } from '../server/accounts.mjs'

test('role registration, teacher-issued learner credentials, account isolation and saved activity', async t => {
  const handler = createAccountsApi(':memory:')
  const server = createServer((req, res) => void handler(req, res, () => res.end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const endpoint = `http://127.0.0.1:${server.address().port}/api/`
  async function request(path, method = 'GET', payload, cookie) {
    const res = await fetch(endpoint + path, {
      method,
      headers: { ...(cookie ? { cookie } : {}), ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    })
    return { status: res.status, data: await res.json(), cookie: res.headers.get('set-cookie') }
  }
  const secret = 'fixture-password-only'
  const one = await request('register', 'POST', { username: 'teacher-one', password: secret, name: 'Teacher One', role: 'learner' })
  assert.equal(one.status, 201)
  assert.equal(one.data.account.role, 'teacher')
  assert.match(one.cookie, /HttpOnly; SameSite=Strict/)
  const cookie = one.cookie.split(';')[0]
  const two = await request('register', 'POST', { username: 'teacher-two', password: secret, name: 'Teacher Two' })
  const other = two.cookie.split(';')[0]
  const profile = { displayName: 'Cloud Demo', ageGroup: '8–10', visualTheme: 'Soft blue',
    instructionFormat: 'Short text', responseMethod: 'Choose an answer' }
  const created = await request('learners', 'POST', { username: 'cloud-demo', profile }, cookie)
  assert.equal(created.status, 201)
  const learner = created.data.profiles.learners[0]
  assert.equal(learner.username, 'cloud-demo')
  assert.ok(created.data.accessCode.length >= 12)
  assert.equal((await request('workspace', 'GET', undefined, other)).data.profiles.learners.length, 0)
  assert.equal((await request(`learners/${learner.id}`, 'PATCH', { displayName: 'Other' }, other)).status, 404)
  assert.equal((await request('login', 'POST', { username: 'cloud-demo', password: created.data.accessCode, role: 'teacher' })).status, 401)

  const signedLearner = await request('login', 'POST', { username: 'cloud-demo', password: created.data.accessCode, role: 'learner' })
  assert.equal(signedLearner.status, 200)
  const learnerCookie = signedLearner.cookie.split(';')[0]
  assert.equal((await request('learners', 'POST', { username: 'another', profile }, learnerCookie)).status, 403)
  const record = { sessionId: 'a'.repeat(32), learnerId: learner.id, domain: 'pattern', status: 'in-progress',
    startedAt: '2026-12-03T00:00:00Z', endedAt: null, attempts: [], puzzles: [], hints: [], skippedPuzzleIds: [] }
  assert.equal((await request('activity', 'PUT', { record, revision: 0 }, other)).status, 404)
  assert.equal((await request('activity', 'PUT', { record, revision: 0 }, learnerCookie)).status, 200)
  assert.equal((await request('activity', 'PUT', { record, revision: 0 }, learnerCookie)).status, 409)
  const teacherProgress = await request('workspace', 'GET', undefined, cookie)
  assert.deepEqual(teacherProgress.data.activities[0].record, record)
  assert.deepEqual((await request('workspace', 'GET', undefined, other)).data.activities, [])
  const rotate = `learners/${learner.id}/access-code`
  assert.equal((await request(rotate, 'POST', {}, learnerCookie)).status, 403)
  assert.equal((await request(rotate, 'POST', {}, other)).status, 404)
  const replacement = await request(rotate, 'POST', {}, cookie)
  assert.equal(replacement.status, 200)
  assert.notEqual(replacement.data.accessCode, created.data.accessCode)
  assert.deepEqual(replacement.data.activities[0].record, record)
  assert.equal((await request('workspace', 'GET', undefined, learnerCookie)).status, 401)
  assert.equal((await request('login', 'POST', { username: 'cloud-demo', password: created.data.accessCode, role: 'learner' })).status, 401)
  const newSignIn = await request('login', 'POST', { username: 'cloud-demo', password: replacement.data.accessCode, role: 'learner' })
  assert.equal(newSignIn.status, 200)
  assert.equal(newSignIn.data.account.id, learner.id)
  await request('logout', 'POST', undefined, newSignIn.cookie.split(';')[0])
  assert.equal((await request('workspace')).status, 401)
})
