const { test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const mongoose = require('mongoose')

test('OMDb provider uses title details, editorial IDs, search pagination, genres and persisted cache', async () => {
  const db = 'meqaflix_test_' + randomUUID().replaceAll('-', '')
  const key = randomUUID()
  const requests = []
  const upstream = http.createServer((req, res) => {
    const params = new URL(req.url, 'http://localhost').searchParams
    requests.push(params)
    let data
    if (params.get('apikey') !== key) data = { Response: 'False', Error: 'Invalid API key!' }
    else if (params.has('s')) {
      data =
        params.get('s') === 'absent'
          ? { Response: 'False', Error: 'Movie not found!' }
          : { Response: 'True', Search: [{ imdbID: 'tt0816692' }], totalResults: '11' }
    } else
      data = {
        Response: 'True',
        Type: 'movie',
        imdbID: params.get('i'),
        Title: 'Fixture',
        Year: '2014',
        Genre: 'Drama, Sci-Fi',
        imdbRating: '8.7',
        Director: 'Fixture director',
        Actors: 'Fixture actor',
        Plot: 'Fixture plot',
        Runtime: '169 min',
        Released: '07 Nov 2014',
        Poster: 'N/A',
      }
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
  })
  upstream.listen(0, '127.0.0.1')
  await once(upstream, 'listening')
  try {
    process.env.OMDB_BASE_URL = 'http://127.0.0.1:' + upstream.address().port
    process.env.OMDB_API_KEY = key
    process.env.CATALOG_PROVIDER = 'omdb'
    await mongoose.connect('mongodb://127.0.0.1:27017/' + db)
    const { findMovies, movieDetails } = require('../src/utils/catalog')
    const selection = await findMovies('movie', 1, '', 'Drama')
    assert.equal(selection.items.length, 4)
    const first = await findMovies('movie', 1, 'space', '')
    assert.equal(first.hasNext, true)
    assert.equal(first.items[0].rating, '8.7')
    assert.equal((await findMovies('movie', 2, 'space', '')).hasNext, false)
    assert.deepEqual((await findMovies('movie', 1, 'absent', '')).items, [])
    assert.deepEqual((await findMovies('movie', 1, 'space', 'Comedy')).items, [])
    const before = requests.length
    const details = await movieDetails('movie', 'tt0816692')
    assert.equal(details.released, '2014-11-07')
    assert.equal(details.poster, '')
    assert.equal(requests.length, before)
    delete process.env.OMDB_API_KEY
    await assert.rejects(() => movieDetails('movie', 'tt0816692'), { publicCode: 'catalog' })
  } finally {
    await new Promise((resolve) => upstream.close(resolve))
    if (mongoose.connection.name === db) await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  }
})
