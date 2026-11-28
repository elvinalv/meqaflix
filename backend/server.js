require('dotenv').config({ quiet: true })
const express = require('express')
const cors = require('cors')
const { rateLimit } = require('express-rate-limit')
const path = require('node:path')
const fs = require('node:fs')
const mongoose = require('mongoose')
const { connect } = require('./src/config/database')
const { router: legacyRoutes, localMovie } = require('./src/routes/legacyRoutes')
const { fail } = require('./src/utils/validate')
const app = express()
app.disable('x-powered-by')
const origins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((x) => x.trim().replace(/\/$/, ''))
  .filter(Boolean)
app.use(cors({ origin: origins, credentials: true }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  const origin = req.get('origin')
  if (
    origin &&
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    !origins.includes(origin) &&
    origin !== req.protocol + '://' + req.get('host')
  )
    fail(403, 'forbidden')
  next()
})
function limit(max, windowMs) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { code: 'limit' },
  })
}
app.use('/api', limit(600, 60000))
app.use(['/api/auth/register', '/api/auth/login'], limit(40, 15 * 60000))
app.use(express.json({ limit: '160kb' }))
app.use('/api', (req, res, next) => {
  req.body ??= {}
  if (Array.isArray(req.body)) fail(400, 'invalid')
  next()
})
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'unavailable' })
})
app.use('/api/auth', require('./src/routes/authRoutes'))
app.use('/api/users', require('./src/routes/userRoutes'))
app.use('/api/movies', legacyRoutes)
app.get('/api/catalog/:type/local-:id', async (req, res) =>
  res.json(await localMovie(req.params.type, 'local-' + req.params.id)),
)
app.use('/api/catalog', require('./src/routes/movieRoutes'))
app.use('/api', require('./src/routes/communityRoutes'))
app.use('/api', (req, res) => res.status(404).json({ code: 'missing' }))
const dist = path.resolve(__dirname, '../frontend/dist')
app.use(express.static(dist))
app.get('/{*path}', (req, res) => {
  if (!req.accepts('html') || !fs.existsSync(path.join(dist, 'index.html'))) return res.sendStatus(404)
  res.sendFile(path.join(dist, 'index.html'))
})
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === 11000) return res.status(409).json({ code: 'duplicate' })
  if (err.name === 'ValidationError' || err.name === 'CastError' || err.type === 'entity.parse.failed')
    return res.status(400).json({ code: 'invalid' })
  res.status(err.status || 500).json({ code: err.publicCode || 'server' })
})

async function startServer() {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32)
    throw new Error('JWT_SECRET ən azı 32 bayt olmalıdır.')
  await connect()
  const port = Number(process.env.PORT) || 5000
  const server = app.listen(port)
  try {
    await require('node:events').once(server, 'listening')
  } catch (error) {
    await mongoose.disconnect()
    throw error
  }
  process.stdout.write('MeqaFlix hazırdır. Port ' + server.address().port + '\n')
  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)))
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
  return server
}
if (require.main === module)
  startServer().catch((error) => {
    let reason = 'MongoDB bağlantısını və MONGODB_URI dəyərini yoxlayın.'
    if (error.code === 'EADDRINUSE') {
      reason = (Number(process.env.PORT) || 5000) + ' portu artıq istifadə olunur. Bu portda işləyən serveri dayandırıb yenidən cəhd edin.'
    } else if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
      reason = 'JWT_SECRET ən azı 32 bayt olmalıdır.'
    } else if (error.code === 'EACCES') {
      reason = 'Serverin seçilmiş portu açmaq üçün icazəsi yoxdur.'
    }
    process.stderr.write('Server başlamadı. ' + reason + '\n')
    process.exitCode = 1
  })
module.exports = { app, startServer }
