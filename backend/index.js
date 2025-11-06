require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const crypto = require('crypto');
const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

const DB_PATH = './db.json';

const readDB = () => {
  const db = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(db);
};

const writeDB = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
};

app.get('/', (req, res) => {
  res.send('Hello from the TimeVault backend!');
});

app.post('/api/forgot-password', (req, res) => {
  const { email } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);

  if (!user) {
    // Don't reveal that the user doesn't exist
    return res.status(200).json({ message: 'If a user with that email exists, a password reset link has been sent.' });
  }

  const token = crypto.randomBytes(20).toString('hex');
  const expires = Date.now() + 3600000; // 1 hour

  user.passwordResetToken = token;
  user.passwordResetExpires = expires;

  writeDB(db);

  const resetLink = `http://localhost:3000/reset-password?token=${token}`;

  const msg = {
    to: user.email,
    from: process.env.SENDGRID_FROM_EMAIL,
    subject: 'Password Reset for TimeVault',
    text: `You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n` +
          `Please click on the following link, or paste this into your browser to complete the process:\n\n` +
          `${resetLink}\n\n` +
          `If you did not request this, please ignore this email and your password will remain unchanged.\n`,
  };

  // For now, just log the email content to the console
  console.log('---- SENDING PASSWORD RESET EMAIL ----');
  console.log(msg);
  console.log('--------------------------------------');

  // try {
  //   sgMail.send(msg);
  // } catch (error) {
  //   console.error('Error sending password reset email', error);
  // }

  res.status(200).json({ message: 'If a user with that email exists, a password reset link has been sent.' });
});

app.post('/api/reset-password', (req, res) => {
  const { token, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.passwordResetToken === token && u.passwordResetExpires > Date.now());

  if (!user) {
    return res.status(400).json({ message: 'Password reset token is invalid or has expired.' });
  }

  // TODO: Hash the password before saving
  user.password = password;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;

  writeDB(db);

  res.status(200).json({ message: 'Password has been reset successfully.' });
});

const twilio = require('twilio');
const client = new twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

app.post('/api/send-verification-sms', async (req, res) => {
  const { phone, code } = req.body;
  console.log(`Received request to send verification code ${code} to ${phone}`);
  try {
    await client.messages.create({
      body: `Your verification code is: ${code}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone,
    });
    console.log('Successfully sent verification SMS via Twilio.');
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error sending SMS:', error);
    res.status(500).json({ success: false, message: 'Failed to send verification SMS.' });
  }
});

app.post('/api/send-memory-sms', async (req, res) => {
  const { phone, memoryDetails } = req.body;
  console.log(`Received request to send memory details to ${phone}`);
  try {
    await client.messages.create({
      body: `A memory has been unlocked!\n\n${memoryDetails}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone,
    });
    console.log('Successfully sent memory SMS via Twilio.');
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error sending memory SMS:', error);
    res.status(500).json({ success: false, message: 'Failed to send memory SMS.' });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
