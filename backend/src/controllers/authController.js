const bcrypt = require('bcryptjs')
const { User } = require('../models')
const { setSession, cookie } = require('../middleware/authMiddleware')
const { string, email, password, fail } = require('../utils/validate')

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active ?? true,
    createdAt: user.createdAt,
  }
}

async function register(req, res) {
  const name = string(req.body.name, 2, 80)
  const address = email(req.body.email)
  const hash = await bcrypt.hash(password(req.body.password), 12)
  const user = await User.create({
    name,
    email: address,
    password: hash,
    notifications: [{ kind: 'welcome' }],
  })
  res.status(201).json({ user: publicUser(user), token: setSession(res, user) })
}

async function login(req, res) {
  const address = email(req.body.email)
  const input = req.body.password
  if (typeof input !== 'string' || !input || Buffer.byteLength(input) > 72) fail(401, 'credentials')
  const user = await User.findOne({ email: address, active: true, needsReset: { $ne: true } }).select(
    '+password',
  )
  if (!user || !(await bcrypt.compare(input, user.password))) fail(401, 'credentials')
  res.json({ user: publicUser(user), token: setSession(res, user) })
}

function getMe(req, res) {
  res.json({ user: publicUser(req.user) })
}

async function editProfile(req, res) {
  const data = { name: string(req.body.name, 2, 80), email: email(req.body.email) }
  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      $set: data,
      $push: { notifications: { kind: 'profile' } },
    },
    { returnDocument: 'after' },
  )
  res.json({ user: publicUser(user) })
}

async function changePassword(req, res) {
  const next = password(req.body.newPassword)
  const user = await User.findById(req.user.id).select('+password')
  if (
    typeof req.body.currentPassword !== 'string' ||
    !(await bcrypt.compare(req.body.currentPassword, user.password))
  )
    fail(400, 'currentPassword')
  const updated = await User.findOneAndUpdate(
    { _id: user._id, password: user.password },
    {
      $set: { password: await bcrypt.hash(next, 12) },
      $inc: { version: 1 },
      $push: { notifications: { kind: 'password' } },
    },
    { returnDocument: 'after' },
  )
  if (!updated) fail(409, 'conflict')
  res.json({ token: setSession(res, updated), user: publicUser(updated) })
}

async function logout(req, res) {
  await User.updateOne({ _id: req.user.id, version: req.user.version }, { $inc: { version: 1 } })
  res.clearCookie(cookie, { path: '/' }).sendStatus(204)
}

module.exports = { publicUser, register, login, getMe, editProfile, changePassword, logout }
