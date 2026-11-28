const { localMovie } = require('../routes/legacyRoutes')
const { getMovie } = require('../controllers/movieController')
const { fail } = require('./validate')

function checkTitle(type, id) {
  if (!['movie', 'series'].includes(type) || !/^(tt\d{5,12}|local-(\d{1,12}|[a-f0-9]{24}))$/.test(id))
    fail(400, 'invalid')
}

async function title(type, id) {
  checkTitle(type, id)
  return id.startsWith('local-') ? localMovie(type, id) : getMovie(type, id)
}

module.exports = { title, checkTitle }
