const { isObjectIdOrHexString } = require('mongoose')

function fail(status, code) {
  throw Object.assign(new Error(code), { status, publicCode: code })
}

function string(value, min, max) {
  if (typeof value !== 'string') fail(400, 'invalid')
  const text = value.trim()
  if (text.length < min || text.length > max) fail(400, 'invalid')
  return text
}

function email(value) {
  const address = string(value, 3, 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) fail(400, 'email')
  return address
}

function password(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72) fail(400, 'password')
  return value
}

function objectId(value) {
  if (!isObjectIdOrHexString(value)) fail(404, 'missing')
  return value
}

function found(value) {
  if (!value) fail(404, 'missing')
  return value
}

module.exports = { fail, string, email, password, objectId, found }
