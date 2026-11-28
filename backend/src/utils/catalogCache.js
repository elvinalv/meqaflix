const { Schema, model } = require('mongoose')

const snapshot = model(
  'CatalogSnapshot',
  new Schema({
    _id: String,
    value: { type: Schema.Types.Mixed, required: true },
    fetchedAt: { type: Date, required: true, expires: '7d' },
  }),
)

const pending = new Map()

async function refresh(key, load, freshForMs) {
  const stored = await snapshot.findById(key).lean()
  if (stored && Date.now() - stored.fetchedAt.getTime() < freshForMs) return stored.value
  let value
  try {
    value = await load()
  } catch (error) {
    if (stored && error.publicCode === 'catalog') return stored.value
    throw error
  }
  await snapshot.updateOne({ _id: key }, { $set: { value, fetchedAt: new Date() } }, { upsert: true })
  return value
}

async function cached(key, load, { freshForMs = 15 * 60_000 } = {}) {
  if (pending.has(key)) return pending.get(key)
  const promise = refresh(key, load, freshForMs)
  pending.set(key, promise)
  try {
    return await promise
  } finally {
    pending.delete(key)
  }
}

module.exports = { cached }
