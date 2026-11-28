const mongoose = require('mongoose')
const { User, Comment, News, LegacyMovie } = require('../models')

async function connect() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI tələb olunur.')
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
  await Promise.all([User.init(), Comment.init(), News.init(), LegacyMovie.init()])
}

module.exports = { connect }
