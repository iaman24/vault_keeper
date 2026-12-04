import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import Auth from './models/Auth.js';
import Password from './models/Password.js';
import authMiddleware from './middleware/authMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { encryptPassword, decryptPassword } from './cryptoUtils.js';

const app = express();
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin: allowedOrigin, methods: ['GET','POST','DELETE'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(express.json({ limit: '20kb' }));
const unlockLimiter = rateLimit({ windowMs: 60_000, limit: 5, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many failed unlock attempts. Please wait 1 minute.' } });
const token = () => jwt.sign({ vault: 'unlocked' }, process.env.JWT_SECRET, { expiresIn: '15m' });

app.get('/api/health', (req,res) => res.json({ status: 'ok' }));
app.get('/api/auth/status', async (req,res,next) => {
  try { res.json({ exists: Boolean(await Auth.exists({ type: 'auth' })) }); } catch(e) { next(e); }
});
app.post('/api/auth/setup', async (req,res,next) => {
  try {
    const { password } = req.body;
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Master password must contain at least 8 characters.' });
    if (await Auth.exists({ type: 'auth' })) return res.status(409).json({ error: 'Master password already exists.' });
    const rounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
    const hash = await bcrypt.hash(password, rounds);
    await Auth.create({ type: 'auth', hash, saltRounds: rounds });
    res.status(201).json({ message: 'Master password created.', token: token() });
  } catch(e) { next(e); }
});
app.post('/api/auth/unlock', unlockLimiter, async (req,res,next) => {
  try {
    const auth = await Auth.findOne({ type: 'auth' });
    if (!auth) return res.status(404).json({ error: 'No master password has been set.' });
    const ok = await bcrypt.compare(req.body.password || '', auth.hash);
    if (!ok) return res.status(401).json({ error: 'Incorrect password. Try again.' });
    res.json({ message: 'Vault unlocked.', token: token() });
  } catch(e) { next(e); }
});
app.post('/api/auth/verify', unlockLimiter, async (req,res,next) => {
  try {
    const auth = await Auth.findOne({ type: 'auth' });
    if (!auth || !(await bcrypt.compare(req.body.password || '', auth.hash)))
      return res.status(401).json({ error: 'Incorrect password. Try again.' });
    res.json({ verified: true });
  } catch(e) { next(e); }
});

app.use('/api/passwords', authMiddleware);
app.get('/api/passwords', async (req,res,next) => {
  try {
    const filter = req.query.source ? { source: { $regex: String(req.query.source).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
    const rows = await Password.find(filter).select('-encryptedPassword -iv -authTag').sort({ source: 1 });
    res.json(rows);
  } catch(e) { next(e); }
});
app.post('/api/passwords', async (req,res,next) => {
  try {
    const { source, username, password } = req.body;
    if (![source,username,password].every(v => typeof v === 'string' && v.trim()))
      return res.status(400).json({ error: 'Source, username and password are required.' });
    const encrypted = encryptPassword(password);
    const row = await Password.findOneAndUpdate(
      { source: source.trim() }, { $set: { username: username.trim(), ...encrypted } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).select('-encryptedPassword -iv -authTag');
    res.json({ message: 'Credential saved.', entry: row });
  } catch(e) { next(e); }
});
app.get('/api/passwords/:id/reveal', async (req,res,next) => {
  try {
    const row = await Password.findById(req.params.id);
    if (!row) return res.status(404).json({ error: 'Entry not found.' });
    res.json({ password: decryptPassword(row.encryptedPassword, row.iv, row.authTag) });
  } catch(e) { next(e); }
});
app.delete('/api/passwords/:id', async (req,res,next) => {
  try {
    const row = await Password.findByIdAndDelete(req.params.id);
    if (!row) return res.status(404).json({ error: 'Entry not found.' });
    res.json({ message: 'Credential deleted.' });
  } catch(e) { next(e); }
});
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('MONGODB_URI and JWT_SECRET must be configured.');
await mongoose.connect(process.env.MONGODB_URI);
console.log('Connected to passwordManagerDB');
app.listen(port, () => console.log(`VaultKeeper API listening on ${port}`));
