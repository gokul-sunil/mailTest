const mongoose = require('mongoose');

const AccountSchema = new mongoose.Schema({
  name: String, // friendly name
  email: { type: String, required: true },
  imap: {
    host: String,
    port: Number,
    tls: Boolean
  },
  smtp: {
    host: String,
    port: Number,
    secure: Boolean
  },
  username: String,
  password: String, // store encrypted in production
  lastUidFetched: { type: Number, default: 0 },
  enabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Account', AccountSchema);
