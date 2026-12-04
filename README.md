# VaultKeeper — Secure Password Manager (MERN)

This package is a runnable academic implementation scaffold based on the supplied CSE 3395 assignment. It is not deployed. Add your own environment values and verify it locally before submitting.

## Requirements
- Node.js 20+
- MongoDB local instance or MongoDB Atlas
- npm

## 1. Backend
```bash
cd server
cp .env.example .env
# Edit .env with your own secrets and MongoDB URI
npm install
npm run dev
```
Generate independent secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Use one generated value for `JWT_SECRET` (any strong random secret) and a separate 32-byte hex value for `ENCRYPTION_KEY`.

## 2. Frontend
In a second terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open the Vite URL printed in the terminal (normally http://localhost:5173).

## Features
- One-time master-password setup and unlock
- bcrypt master-password hashing
- 15-minute JWT; protected password routes
- Five failed unlock attempts per minute rate limit
- AES-256-GCM encryption with a fresh 12-byte IV per saved password
- Add/update by unique source, list/search, reveal, hide, copy, delete
- Verify master password and lock vault

## Deployment outline
1. Create a MongoDB Atlas database named `passwordManagerDB`; allow the Render service to connect and create a database user.
2. Deploy `server/` to Render. Set `MONGODB_URI`, `JWT_SECRET`, `ENCRYPTION_KEY`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN`, and `NODE_ENV=production`.
3. Deploy `client/` to Vercel. Set `VITE_API_URL` to the Render API base URL ending in `/api`.
4. Do not commit `.env` files. Never share generated secrets.
5. Verify all required flows after deployment and add actual URLs/screenshots to your report.

## Security note
This is an educational single-vault application, not a professionally audited password manager. AES-GCM provides authenticated encryption. Keep encryption keys backed up securely: losing the key makes stored entries unrecoverable. Do not use real high-value credentials in an academic demo.
