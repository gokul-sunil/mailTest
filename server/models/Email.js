const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AttachmentSchema = new Schema({
  filename: String,
  contentType: String,
  length: Number,
  gridFsId: Schema.Types.ObjectId
}, {_id:false});

const EmailSchema = new Schema({
  account: { type: Schema.Types.ObjectId, ref: 'Account' },
  messageId: String,
  uid: Number,
  from: Schema.Types.Mixed,
  to: [Schema.Types.Mixed],
  cc: [Schema.Types.Mixed],
  subject: String,
  date: Date,
  text: String,
  html: String,
  attachments: [AttachmentSchema],
  flags: [String],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Email', EmailSchema);
