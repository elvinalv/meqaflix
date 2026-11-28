const router = require('express').Router()
const {
  register,
  login,
  getMe,
  editProfile,
  changePassword,
  logout,
} = require('../controllers/authController')
const { verifyToken } = require('../middleware/authMiddleware')

router.post('/register', register)
router.post('/login', login)
router.get('/session', async (req, res) => {
  try {
    await verifyToken(req, res, () => {})
    getMe(req, res)
  } catch (error) {
    if (error.status !== 401) throw error
    res.json({ user: null })
  }
})
router.get('/me', verifyToken, getMe)
router.patch('/me', verifyToken, editProfile)
router.put('/password', verifyToken, changePassword)
router.post('/logout', verifyToken, logout)

module.exports = router
