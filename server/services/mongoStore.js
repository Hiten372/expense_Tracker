import { randomUUID } from "node:crypto";
import { Transaction } from "../models/transaction.js";
import { Fund } from "../models/fund.js";
import { User } from "../models/user.js";

const clientRecord = ({ _id, ownerId, nameKey, ...fields }) => ({
  id: _id,
  ...fields,
});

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
      const user = await User.findOne({ email }).select("+passwordHash").lean();
      return user && clientRecord(user);
    },
    async findUser(id) {
      const user = await User.findById(id).lean();
      return user && clientRecord(user);
    },
    async list(ownerId) {
      return (await Transaction.find({ ownerId, type: { $in: ['income', 'expense'] } }).lean()).map(clientRecord);
    },
    async listFunds(ownerId) {
      return (await Fund.find({ ownerId }).sort({ name: 1 }).lean()).map(
        clientRecord,
      );
    },
    async ownsFund(ownerId, id) {
      return Boolean(await Fund.exists({ _id: id, ownerId }));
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
    async save(ownerId, id, values) {
      if (!id) {
        return clientRecord(
          (
            await Transaction.create({ ...values, _id: randomUUID(), ownerId })
          ).toObject(),
        );
      }
      const item = await Transaction.findOneAndUpdate(
        { _id: id, ownerId },
        { $set: values },
        { new: true },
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
