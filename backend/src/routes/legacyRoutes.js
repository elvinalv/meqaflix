const router = require('express').Router()
const { LegacyMovie, User, Comment } = require('../models')
const { fail, found, string, objectId } = require('../utils/validate')
const { verifyToken, isAdmin } = require('../middleware/authMiddleware')

function key(id) {
  return /^\d{1,12}$/.test(id) ? { legacyId: Number(id) } : { _id: objectId(id) }
}

function shape(movie) {
  const id = String(movie.legacyId ?? movie._id)
  return {
    id: 'local-' + id,
    type: movie.type,
    title: movie.title,
    year: String(movie.releaseYear ?? ''),
    genres: (movie.genre || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    description: movie.description || '',
    poster: movie.posterUrl || '',
    backdrop: movie.backdropUrl || '',
    rating: '',
    runtime: movie.duration || '',
    released: '',
    cast: [],
    director: [],
  }
}

async function localMovie(type, id) {
  return shape(found(await LegacyMovie.findOne({ ...key(id.slice(6)), type })))
}

function legacy(movie) {
  return { ...movie.toObject(), id: movie.legacyId ?? movie.id }
}

function fields(body, partial) {
  const values = {}
  for (const field of [
    'title',
    'description',
    'genre',
    'posterUrl',
    'backdropUrl',
    'trailerUrl',
    'duration',
  ]) {
    if (body[field] !== undefined)
      values[field] = string(body[field], 1, field === 'description' ? 5000 : 1000)
    if (!partial && ['title', 'description', 'genre', 'posterUrl'].includes(field) && !values[field])
      fail(400, 'invalid')
    if (field.endsWith('Url') && values[field] && !/^https?:\/\//.test(values[field])) fail(400, 'invalid')
  }
  if (body.type !== undefined) {
    if (!['movie', 'series'].includes(body.type)) fail(400, 'invalid')
    values.type = body.type
  }
  for (const [field, min, max] of [
    ['releaseYear', 1888, 2100],
    ['rating', 0, 10],
  ]) {
    if (body[field] === undefined && (partial || field === 'rating')) continue
    const value = Number(body[field])
    if (
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (field === 'releaseYear' && !Number.isInteger(value))
    )
      fail(400, 'invalid')
    values[field] = value
  }
  if (body.isFeatured !== undefined) {
    if (typeof body.isFeatured !== 'boolean') fail(400, 'invalid')
    values.isFeatured = body.isFeatured
  }
  return values
}

router.get('/', async (req, res) => {
  const filter = {}
  const match = (value) => ({
    $regex: string(value, 1, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    $options: 'i',
  })
  if (req.query.type) {
    if (!['movie', 'series'].includes(req.query.type)) fail(400, 'invalid')
    filter.type = req.query.type
  }
  if (req.query.genre) filter.genre = match(req.query.genre)
  if (req.query.search)
    filter.$or = ['title', 'description', 'genre'].map((field) => ({ [field]: match(req.query.search) }))
  if (req.query.featured !== undefined) {
    if (!['true', '1', 'false', '0'].includes(req.query.featured)) fail(400, 'invalid')
    filter.isFeatured = ['true', '1'].includes(req.query.featured)
  }
  res.json((await LegacyMovie.find(filter).sort({ createdAt: -1 })).map(legacy))
})
router.get('/:id', async (req, res) => res.json(legacy(found(await LegacyMovie.findOne(key(req.params.id))))))
router.use(verifyToken, isAdmin)
router.post('/', async (req, res) =>
  res.status(201).json({ movie: legacy(await LegacyMovie.create(fields(req.body, false))) }),
)
router.put('/:id', async (req, res) => {
  const movie = found(
    await LegacyMovie.findOneAndUpdate(key(req.params.id), fields(req.body, true), {
      returnDocument: 'after',
    }),
  )
  res.json({ movie: legacy(movie) })
})
router.delete('/:id', async (req, res) => {
  const movie = found(await LegacyMovie.findOne(key(req.params.id)))
  const id = shape(movie).id
  await User.updateMany({ 'favorites.id': id }, { $pull: { favorites: { id } } })
  await Comment.deleteMany({ movieId: id })
  await movie.deleteOne()
  res.sendStatus(204)
})

module.exports = { router, localMovie, key, shape }
