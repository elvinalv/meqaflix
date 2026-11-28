require('dotenv').config({ quiet: true })
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const { User } = require('../models')
const { connect } = require('../config/database')
const { email, password } = require('./validate')

async function provision() {
  const address = email(process.env.ADMIN_EMAIL)
  const hash = await bcrypt.hash(password(process.env.ADMIN_PASSWORD), 12)
  await connect()
  await User.findOneAndUpdate(
    { email: address },
    {
      $set: { password: hash, role: 'admin', active: true, needsReset: false },
      $setOnInsert: { name: 'MeqaFlix', email: address },
      $inc: { version: 1 },
    },
    { upsert: true },
  )
  process.stdout.write('İnzibatçı hesabı hazırdır.\n')
}

provision()
  .catch(() => {
    process.stderr.write('ADMIN_EMAIL, ADMIN_PASSWORD və MongoDB bağlantısını yoxlayın.\n')
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
