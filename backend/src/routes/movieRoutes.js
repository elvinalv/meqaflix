const express = require('express')
const { getMovies, getMovieById } = require('../controllers/movieController')

const router = express.Router()

router.get('/', getMovies)
router.get('/:type/:id', getMovieById)

module.exports = router
