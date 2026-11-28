const { before, after, test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID, randomBytes } = require('node:crypto')
const { once } = require('node:events')
const mongoose = require('mongoose')

const database = 'meqaflix_test_' + randomUUID().replaceAll('-', '')
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/' + database
process.env.JWT_SECRET = randomBytes(48).toString('hex')
process.env.NODE_ENV = 'test'

const { app } = require('../server')
const { connect } = require('../src/config/database')
const { User } = require('../src/models')
let server
let base
let admin

async function request(method, path, status, actor, body) {
  const headers = {}
  if (actor?.token) headers.Authorization = 'Bearer ' + actor.token
  if (actor?.cookie) headers.Cookie = actor.cookie
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) })
  assert.equal(response.status, status, method + ' ' + path)
  if (status === 204) return
  return response.json()
}

async function register() {
  const input = { name: 'Test Member', email: randomUUID() + '@example.invalid', password: randomUUID() }
  const session = await request('POST', '/auth/register', 201, null, { ...input, role: 'admin' })
  assert.equal(session.user.role, 'user')
  assert.equal('password' in session.user, false)
  return { ...session, input }
}

async function createTitle(type = 'movie') {
  const input = {
    type,
    title: 'Film ' + randomUUID(),
    description: 'Test description',
    genre: 'Drama, Mystery',
    releaseYear: 2020,
    rating: 7.2,
    posterUrl: 'https://example.invalid/poster.jpg',
  }
  const { movie } = await request('POST', '/movies', 201, admin, input)
  return { ...movie, ref: type + '/local-' + movie.id }
}

before(async () => {
  await connect()
  assert.equal(mongoose.connection.db.databaseName, database)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port + '/api'
  const account = await register()
  await User.updateOne({ _id: account.user.id }, { $set: { role: 'admin' } })
  admin = await request('POST', '/auth/login', 200, null, account.input)
})

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  if (mongoose.connection.readyState === 1 && mongoose.connection.db.databaseName === database) {
    await mongoose.connection.db.dropDatabase()
  }
  await mongoose.disconnect()
})

test('registration validates input, session persists, and password changes revoke previous sessions', async () => {
  assert.equal((await request('GET', '/health', 200)).status, 'ok')
  assert.equal((await request('GET', '/auth/session', 200)).user, null)
  await request('POST', '/auth/register', 400, null, { email: 'invalid' })
  const user = await register()
  await request('POST', '/auth/register', 409, null, user.input)
  const loginResponse = await fetch(base + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user.input),
  })
  assert.equal(loginResponse.status, 200)
  const sessionCookie = loginResponse.headers
    .getSetCookie()
    .find((value) => value.startsWith('meqaflix_session='))
  assert.ok(sessionCookie?.includes('HttpOnly'))
  const cookie = { cookie: sessionCookie.split(';')[0] }
  assert.equal((await request('GET', '/auth/session', 200, cookie)).user.id, user.user.id)
  const name = 'Updated Member'
  const email = randomUUID() + '@example.invalid'
  const edited = await request('PATCH', '/auth/me', 200, user, { email, name, role: 'admin' })
  assert.equal(edited.user.name, name)
  assert.equal(edited.user.role, 'user')
  assert.equal((await request('GET', '/auth/me', 200, user)).user.email, email)
  const newPassword = randomUUID()
  await request('PUT', '/auth/password', 400, user, { currentPassword: randomUUID(), newPassword })
  const changed = await request('PUT', '/auth/password', 200, user, {
    currentPassword: user.input.password,
    newPassword,
  })
  await request('GET', '/auth/me', 401, user)
  await request('POST', '/auth/login', 401, null, { email, password: user.input.password })
  const login = await request('POST', '/auth/login', 200, null, { email, password: newPassword })
  assert.equal(login.user.name, name)
  await request('POST', '/auth/logout', 204, changed)
  await request('GET', '/auth/me', 401, login)
})

test('admins manage roles and account status, and reset-locked accounts stay locked', async () => {
  const user = await register()
  const route = '/users/' + user.user.id + '/role'
  await request('GET', '/admin/stats', 401)
  await request('GET', '/users', 403, user)
  await request('GET', '/admin/comments', 403, user)
  await request('PATCH', route, 403, user, { role: 'admin' })
  await request('PATCH', '/users/' + admin.user.id + '/role', 400, admin, { role: 'user' })
  await request('PATCH', route, 400, admin, { role: 'unknown' })
  assert.equal((await request('PATCH', route, 200, admin, { role: 'admin' })).user.role, 'admin')
  await request('GET', '/users', 401, user)
  const promoted = await request('POST', '/auth/login', 200, null, user.input)
  assert.ok((await request('GET', '/users', 200, promoted)).some((item) => item.id === user.user.id))
  await request('PATCH', route, 200, admin, { role: 'user', active: false })
  await request('GET', '/users', 401, promoted)
  await request('POST', '/auth/login', 401, null, user.input)
  await User.updateOne({ _id: user.user.id }, { needsReset: true })
  await request('PATCH', route, 400, admin, { active: true })
})

test('movie and series favorites are account-scoped, persistent and idempotent', async () => {
  const user = await register()
  const other = await register()
  const movie = await createTitle()
  const series = await createTitle('series')
  const favorite = '/users/watchlist/'
  await request('PUT', favorite + movie.ref, 401)
  await Promise.all([
    request('PUT', favorite + movie.ref, 204, user),
    request('PUT', favorite + movie.ref, 204, user),
  ])
  await request('PUT', favorite + series.ref, 204, user)
  const login = await request('POST', '/auth/login', 200, null, user.input)
  const items = await request('GET', '/users/watchlist', 200, login)
  assert.deepEqual(items.map((x) => x.title).sort(), [movie.title, series.title].sort())
  assert.deepEqual(await request('GET', '/users/watchlist', 200, other), [])
  assert.equal((await request('GET', '/users/dashboard', 200, user)).favorites, 2)
  await request('DELETE', favorite + movie.ref, 204, user)
  await request('DELETE', favorite + movie.ref, 204, user)
  assert.deepEqual(
    (await request('GET', '/users/watchlist', 200, user)).map((x) => x.type),
    ['series'],
  )
})

test('comments support owner edits and removal, moderator deletion and public reads', async () => {
  const author = await register()
  const other = await register()
  const movie = await createTitle()
  const route = '/comments/' + movie.ref
  await request('POST', route, 401, null, { body: 'Test review' })
  await request('POST', route, 400, author, { body: ' ' })
  const comment = await request('POST', route, 201, author, { body: 'Test review' })
  const item = '/comments/' + comment.id
  await request('PATCH', item, 403, other, { body: 'New review' })
  await request('DELETE', item, 403, other)
  await request('PATCH', item, 204, author, { body: 'Edited review' })
  const entries = await request('GET', route, 200)
  assert.equal(entries[0].body, 'Edited review')
  assert.equal(entries[0].user.name, author.input.name)
  assert.ok((await request('GET', '/admin/comments', 200, admin)).some((x) => x._id === comment.id))
  await request('DELETE', item, 204, admin)
  const own = await request('POST', route, 201, author, { body: 'Another review' })
  await request('DELETE', '/comments/' + own.id, 204, author)
  assert.deepEqual(await request('GET', route, 200), [])
})

test('news moves through draft, edit, publication, withdrawal and deletion', async () => {
  const user = await register()
  const draft = { title: 'Test article', body: 'Article text', published: false }
  await request('POST', '/admin/news', 403, user, draft)
  const saved = await request('POST', '/admin/news', 201, admin, draft)
  const detail = '/news/' + saved._id
  assert.ok((await request('GET', '/admin/news', 200, admin)).some((x) => x._id === saved._id))
  await request('GET', detail, 404)
  assert.ok(!(await request('GET', '/news', 200)).some((x) => x._id === saved._id))
  await request('PUT', '/admin' + detail, 200, admin, {
    ...draft,
    title: 'Published article',
    published: true,
  })
  assert.equal((await request('GET', detail, 200)).title, 'Published article')
  assert.ok((await request('GET', '/news', 200)).some((x) => x._id === saved._id && x.publishedAt))
  await request('PUT', '/admin' + detail, 200, admin, draft)
  await request('GET', detail, 404)
  await request('DELETE', '/admin' + detail, 204, admin)
  await request('DELETE', '/admin' + detail, 404, admin)
})

test('notifications come from account events and can be read or deleted only within that account', async () => {
  const user = await register()
  const other = await register()
  const route = '/users/notifications'
  await request('PATCH', '/auth/me', 200, user, { name: 'Changed name', email: user.input.email })
  const notices = await request('GET', route, 200, user)
  assert.deepEqual(
    notices.map((x) => x.kind),
    ['profile', 'welcome'],
  )
  assert.ok(notices.every((x) => !x.read))
  const id = route + '/' + notices[0]._id
  await request('PATCH', id, 204, other)
  await request('DELETE', id, 204, other)
  assert.deepEqual(await request('GET', route, 200, user), notices)
  await request('PATCH', id, 204, user)
  assert.equal((await request('GET', route, 200, user)).filter((x) => !x.read).length, 1)
  await request('PATCH', route, 204, user)
  assert.ok((await request('GET', route, 200, user)).every((x) => x.read))
  await request('DELETE', id, 204, user)
  assert.equal((await request('GET', route, 200, user)).length, 1)
})

test('statistics and activity reflect stored records and user deletion cascades', async () => {
  const start = await request('GET', '/admin/stats', 200, admin)
  const user = await register()
  const title = await createTitle()
  await request('POST', '/comments/' + title.ref, 201, user, { body: 'Statistics review' })
  await request('PUT', '/users/watchlist/' + title.ref, 204, user)
  await request('POST', '/admin/news', 201, admin, {
    title: 'Journal',
    body: 'Article body',
    published: true,
  })
  const dashboard = await request('GET', '/users/dashboard', 200, user)
  assert.equal(dashboard.favorites, 1)
  assert.equal(dashboard.comments, 1)
  assert.deepEqual(dashboard.activity.map((x) => x.kind).sort(), ['comment', 'favorite'])
  assert.ok(dashboard.notices.some((x) => x.kind === 'favorite'))
  const updated = await request('GET', '/admin/stats', 200, admin)
  for (const key of ['users', 'comments', 'news', 'favorites']) assert.equal(updated[key], start[key] + 1)
  assert.equal(updated.series.length, 7)
  assert.equal(
    updated.series.reduce((total, day) => total + day.comments, 0),
    updated.comments,
  )
  await request('DELETE', '/users/' + admin.user.id, 400, admin)
  await request('DELETE', '/users/' + user.user.id, 204, admin)
  await request('GET', '/auth/me', 401, user)
  assert.deepEqual(await request('GET', '/comments/' + title.ref, 200), [])
  const end = await request('GET', '/admin/stats', 200, admin)
  for (const key of ['users', 'comments', 'favorites']) assert.equal(end[key], start[key])
})

test('legacy title CRUD, filtering, watchlist toggle and deletion stay compatible', async () => {
  const user = await register()
  const movie = await createTitle()
  const item = '/movies/' + movie.id
  await request('PUT', item, 403, user, { title: 'Renamed' })
  const updated = await request('PUT', item, 200, admin, { isFeatured: true })
  assert.equal(updated.movie.isFeatured, true)
  const result = await request(
    'GET',
    '/movies?type=movie&genre=Drama&featured=true&search=' + encodeURIComponent(movie.title),
    200,
  )
  assert.deepEqual(
    result.map((x) => x.id),
    [movie.id],
  )
  assert.equal((await request('GET', item, 200)).title, movie.title)
  assert.equal((await request('GET', '/catalog/' + movie.ref, 200)).title, movie.title)
  const toggle = '/users/watchlist/' + movie.id
  assert.equal((await request('POST', toggle, 200, user)).added, true)
  assert.equal((await request('POST', toggle, 200, user)).added, false)
  await request('PUT', '/users/watchlist/' + movie.ref, 204, user)
  await request('POST', '/comments/' + movie.ref, 201, user, { body: 'Legacy review' })
  await request('DELETE', item, 204, admin)
  await request('GET', item, 404)
  assert.deepEqual(await request('GET', '/users/watchlist', 200, user), [])
  assert.deepEqual(await request('GET', '/comments/' + movie.ref, 200), [])
})
