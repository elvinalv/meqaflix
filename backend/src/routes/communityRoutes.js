const router = require('express').Router()
const { Comment, News, User } = require('../models')
const { verifyToken, isAdmin } = require('../middleware/authMiddleware')
const { string, objectId, fail, found } = require('../utils/validate')
const { title, checkTitle } = require('../utils/title')

function comments(filter) {
  return Comment.find(filter).populate('user', 'name').sort({ createdAt: -1, _id: -1 }).lean()
}

router.get('/comments/:type/:id', async (req, res) => {
  const { type, id } = req.params
  checkTitle(type, id)
  res.json(await comments({ type, movieId: id }))
})
router.post('/comments/:type/:id', verifyToken, async (req, res) => {
  const body = string(req.body.body, 1, 1500)
  const { type, id } = req.params
  const movie = await title(type, id)
  const entry = await Comment.create({ user: req.user._id, type, movieId: id, title: movie.title, body })
  res.status(201).json({ id: entry.id })
})
router.patch('/comments/:id', verifyToken, async (req, res) => {
  const entry = found(await Comment.findById(objectId(req.params.id)))
  if (!entry.user.equals(req.user._id)) fail(403, 'forbidden')
  entry.body = string(req.body.body, 1, 1500)
  await entry.save()
  res.sendStatus(204)
})
router.delete('/comments/:id', verifyToken, async (req, res) => {
  const entry = found(await Comment.findById(objectId(req.params.id)))
  if (!entry.user.equals(req.user._id) && req.user.role !== 'admin') fail(403, 'forbidden')
  await entry.deleteOne()
  res.sendStatus(204)
})
router.get('/news', async (req, res) => {
  res.json(await News.find({ published: true }).sort({ publishedAt: -1 }).lean())
})
router.get('/news/:id', async (req, res) => {
  res.json(found(await News.findOne({ _id: objectId(req.params.id), published: true }).lean()))
})

router.use('/admin', verifyToken, isAdmin)
router.get('/admin/comments', async (req, res) => res.json(await comments({})))
router.get('/admin/news', async (req, res) => res.json(await News.find().sort({ updatedAt: -1 }).lean()))
function newsFields(body) {
  if (typeof body.published !== 'boolean') fail(400, 'invalid')
  return { title: string(body.title, 2, 160), body: string(body.body, 2, 25000), published: body.published }
}
router.post('/admin/news', async (req, res) => {
  const data = newsFields(req.body)
  res.status(201).json(await News.create({ ...data, publishedAt: data.published ? new Date() : null }))
})
router.put('/admin/news/:id', async (req, res) => {
  const data = newsFields(req.body)
  const post = found(await News.findById(objectId(req.params.id)))
  post.publishedAt = data.published ? post.publishedAt || new Date() : null
  Object.assign(post, data)
  await post.save()
  res.json(post)
})
router.delete('/admin/news/:id', async (req, res) => {
  found(await News.findByIdAndDelete(objectId(req.params.id)))
  res.sendStatus(204)
})
router.get('/admin/stats', async (req, res) => {
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10),
  )
  const pipeline = [
    { $match: { createdAt: { $gte: new Date(days[0]) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, value: { $sum: 1 } } },
  ]
  const [users, comments, news, favorites, registrations, discussion] = await Promise.all([
    User.countDocuments(),
    Comment.countDocuments(),
    News.countDocuments(),
    User.aggregate([{ $group: { _id: null, value: { $sum: { $size: '$favorites' } } } }]),
    User.aggregate(pipeline),
    Comment.aggregate(pipeline),
  ])
  const series = days.map((date) => ({
    date,
    users: registrations.find((x) => x._id === date)?.value ?? 0,
    comments: discussion.find((x) => x._id === date)?.value ?? 0,
  }))
  res.json({ users, comments, news, favorites: favorites[0]?.value ?? 0, series })
})
module.exports = router
