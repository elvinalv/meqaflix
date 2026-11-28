const router = require('express').Router()
const { verifyToken, isAdmin } = require('../middleware/authMiddleware')
const { User } = require('../models')
const { objectId } = require('../utils/validate')
const { checkTitle } = require('../utils/title')
const {
  getWatchlist,
  addFavorite,
  toggleWatchlist,
  getAllUsers,
  manageUser,
  deleteUser,
  dashboard,
} = require('../controllers/userController')

router.use(verifyToken)
router.get('/dashboard', dashboard)
router.get('/watchlist', getWatchlist)
router.post('/watchlist/:movieId', toggleWatchlist)
router.put('/watchlist/:type/:id', async (req, res) => {
  await addFavorite(req.user.id, req.params.type, req.params.id)
  res.sendStatus(204)
})
router.delete('/watchlist/:type/:id', async (req, res) => {
  const { type, id } = req.params
  checkTitle(type, id)
  await User.updateOne({ _id: req.user.id }, { $pull: { favorites: { type, id } } })
  res.sendStatus(204)
})
router.get('/notifications', async (req, res) => {
  const user = await User.findById(req.user.id).select('notifications')
  res.json(user.notifications.toObject().reverse())
})
router.patch('/notifications', async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $set: { 'notifications.$[].read': true } })
  res.sendStatus(204)
})
router.patch('/notifications/:id', async (req, res) => {
  await User.updateOne(
    { _id: req.user.id, 'notifications._id': objectId(req.params.id) },
    { $set: { 'notifications.$.read': true } },
  )
  res.sendStatus(204)
})
router.delete('/notifications/:id', async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $pull: { notifications: { _id: objectId(req.params.id) } } })
  res.sendStatus(204)
})
router.use(isAdmin)
router.get('/', getAllUsers)
router.patch('/:id/role', manageUser)
router.delete('/:id', deleteUser)

module.exports = router
