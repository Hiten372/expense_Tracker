import mongoose from 'mongoose';
import { openStore } from '../config/database.js';
import { Fund } from '../models/fund.js';
import { Transaction } from '../models/transaction.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error('Provide the email of the registered account that owns the existing ledger.');

try {
  const store = await openStore(process.env.MONGODB_URI);
  const user = await store.findUserByEmail(email);
  if (!user) throw new Error('Register that account before assigning records.');
  const funds = await Fund.find({ ownerId: null }).lean();
  const names = new Set((await store.listFunds(user.id)).map((fund) => fund.name.toLowerCase()));
  for (const fund of funds) {
    const key = fund.name.toLowerCase();
    if (names.has(key)) throw new Error('Resolve duplicate fund names before assigning records.');
    names.add(key);
  }
  for (const fund of funds) {
    await Fund.updateOne({ _id: fund._id, ownerId: null }, {
      $set: { ownerId: user.id, nameKey: fund.name.toLowerCase() },
    });
  }
  const { modifiedCount } = await Transaction.updateMany({ ownerId: null }, { $set: { ownerId: user.id } });
  console.log(`Assigned ${modifiedCount} transactions and ${funds.length} funds to the registered account.`);
} catch (error) {
  console.error('Unable to assign the existing ledger:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
