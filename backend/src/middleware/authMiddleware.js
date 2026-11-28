const jwt = require('jsonwebtoken')
const { User } = require('../models')
const { fail } = require('../utils/validate')

const cookie = 'meqaflix_session'
function setSession(res, user) {
  const token = jwt.sign({ sub: String(user._id), v: user.version }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  })
  res.cookie(cookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 86400000,
    path: '/',
  })
  return token
}

async function verifyToken(req, res, next) {
  const token =
    req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1] ||
    req.headers.cookie
      ?.split(/;\s*/)
      .find((value) => value.startsWith(cookie + '='))
      ?.slice(cookie.length + 1)
  let claims
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    fail(401, 'session')
  }
  if (typeof claims.sub !== 'string' || !/^[a-f0-9]{24}$/.test(claims.sub)) fail(401, 'session')
  req.user = await User.findOne({ _id: claims.sub, active: true, version: claims.v }).select(
    'name email role createdAt version',
  )
  if (!req.user) fail(401, 'session')
  next()
}

function isAdmin(req, res, next) {
  if (req.user.role !== 'admin') fail(403, 'forbidden')
  next()
}

module.exports = { cookie, setSession, verifyToken, isAdmin }
