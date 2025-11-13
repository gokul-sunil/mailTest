const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const nodemailer = require('nodemailer');
const Account = require('../models/Account');

router.post('/:accountId', upload.array('attachments'), async (req, res) => {
  const account = await Account.findById(req.params.accountId);
  if(!account) return res.status(404).json({message:'account not found'});

  // create transporter
  const transporter = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: {
      user: account.username,
      pass: account.password
    }
  });

  const { to, cc, subject, text, html } = req.body;
  const attachments = (req.files || []).map(f => ({
    filename: f.originalname,
    content: f.buffer
  }));

  const info = await transporter.sendMail({
    from: account.email,
    to, cc,
    subject,
    text,
    html,
    attachments
  });

  res.json({messageId: info.messageId, info});
});

module.exports = router;
