const { fail } = require('./validate')
const { cached } = require('./catalogCache')

const source = (process.env.CINEMETA_BASE_URL || 'https://v3-cinemeta.strem.io').replace(/\/$/, '')
const editorial = require('./editorial')
const omdbOnly =
  process.env.CATALOG_PROVIDER === 'omdb' ||
  (!process.env.CATALOG_PROVIDER && process.env.NODE_ENV === 'production')
const rowsPerPage = 18
const upstreamPageSize = 50

function text(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const result = String(value).trim()
  return result === 'N/A' ? '' : result
}

function list(value) {
  const values = Array.isArray(value) ? value : text(value).split(',')
  return values.map(text).filter(Boolean)
}

async function readJson(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8_000) })
      if (response.status === 404) return null
      if (response.ok) return await response.json()
      if (response.status < 500) break
    } catch {
      if (attempt === 1) break
    }
  }
  fail(503, 'catalog')
}

function toMovie(meta) {
  return {
    id: meta.id,
    type: meta.type,
    title: text(meta.name),
    year: text(meta.releaseInfo || meta.year),
    poster: text(meta.poster),
    backdrop: text(meta.background),
    genres: list(meta.genres || meta.genre),
    rating: text(meta.imdbRating),
    description: text(meta.description),
    cast: list(meta.cast),
    director: list(meta.director),
    runtime: text(meta.runtime),
    released: text(meta.released).slice(0, 10),
  }
}

async function omdbDetails(type, id) {
  if (!process.env.OMDB_API_KEY) return null
  const url = new URL(process.env.OMDB_BASE_URL || 'https://www.omdbapi.com/')
  url.search = new URLSearchParams({ apikey: process.env.OMDB_API_KEY, i: id, plot: 'full' })
  const movie = await readJson(url)
  if (movie?.Response === 'False' && !/not found|incorrect imdb id/i.test(movie.Error)) fail(503, 'catalog')
  if (movie?.Response !== 'True' || movie.Type !== type || movie.imdbID !== id) return null
  const released = Date.parse(text(movie.Released) + ' 00:00:00 GMT')
  return {
    id,
    type,
    title: text(movie.Title),
    year: text(movie.Year),
    poster: text(movie.Poster),
    backdrop: '',
    genres: list(movie.Genre),
    rating: text(movie.imdbRating),
    description: text(movie.Plot),
    cast: list(movie.Actors),
    director: list(movie.Director),
    runtime: text(movie.Runtime),
    released: Number.isNaN(released) ? '' : new Date(released).toISOString().slice(0, 10),
  }
}

async function movieDetails(type, id) {
  if (!['movie', 'series'].includes(type) || !/^tt\d{7,10}$/.test(id)) fail(400, 'invalid')
  if (omdbOnly) {
    if (!process.env.OMDB_API_KEY) fail(503, 'catalog')
    return cached(
      'omdb/' + type + '/' + id,
      async () => {
        const movie = await omdbDetails(type, id)
        if (!movie) fail(404, 'missing')
        return movie
      },
      { freshForMs: 24 * 60 * 60_000 },
    )
  }
  return cached(type + '/' + id, async () => {
    const [cinemeta, omdb] = await Promise.allSettled([
      readJson(source + '/meta/' + type + '/' + id + '.json'),
      omdbDetails(type, id),
    ])
    const meta = cinemeta.status === 'fulfilled' ? cinemeta.value?.meta : null
    const original = meta?.id === id && meta.type === type ? toMovie(meta) : null
    const extra = omdb.status === 'fulfilled' ? omdb.value : null
    if (!original) {
      if (extra) return extra
      if (cinemeta.status === 'rejected') throw cinemeta.reason
      fail(404, 'missing')
    }
    if (extra) {
      for (const field of [
        'title',
        'year',
        'rating',
        'description',
        'runtime',
        'released',
        'poster',
        'director',
        'cast',
        'genres',
      ]) {
        if (extra[field].length) original[field] = extra[field]
      }
    }
    return original
  })
}

async function catalogBatch(type, extras) {
  const path = '/catalog/' + type + '/top/' + extras + '.json'
  return cached(path, async () => {
    const data = await readJson(source + path)
    if (!Array.isArray(data?.metas)) fail(503, 'catalog')
    return {
      items: data.metas.filter((item) => item.type === type && /^tt\d{7,10}$/.test(item.id)).map(toMovie),
      more: data.hasMore === true,
    }
  })
}

async function search(type, query, genre) {
  const { items } = await catalogBatch(type, 'search=' + encodeURIComponent(query))
  if (!genre) return items
  const results = []
  for (let start = 0; start < items.length; start += 5) {
    const batch = items.slice(start, start + 5)
    const movies = await Promise.all(batch.map((movie) => movieDetails(type, movie.id)))
    results.push(...movies.filter((movie) => movie.genres.includes(genre)))
  }
  return results
}

async function omdbEditorial(type, page, genre) {
  const titles = Object.entries(editorial[type]).filter(([, genres]) => !genre || genres.includes(genre))
  const offset = (page - 1) * rowsPerPage
  const items = await Promise.all(
    titles.slice(offset, offset + rowsPerPage).map(async ([id]) => {
      try {
        return await movieDetails(type, id)
      } catch (error) {
        if (error.publicCode === 'missing') return null
        throw error
      }
    }),
  )
  return { items: items.filter(Boolean), hasNext: offset + rowsPerPage < titles.length }
}

async function omdbCatalog(type, page, query, genre) {
  if (!process.env.OMDB_API_KEY) fail(503, 'catalog')
  if (!query) return omdbEditorial(type, page, genre)
  if (page > 100) return { items: [], hasNext: false }
  const response = await cached('omdb/search/' + JSON.stringify([type, query, page]), async () => {
    const url = new URL(process.env.OMDB_BASE_URL || 'https://www.omdbapi.com/')
    url.search = new URLSearchParams({
      apikey: process.env.OMDB_API_KEY,
      s: query,
      type,
      page: String(page),
    })
    const result = await readJson(url)
    if (result?.Response === 'False' && /not found/i.test(result.Error))
      return { Search: [], totalResults: 0 }
    if (result?.Response === 'False' && /too many results/i.test(result.Error)) fail(400, 'specific')
    if (!Array.isArray(result?.Search)) fail(503, 'catalog')
    return result
  })
  const items = await Promise.all(response.Search.map(({ imdbID }) => movieDetails(type, imdbID)))
  const hasNext = page < 100 && page * 10 < Number(response.totalResults)
  return { items: genre ? items.filter((movie) => movie.genres.includes(genre)) : items, hasNext }
}

async function findMovies(type, page, query, genre) {
  if (omdbOnly) return omdbCatalog(type, page, query, genre)
  if (query) {
    const results = await search(type, query, genre)
    const offset = (page - 1) * rowsPerPage
    return {
      items: results.slice(offset, offset + rowsPerPage),
      hasNext: offset + rowsPerPage < results.length,
    }
  }

  const pagesPerBatch = Math.ceil(upstreamPageSize / rowsPerPage)
  const batchIndex = Math.floor((page - 1) / pagesPerBatch)
  const skip = batchIndex * upstreamPageSize
  const params = (genre ? 'genre=' + encodeURIComponent(genre) + '&' : '') + 'skip=' + skip
  const batch = await catalogBatch(type, params)
  const offset = ((page - 1) % pagesPerBatch) * rowsPerPage
  return {
    items: batch.items.slice(offset, offset + rowsPerPage),
    hasNext: offset + rowsPerPage < batch.items.length || batch.more,
  }
}

module.exports = { movieDetails, findMovies }
