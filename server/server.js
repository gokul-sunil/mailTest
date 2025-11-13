require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const accountRoutes = require('./routes/account');
const emailRoutes = require('./routes/emails');
const sendRoutes = require('./routes/send');
const { startSyncWorker } = require('./workers/imapSync');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/accounts', accountRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/send', sendRoutes);

// error handler simple
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({message: err.message});
});

const PORT = process.env.PORT || 8000;
mongoose.connect(process.env.MONGO_URI, {useNewUrlParser:true, useUnifiedTopology:true})
.then(() => {
  console.log('Mongo connected');
  app.listen(PORT, () => {
    console.log('Server listening on', PORT);
  });

  // start IMAP sync worker after DB is up
  startSyncWorker();
})
.catch(err => {
  console.error('DB error', err);
});
