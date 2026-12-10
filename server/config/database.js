import mongoose from 'mongoose';
import { openMongoStore } from '../services/mongoStore.js';

export async function openStore(uri) {
  if (!uri?.trim()) {
    throw new Error('Set MONGODB_URI in server/.env before starting Ledger.');
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    return await openMongoStore();
  } catch (error) {
    await mongoose.disconnect().catch(() => {});
    const reason = error.code === 18 ? 'authentication failed' : error.name;
    throw new Error(`MongoDB setup failed (${reason}). Check the connection settings and database access.`);
  }
}
