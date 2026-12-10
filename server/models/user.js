import mongoose from 'mongoose';

export const User = mongoose.model('User', new mongoose.Schema({
  _id: String,
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
}, { versionKey: false, timestamps: true }));
