const mongoose = require('mongoose')

const { Schema, model } = mongoose
const favorite = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['movie', 'series'], required: true },
    title: String,
    year: String,
    poster: String,
    genres: [String],
    rating: String,
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const notice = new Schema({
  kind: {
    type: String,
    enum: ['welcome', 'password', 'profile', 'role', 'favorite', 'removed'],
    required: true,
  },
  title: String,
  link: String,
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
})

const user = new Schema(
  {
    legacyId: { type: Number, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'user'], default: 'user' },
    active: { type: Boolean, default: true },
    needsReset: { type: Boolean, default: false },
    version: { type: Number, default: 0 },
    favorites: [favorite],
    notifications: [notice],
  },
  { timestamps: true },
)

const legacyMovie = new Schema(
  {
    imdbId: { type: String, index: true },
    legacyId: { type: Number, unique: true, sparse: true },
    title: { type: String, required: true },
    description: String,
    type: { type: String, enum: ['movie', 'series'], default: 'movie' },
    genre: String,
    releaseYear: Number,
    rating: Number,
    duration: String,
    posterUrl: String,
    backdropUrl: String,
    trailerUrl: String,
    isFeatured: Boolean,
  },
  { timestamps: true },
)

const comment = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    movieId: { type: String, required: true },
    type: { type: String, enum: ['movie', 'series'], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true },
)
comment.index({ type: 1, movieId: 1, createdAt: -1 })

const news = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 25000 },
    published: { type: Boolean, default: false, index: true },
    publishedAt: Date,
  },
  { timestamps: true },
)

module.exports = {
  User: model('User', user),
  LegacyMovie: model('LegacyMovie', legacyMovie),
  Comment: model('Comment', comment),
  News: model('News', news),
}
