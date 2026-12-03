import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const cookieName = 'puzzle_grove_session'
const sessionAge = 12 * 60 * 60
const digest = value => createHash('sha256').update(value).digest('hex')
const encodeSecret = (value, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(value, salt, 64).toString('hex')
const validSecret = (value, stored) => {
  const [salt, hash] = stored.split(':')
  const derived = Buffer.from(encodeSecret(value, salt).split(':')[1], 'hex')
  return timingSafeEqual(derived, Buffer.from(hash, 'hex'))
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

function name(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 60) fail(400, 'Enter a name of up to 60 characters.')
  return value.trim()
}

function username(value) {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9._@+-]{2,79}$/i.test(value.trim())) {
    fail(400, 'Enter a username or email address with 3–80 characters.')
  }
  return value.trim().toLowerCase()
}

async function body(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) fail(415, 'Send JSON.')
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 512_000) fail(413, 'The request is too large.')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) } catch { fail(400, 'Invalid request.') }
}

export function createAccountsApi(file = process.env.PUZZLE_DB || '.puzzle-grove/accounts.sqlite') {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, role TEXT NOT NULL,
      owner TEXT REFERENCES accounts(id), secret TEXT NOT NULL, profile TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sign_ins (token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY, learner TEXT NOT NULL REFERENCES accounts(id), revision INTEGER NOT NULL, record TEXT NOT NULL
    );
  `)
  const accountByName = db.prepare('SELECT * FROM accounts WHERE username = ?')
  const accountById = db.prepare('SELECT * FROM accounts WHERE id = ?')
  const addAccount = db.prepare('INSERT INTO accounts VALUES (?, ?, ?, ?, ?, ?)')
  const lookupSignIn = db.prepare('SELECT accounts.* FROM sign_ins JOIN accounts ON accounts.id = sign_ins.account WHERE token = ? AND expires > ?')
  const activityById = db.prepare('SELECT * FROM activities WHERE id = ?')
  const limit = new Map()
  const invalidHash = encodeSecret(randomUUID())

  function sessionCookie(raw, req, ttl = sessionAge) {
    return `${cookieName}=${raw}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ttl}${req.socket.encrypted || process.env.PUZZLE_SECURE_COOKIE === '1' ? '; Secure' : ''}`
  }

  function signIn(account, req, res) {
    const raw = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sign_ins WHERE expires <= ?').run(Date.now())
    db.prepare('INSERT INTO sign_ins VALUES (?, ?, ?)').run(digest(raw), account.id, Date.now() + sessionAge * 1000)
    res.setHeader('Set-Cookie', sessionCookie(raw, req))
    return workspace(account)
  }

  function scopedLearner(actor, id) {
    const learner = accountById.get(id)
    if (!learner || learner.role !== 'learner' || (actor.role === 'teacher' ? learner.owner !== actor.id : learner.id !== actor.id)) {
      fail(404, 'Learner not found.')
    }
    return learner
  }

  function workspace(actor) {
    const learners = actor.role === 'teacher'
      ? db.prepare("SELECT * FROM accounts WHERE role = 'learner' AND owner = ? ORDER BY username").all(actor.id)
      : [actor]
    const rows = actor.role === 'teacher'
      ? db.prepare('SELECT activities.* FROM activities JOIN accounts ON accounts.id = activities.learner WHERE accounts.owner = ?').all(actor.id)
      : db.prepare('SELECT * FROM activities WHERE learner = ?').all(actor.id)
    return {
      account: { id: actor.id, username: actor.username, role: actor.role },
      profiles: { learners: learners.map(row => ({ ...JSON.parse(row.profile), username: row.username })),
        activeLearnerId: actor.role === 'learner' ? actor.id : null,
        facilitator: actor.role === 'teacher' ? JSON.parse(actor.profile) : null },
      activities: rows.map(row => ({ revision: row.revision, record: JSON.parse(row.record) })),
    }
  }

  function learnerProfile(value, id, createdAt) {
    const choices = {
      ageGroup: ['Under 6', '6–7', '8–10', '11 and over', 'Prefer not to say'],
      visualTheme: ['Soft lavender', 'Soft blue', 'Neutral'],
      instructionFormat: ['Short text', 'Pictures and text', 'Step by step'],
      responseMethod: ['Choose an answer', 'Arrange items', 'Type an answer'],
    }
    const profile = { id, createdAt, displayName: name(value?.displayName), demonstration: true }
    for (const [key, options] of Object.entries(choices)) {
      if (!options.includes(value?.[key])) fail(400, 'Choose a value for each learner setting.')
      profile[key] = value[key]
    }
    if (typeof value.interests === 'string') profile.interests = value.interests.trim().slice(0, 160)
    return profile
  }

  return async (req, res, next) => {
    const path = new URL(req.url, 'http://localhost').pathname
    if (!path.startsWith('/api/')) return next()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    const send = (payload, status = 200) => { res.statusCode = status; res.end(JSON.stringify(payload)) }
    try {
      const method = req.method
      const origin = req.headers.origin
      if (method !== 'GET' && origin && new URL(origin).host !== req.headers.host) fail(403, 'Request origin is not allowed.')
      const raw = req.headers.cookie?.match(new RegExp(`(?:^|; )${cookieName}=([a-f0-9]{64})(?:;|$)`))?.[1]
      const actor = raw ? lookupSignIn.get(digest(raw), Date.now()) : null

      if (method === 'POST' && (path === '/api/register' || path === '/api/login')) {
        const ip = req.socket.remoteAddress
        const current = limit.get(ip)
        const window = current && current.until > Date.now() ? current : { until: Date.now() + 60_000, attempts: 0 }
        if (++window.attempts > 20) fail(429, 'Too many attempts. Try again in a minute.')
        limit.set(ip, window)
        const data = await body(req)
        const login = username(data?.username)
        const secret = data?.password
        if (typeof secret !== 'string' || secret.length > 128) fail(400, 'Enter a valid password or access code.')
        if (path === '/api/register') {
          if (secret.length < 12) fail(400, 'Use a password with at least 12 characters.')
          if (accountByName.get(login)) fail(409, 'This username is already in use.')
          const id = randomUUID()
          addAccount.run(id, login, 'teacher', null, encodeSecret(secret), JSON.stringify({ id, name: name(data.name), role: 'Teacher' }))
          if (raw) db.prepare('DELETE FROM sign_ins WHERE token = ?').run(digest(raw))
          return send(signIn(accountById.get(id), req, res), 201)
        }
        const account = accountByName.get(login)
        const matches = validSecret(secret, account?.secret ?? invalidHash)
        if (!matches || !account || account.role !== data.role) fail(401, 'The username or password/access code is incorrect.')
        if (raw) db.prepare('DELETE FROM sign_ins WHERE token = ?').run(digest(raw))
        return send(signIn(account, req, res))
      }

      if (!actor) fail(401, 'Sign in to continue.')
      if (method === 'GET' && path === '/api/workspace') return send(workspace(actor))
      if (method === 'POST' && path === '/api/logout') {
        db.prepare('DELETE FROM sign_ins WHERE token = ?').run(digest(raw))
        res.setHeader('Set-Cookie', sessionCookie('', req, 0))
        return send({})
      }
      if (method === 'POST' && path === '/api/learners') {
        if (actor.role !== 'teacher') fail(403, 'Only teachers can create learner accounts.')
        const data = await body(req)
        const login = username(data?.username)
        if (accountByName.get(login)) fail(409, 'This username is already in use.')
        const id = randomUUID()
        const code = randomBytes(9).toString('base64url')
        const profile = learnerProfile(data.profile, id, new Date().toISOString())
        addAccount.run(id, login, 'learner', actor.id, encodeSecret(code), JSON.stringify(profile))
        return send({ ...workspace(actor), accessCode: code }, 201)
      }
      const accessPath = path.match(/^\/api\/learners\/([\w-]+)\/access-code$/)
      if (method === 'POST' && accessPath) {
        if (actor.role !== 'teacher') fail(403, 'Only teachers can issue access codes.')
        const learner = scopedLearner(actor, accessPath[1])
        const code = randomBytes(9).toString('base64url')
        const secret = encodeSecret(code)
        db.exec('BEGIN')
        try {
          db.prepare('UPDATE accounts SET secret = ? WHERE id = ?').run(secret, learner.id)
          db.prepare('DELETE FROM sign_ins WHERE account = ?').run(learner.id)
          db.exec('COMMIT')
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
        return send({ ...workspace(actor), accessCode: code })
      }
      const profilePath = path.match(/^\/api\/learners\/([\w-]+)$/)
      if (profilePath && method === 'PATCH') {
        const learner = scopedLearner(actor, profilePath[1])
        const data = await body(req)
        const previous = JSON.parse(learner.profile)
        const nextProfile = learnerProfile(actor.role === 'teacher' ? { ...previous, ...data } : {
          ...previous, visualTheme: data.visualTheme, instructionFormat: data.instructionFormat, responseMethod: data.responseMethod,
        }, learner.id, previous.createdAt)
        db.prepare('UPDATE accounts SET profile = ? WHERE id = ?').run(JSON.stringify(nextProfile), learner.id)
        return send(workspace(actor))
      }
      if (method === 'PATCH' && path === '/api/facilitator') {
        if (actor.role !== 'teacher') fail(403, 'Only teachers can edit this profile.')
        const data = await body(req)
        const role = data.role === 'Facilitator' ? 'Facilitator' : 'Teacher'
        db.prepare('UPDATE accounts SET profile = ? WHERE id = ?').run(JSON.stringify({ id: actor.id, name: name(data.name), role }), actor.id)
        return send(workspace(accountById.get(actor.id)))
      }
      if (method === 'PUT' && path === '/api/activity') {
        const { record, revision } = await body(req)
        if (!record || typeof record.sessionId !== 'string' || !/^[a-f0-9]{32}$/.test(record.sessionId) ||
            typeof record.learnerId !== 'string' || !Array.isArray(record.puzzles) || !Array.isArray(record.attempts) ||
            !Array.isArray(record.hints) || !Array.isArray(record.skippedPuzzleIds)) fail(400, 'Invalid puzzle session.')
        scopedLearner(actor, record.learnerId)
        const existing = activityById.get(record.sessionId)
        if (existing && existing.learner !== record.learnerId) fail(404, 'Activity not found.')
        if ((existing?.revision ?? 0) !== revision) fail(409, 'This activity changed. Refresh to view the latest version.')
        const previous = existing ? JSON.parse(existing.record) : null
        if (actor.role === 'teacher' && (!record.facilitated ||
            JSON.stringify(record.attempts) !== JSON.stringify(previous?.attempts ?? []) ||
            JSON.stringify(record.hints) !== JSON.stringify(previous?.hints ?? []) ||
            JSON.stringify(record.supportUses ?? []) !== JSON.stringify(previous?.supportUses ?? []) ||
            JSON.stringify(record.skippedPuzzleIds) !== JSON.stringify(previous?.skippedPuzzleIds ?? []))) {
          fail(403, 'Only learners can record their responses.')
        }
        if (actor.role === 'learner' && (Boolean(record.facilitated) !== Boolean(previous?.facilitated) ||
            (record.facilitated && (JSON.stringify(record.puzzles) !== JSON.stringify(previous.puzzles) ||
              JSON.stringify(record.adaptationDecisions) !== JSON.stringify(previous.adaptationDecisions))))) {
          fail(403, 'Only the facilitator can choose activities for this session.')
        }
        db.prepare('INSERT INTO activities VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, record = excluded.record')
          .run(record.sessionId, record.learnerId, revision + 1, JSON.stringify(record))
        return send({ revision: revision + 1 })
      }
      fail(404, 'Endpoint not found.')
    } catch (error) {
      if (!error.status) console.error(error)
      send({ error: error.status ? error.message : 'The request could not be saved.' }, error.status ?? 500)
    }
  }
}
