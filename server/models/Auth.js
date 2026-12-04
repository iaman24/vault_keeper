import mongoose from 'mongoose';
const authSchema = new mongoose.Schema({
  type: { type: String, enum: ['auth'], default: 'auth', required: true },
  hash: { type: String, required: true },
  saltRounds: { type: Number, required: true }
}, { timestamps: true, collection: 'auth' });
export default mongoose.model('Auth', authSchema);
