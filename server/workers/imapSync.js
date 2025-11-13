const Imap = require('imap-simple');
const MailParser = require('mailparser').simpleParser;
const Account = require('../models/Account');
const Email = require('../models/Email');
const mongoose = require('mongoose');
const Grid = require('gridfs-stream');
const cron = require('node-cron');

const conn = mongoose.connection;
let gfs;
conn.once('open', () => {
  gfs = Grid(conn.db, mongoose.mongo);
});

async function syncAccount(account) {
  if(!account.enabled) return;
  const config = {
    imap: {
      user: account.username,
      password: account.password,
      host: account.imap.host,
      port: account.imap.port,
      tls: account.imap.tls,
      authTimeout: 30000
    }
  };

  try {
    const connection = await Imap.connect(config);
    await connection.openBox('INBOX');
    // search for unseen or UIDs greater than lastUidFetched
    const searchCriteria = account.lastUidFetched ? [['UID', `${account.lastUidFetched + 1}:*`]] : ['UNSEEN'];
    const fetchOptions = { bodies: [''], struct: true, markSeen: false };

    const messages = await connection.search(searchCriteria, fetchOptions);

    for (const item of messages) {
      const all = item.parts.find(p => p.which === '');
      const attributes = item.attributes;
      const uid = attributes.uid;
      const raw = all.body;

      const parsed = await MailParser(raw);

      // check duplicate by messageId
      const existing = await Email.findOne({ messageId: parsed.messageId, account: account._id });
      if (existing) {
        if (uid > account.lastUidFetched) {
          account.lastUidFetched = uid;
          await account.save();
        }
        continue;
      }

      // attachments: store into GridFS
      const attachmentsMeta = [];
      if (parsed.attachments && parsed.attachments.length) {
        for (const a of parsed.attachments) {
          const writeStream = gfs.createWriteStream({
            filename: a.filename,
            content_type: a.contentType
          });
          writeStream.write(a.content);
          writeStream.end();

          // get id after finish - we wait for 'close'
          const gridFsId = await new Promise((resolve, reject) => {
            writeStream.on('close', file => resolve(file._id));
            writeStream.on('error', reject);
          });
          attachmentsMeta.push({
            filename: a.filename,
            contentType: a.contentType,
            length: a.size,
            gridFsId
          });
        }
      }

      const emailDoc = new Email({
        account: account._id,
        messageId: parsed.messageId,
        uid,
        from: parsed.from && parsed.from.value,
        to: parsed.to && parsed.to.value,
        cc: parsed.cc && parsed.cc.value,
        subject: parsed.subject,
        date: parsed.date,
        text: parsed.text,
        html: parsed.html,
        attachments: attachmentsMeta,
        flags: attributes.flags || []
      });
      await emailDoc.save();

      if (uid > account.lastUidFetched) {
        account.lastUidFetched = uid;
      }
    }

    await account.save();
    connection.end();
  } catch (err) {
    console.error('imap sync error for account', account.email, err.message);
  }
}

async function syncAll() {
  const accounts = await Account.find({ enabled: true });
  for (const acc of accounts) {
    try {
      await syncAccount(acc);
    } catch(e) {
      console.error('sync error', e);
    }
  }
}

function startSyncWorker() {
  const cronExpr = process.env.SYNC_CRON || '*/1 * * * *'; // default every minute
  console.log('Starting IMAP sync worker with cron:', cronExpr);
  cron.schedule(cronExpr, async () => {
    try {
      await syncAll();
      console.log('Sync completed at', new Date().toISOString());
    } catch (e) {
      console.error('Sync worker error', e);
    }
  });
}

module.exports = { startSyncWorker, syncAll, syncAccount };
