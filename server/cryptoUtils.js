import crypto from 'node:crypto';
function key() {
  const value = process.env.ENCRYPTION_KEY || '';
  if (!/^[0-9a-fA-F]{64}$/.test(value)) throw new Error('ENCRYPTION_KEY must be 64 hexadecimal characters (32 bytes).');
  return Buffer.from(value, 'hex');
}
export function encryptPassword(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  return { encryptedPassword: encrypted.toString('hex'), iv: iv.toString('hex'), authTag: cipher.getAuthTag().toString('hex') };
}
export function decryptPassword(encryptedPassword, ivHex, authTagHex) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encryptedPassword, 'hex')), decipher.final()]).toString('utf8');
}
