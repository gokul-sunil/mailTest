const express = require('express');
const router = express.Router();
const Account = require('../models/Account');

// create account
router.post('/', async (req, res) => {
  const a = new Account(req.body);
  await a.save();
  res.json(a);
});

// list accounts
router.get('/', async (req, res) => {
  const list = await Account.find().sort({createdAt:-1});
  res.json(list);
});

// delete
router.delete('/:id', async (req, res) => {
  await Account.findByIdAndDelete(req.params.id);
  res.json({ok:true});
});

module.exports = router;
