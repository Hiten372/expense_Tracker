import { timed } from '../performance.js';
import { createHash, randomUUID } from "node:crypto";
import { Transaction } from "../models/transaction.js";
import { Fund } from "../models/fund.js";
import { User } from "../models/user.js";

const clientRecord = ({ _id, ownerId, nameKey, ...fields }) => ({
  id: _id,
  ...fields,
});

const fields = 'date type category description cents fundId';
const history = ownerId => Transaction.find({ ownerId, type: { $in: ['income', 'expense'] } }).lean();

export async function openMongoStore() {
  await Promise.all([Transaction.init(), Fund.init(), User.init()]);
  const legacyFundIndex = (await Fund.collection.indexes()).find(
    (index) =>
      index.name === "name_1" &&
      index.unique &&
      index.key.name === 1 &&
      Object.keys(index.key).length === 1,
  );
  if (legacyFundIndex) {
    try {
      await Fund.collection.dropIndex(legacyFundIndex.name);
    } catch (error) {
      if (error.code !== 27) throw error;
    }
  }
  return {
    mode: "MongoDB",
    insightHistory(ownerId, from, through) {
      return Transaction.aggregate([
        { $match: { ownerId, date: { $gte: from, $lte: through },
          fundId: { $in: [null, ''] }, type: { $in: ['income', 'expense'] } } },
        { $project: { _id: 0, date: 1, type: 1, category: 1, cents: 1, description: 1 } },
      ]);
    },
    async createUser(email, passwordHash) {
      return clientRecord(
        (
          await User.create({ _id: randomUUID(), email, passwordHash })
        ).toObject(),
      );
    },
    async findUserByEmail(email) {
      const user = await timed('user.email', () => User.findOne({ email }).select('email passwordHash').lean());
      return user && clientRecord(user);
    },
    async findUser(id) {
      const user = await timed('user.id', () => User.findById(id).select('email').lean());
      return user && clientRecord(user);
    },
    async list(ownerId) {
      return timed('transactions.history', async () => {
        const rows = await history(ownerId);
        return rows.map(({ _id, date, type, category, description, cents, fundId }) =>
          ({ id: _id, date, type, category, description, cents, fundId }));
      });
    },
    async page(ownerId, limit, cursor) {
      const query = history(ownerId).select(fields);
      if (cursor) {
        query.or([
          { date: { $lt: cursor.date } },
          { date: cursor.date, _id: { $lt: cursor.id } },
        ]);
      }
      const rows = await timed('transactions.page', () =>
        query.sort({ date: -1, _id: -1 }).limit(limit + 1));
      const entries = rows.slice(0, limit).map(clientRecord);
      const last = entries.at(-1);
      const nextCursor = rows.length > limit
        ? Buffer.from(JSON.stringify([last.date, last.id])).toString('base64url') : null;
      return { entries, nextCursor };
    },
    async listFunds(ownerId) {
      return (await Fund.find({ ownerId }).select('name').sort({ name: 1 }).lean()).map(
        clientRecord,
      );
    },
    async ownsFund(ownerId, id) {
      return Boolean(await timed('fund.ownership', () => Fund.exists({ _id: id, ownerId })));
    },
    async createFund(ownerId, name) {
      return clientRecord(
        (
          await Fund.create({
            _id: randomUUID(),
            ownerId,
            name,
            nameKey: name.toLowerCase(),
          })
        ).toObject(),
      );
    },
    async save(ownerId, id, values, key) {
      if (!id) {
        const _id = key ? createHash('sha256').update(ownerId + ':' + key).digest('hex') : randomUUID();
        try {
          const item = await timed('transaction.insert', () =>
            Transaction.create({ ...values, _id, ownerId }));
          return clientRecord(item.toObject());
        } catch (error) {
          if (!key || error.code !== 11000) throw error;
          // Only a replay needs a read. Never overwrite a later edit.
          const existing = await Transaction.findOne({ _id, ownerId }).select(fields).lean();
          if (!existing) throw error;
          if (Object.keys(values).some(field => existing[field] !== values[field])) {
            throw Object.assign(new Error('Conflicting retry'), { status: 409 });
          }
          return clientRecord(existing);
        }
      }
      const item = await Transaction.findOneAndUpdate(
        { _id: id, ownerId },
        { $set: values },
        { returnDocument: 'after', runValidators: true, projection: fields },
      ).lean();
      return item && clientRecord(item);
    },
    async remove(ownerId, id) {
      return Boolean(
        (await Transaction.deleteOne({ _id: id, ownerId })).deletedCount,
      );
    },
  };
}
