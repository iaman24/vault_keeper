import mongoose from 'mongoose';
const passwordSchema = new mongoose.Schema({
  source: { type: String, required: true, unique: true, trim: true },
  username: { type: String, required: true, trim: true },
  encryptedPassword: { type: String, required: true },
  iv: { type: String, required: true },
  authTag: { type: String, required: true }
}, { timestamps: true, collection: 'passwords' });
export default mongoose.model('Password', passwordSchema);
