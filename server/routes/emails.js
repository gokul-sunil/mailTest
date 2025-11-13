const express = require('express');
const router = express.Router();
const Email = require('../models/Email');
const mongoose = require('mongoose');
const Grid = require('gridfs-stream');
const conn = mongoose.connection;

let gfs;
conn.once('open', () => {
  gfs = Grid(conn.db, mongoose.mongo);
});

// list emails with pagination
router.get('/', async (req, res) => {
  const { accountId, skip=0, limit=50 } = req.query;
  const query = accountId ? { account: accountId } : {};
  const emails = await Email.find(query).sort({date:-1}).skip(parseInt(skip)).limit(parseInt(limit));
  res.json(emails);
});

// single email
router.get('/:id', async (req, res) => {
  const e = await Email.findById(req.params.id);
  if(!e) return res.status(404).json({message:'not found'});
  res.json(e);
});

// stream attachment
router.get('/:emailId/attachment/:filename', async (req, res) => {
  const email = await Email.findById(req.params.emailId);
  if(!email) return res.status(404).json({message:'email not found'});
  const att = email.attachments.find(a => a.filename === req.params.filename);
  if(!att) return res.status(404).json({message:'attachment not found'});
  const fileId = att.gridFsId;
  const readstream = gfs.createReadStream({_id: fileId});
  res.set('Content-Type', att.contentType || 'application/octet-stream');
  res.set('Content-Disposition', `attachment; filename="${att.filename}"`);
  readstream.pipe(res);
});

module.exports = router;
