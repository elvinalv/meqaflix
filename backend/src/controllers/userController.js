const { User, Comment } = require('../models')
const { publicUser } = require('./authController')
const { title } = require('../utils/title')
const { fail, found, objectId } = require('../utils/validate')
const { LegacyMovie } = require('../models')
const { key } = require('../routes/legacyRoutes')

async function getWatchlist(req, res) {
  const user = await User.findById(req.user.id).select('favorites')
  res.json(user.favorites.toObject().reverse())
}

async function addFavorite(userId, type, id) {
  const movie = await title(type, id)
  const entry = {
    id,
    type,
    title: movie.title,
    year: movie.year,
    genres: movie.genres,
    poster: movie.poster,
    rating: movie.rating,
  }
  await User.updateOne(
    { _id: userId, favorites: { $not: { $elemMatch: { id, type } } } },
    {
      $push: {
        favorites: entry,
        notifications: { kind: 'favorite', title: movie.title, link: '/' + type + '/' + id },
      },
    },
  )
}

async function toggleWatchlist(req, res) {
  const movie = found(await LegacyMovie.findOne(key(req.params.movieId)))
  const id = movie.imdbId || 'local-' + (movie.legacyId ?? movie.id)
  const removed = await User.updateOne(
    { _id: req.user.id, favorites: { $elemMatch: { id, type: movie.type } } },
    { $pull: { favorites: { id, type: movie.type } } },
  )
  if (!removed.modifiedCount) await addFavorite(req.user.id, movie.type, id)
  const user = await User.findById(req.user.id).select('favorites')
  res.json({ added: !removed.modifiedCount, watchlist: user.favorites })
}

async function getAllUsers(req, res) {
  const users = await User.find().select('name email role active createdAt').sort({ createdAt: -1 })
  res.json(users.map(publicUser))
}

async function manageUser(req, res) {
  const id = objectId(req.params.id)
  if (id === req.user.id) fail(400, 'self')
  const changes = {}
  if ('active' in req.body) {
    if (typeof req.body.active !== 'boolean') fail(400, 'invalid')
    if (req.body.active && (await User.exists({ _id: id, needsReset: true }))) fail(400, 'reset')
    changes.active = req.body.active
  }
  if ('role' in req.body) {
    if (!['admin', 'user'].includes(req.body.role)) fail(400, 'invalid')
    changes.role = req.body.role
  }
  if (!Object.keys(changes).length) fail(400, 'invalid')
  const update = { $set: changes, $inc: { version: 1 } }
  if (changes.role) update.$push = { notifications: { kind: 'role' } }
  const user = found(await User.findByIdAndUpdate(id, update, { returnDocument: 'after' }))
  res.json({ user: publicUser(user) })
}

async function deleteUser(req, res) {
  const id = objectId(req.params.id)
  if (id === req.user.id) fail(400, 'self')
  found(await User.findByIdAndUpdate(id, { active: false }))
  await Comment.deleteMany({ user: id })
  await User.deleteOne({ _id: id })
  res.sendStatus(204)
}

async function dashboard(req, res) {
  const [user, comments, commentCount] = await Promise.all([
    User.findById(req.user.id).select('favorites notifications'),
    Comment.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(8).lean(),
    Comment.countDocuments({ user: req.user.id }),
  ])
  const activity = [
    ...user.favorites
      .slice(-8)
      .map((x) => ({ kind: 'favorite', title: x.title, link: '/' + x.type + '/' + x.id, date: x.addedAt })),
    ...comments.map((x) => ({
      kind: 'comment',
      title: x.title,
      link: '/' + x.type + '/' + x.movieId,
      date: x.createdAt,
    })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 8)
  res.json({
    favorites: user.favorites.length,
    comments: commentCount,
    activity,
    notices: user.notifications.slice(-4).reverse(),
  })
}

module.exports = {
  getWatchlist,
  addFavorite,
  toggleWatchlist,
  getAllUsers,
  manageUser,
  deleteUser,
  dashboard,
}
