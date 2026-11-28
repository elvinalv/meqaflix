const { LegacyMovie } = require('../models')
const { fail } = require('../utils/validate')
const { findMovies, movieDetails } = require('../utils/catalog')

async function localize(movies) {
  if (!movies.length) return movies
  const rows = await LegacyMovie.find({ imdbId: { $in: movies.map((movie) => movie.id) } })
    .select('imdbId description')
    .lean()
  const descriptions = new Map(rows.map((row) => [row.imdbId, row.description]))
  return movies.map((movie) => ({ ...movie, descriptionAz: descriptions.get(movie.id) || '' }))
}

async function getMovies(req, res) {
  const { type = 'movie', q = '', genre = '', page = '1' } = req.query
  if (
    !['movie', 'series'].includes(type) ||
    typeof q !== 'string' ||
    typeof genre !== 'string' ||
    q.length > 160 ||
    genre.length > 40 ||
    typeof page !== 'string' ||
    !/^[1-9]\d{0,3}$/.test(page)
  )
    fail(400, 'invalid')
  const { items, hasNext } = await findMovies(type, Number(page), q.trim(), genre.trim())
  res.json({ items: await localize(items), hasNext })
}

async function getMovie(type, id) {
  const movie = await movieDetails(type, id)
  const [localized] = await localize([movie])
  return localized
}

async function getMovieById(req, res) {
  res.json(await getMovie(req.params.type, req.params.id))
}

module.exports = { getMovies, getMovie, getMovieById }
