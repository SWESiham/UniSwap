// اختبارات بدون كتابة بيانات: البريد غير الموجود، الحظر، وفشل الإرسال.
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');
process.env.SMTP_HOST = 'test-only';
process.env.MAIL_FROM = 'test@example.com';
process.env.CLIENT_URL = 'http://localhost:5174';
process.env.SMTP_USER = '';
let sends = 0;
let mode = 'reject';
const originalTransport = nodemailer.createTransport;
nodemailer.createTransport = () => ({ sendMail: async () => {
  sends++;
  if (mode === 'throw') throw new Error('Simulated SMTP failure');
  return mode === 'accept' ? { accepted: ['test@example.com'], rejected: [] } : { accepted: [], rejected: ['test@example.com'] };
}});
const User = require('../src/models/User.ts').default;
const { forgotPassword } = require('../src/services/password.service.ts');
const originalFind = User.findOne;
const originalUpdate = User.updateOne;
let account = null;
const updates = [];
User.findOne = async () => account;
User.updateOne = async (filter, update) => { updates.push({filter, update}); return {modifiedCount:1}; };
(async () => { try {
  await assert.rejects(forgotPassword('missing@example.com'), e => e.status === 404);
  assert.equal(sends, 0);
  account = {_id:'test-only',email:'test@example.com',isBlocked:true};
  await assert.rejects(forgotPassword(account.email), e => e.status === 403);
  assert.equal(sends, 0);
  account.isBlocked = false;
  for (const failureMode of ['reject','throw']) {
    mode = failureMode;
    await assert.rejects(forgotPassword(account.email), e => e.status === 503);
    assert.ok(updates.at(-1).update.$unset.resetTokenHash);
    assert.equal(updates.at(-1).filter.resetTokenHash, updates.at(-2).update.$set.resetTokenHash);
  }
  mode = 'accept';
  await forgotPassword(account.email);
  assert.equal(sends, 3);
  console.log('PASS: missing/blocked account sends no mail; rejected/failed mail clears its token and returns 503; accepted mail succeeds.');
} finally {
  User.findOne = originalFind; User.updateOne = originalUpdate; nodemailer.createTransport = originalTransport;
}})().catch(e => { console.error(e); process.exitCode = 1; });
