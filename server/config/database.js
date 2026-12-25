import mongoose from 'mongoose';
import { openMongoStore } from '../services/mongoStore.js';

let opening;
let activeUri;
mongoose.connection.on('close', () => {
  opening = undefined;
  activeUri = undefined;
});

export async function openStore(uri) {
  // Share initialization across concurrent calls in a warm runtime.
  if (opening) {
    if (activeUri !== uri) throw new Error('A different database is already configured.');
    return opening;
  }
  activeUri = uri;
  opening = connect(uri).catch(error => {
    opening = undefined;
    activeUri = undefined;
    throw error;
  });
  return opening;
}

async function connect(uri) {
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
