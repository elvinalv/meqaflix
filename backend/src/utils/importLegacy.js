const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const mongoose = require('mongoose')
const { User, LegacyMovie } = require('../models')

const backend = path.resolve(__dirname, '../..')
require('dotenv').config({ path: path.join(backend, '.env'), quiet: true })

class ImportError extends Error {}

const imdbIds = require('./selection')

function readLegacy(file) {
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    db.exec('BEGIN')
    return {
      movies: db.prepare('SELECT * FROM Movie ORDER BY id').all(),
      users: db.prepare('SELECT * FROM User ORDER BY id').all(),
      links: db.prepare('SELECT A AS movieId, B AS userId FROM _UserWatchlist ORDER BY B, A').all(),
    }
  } finally {
    db.close()
  }
}

async function importLegacy() {
  if (!process.env.MONGODB_URI) throw new ImportError('MONGODB_URI tələb olunur.')
  const original = process.env.DATABASE_URL || 'file:./dev.db'
  const file = process.argv[2] || path.resolve(backend, 'prisma', original.replace(/^file:/, ''))
  const { movies, users, links } = readLegacy(file)
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
  await Promise.all([User.init(), LegacyMovie.init()])

  for (const user of users) {
    const email = user.email.trim().toLowerCase()
    if (await User.exists({ email, legacyId: { $ne: user.id } })) {
      throw new ImportError('Eyni e-poçt ünvanlı hesab mövcuddur. Uyğunsuzluq əl ilə həll edilməlidir.')
    }
  }

  const snapshots = new Map()
  let newMovies = 0
  for (const { id, createdAt, ...row } of movies) {
    const imdbId = imdbIds.get([row.type, row.releaseYear, row.title].join('/'))
    const date = new Date(createdAt)
    const result = await LegacyMovie.updateOne(
      { legacyId: id },
      {
        $setOnInsert: { ...row, imdbId, legacyId: id, createdAt: date, updatedAt: date },
      },
      { upsert: true, timestamps: false, runValidators: true },
    )
    newMovies += result.upsertedCount
    snapshots.set(id, {
      id: imdbId || `local-${id}`,
      type: row.type,
      title: row.title,
      year: String(row.releaseYear),
      poster: row.posterUrl,
      genres: row.genre
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean),
      rating: row.rating ? String(row.rating) : '',
    })
  }

  const favorites = new Map()
  for (const { userId, movieId } of links) {
    const movie = snapshots.get(movieId)
    if (!movie) throw new ImportError('Favorit üçün kataloq qeydi tapılmadı.')
    if (!favorites.has(userId)) favorites.set(userId, [])
    favorites.get(userId).push(movie)
  }

  let newUsers = 0
  for (const user of users) {
    const date = new Date(user.createdAt)
    const result = await User.updateOne(
      { legacyId: user.id },
      {
        $setOnInsert: {
          legacyId: user.id,
          name: user.name,
          email: user.email.trim().toLowerCase(),
          password: user.password,
          role: user.role,
          active: user.role !== 'admin',
          needsReset: user.role === 'admin',
          createdAt: date,
          updatedAt: date,
          favorites: favorites.get(user.id) || [],
        },
      },
      { upsert: true, timestamps: false, runValidators: true },
    )
    newUsers += result.upsertedCount
  }
  process.stdout.write(`Əlavə edilmiş hesablar: ${newUsers}. Kataloq qeydləri: ${newMovies}.\n`)
}

importLegacy()
  .catch((error) => {
    const message =
      error instanceof ImportError
        ? error.message
        : 'Köçürmə alınmadı. SQLite faylını və MongoDB bağlantısını yoxlayın.'
    process.stderr.write(`${message}\n`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
