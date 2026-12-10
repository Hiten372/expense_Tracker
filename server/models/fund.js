import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  _id: String,
  ownerId: String,
  name: { type: String, required: true },
  nameKey: String,
}, { versionKey: false });
schema.index({ ownerId: 1, nameKey: 1 }, {
  unique: true,
  partialFilterExpression: { ownerId: { $type: 'string' }, nameKey: { $type: 'string' } },
});

export const Fund = mongoose.model('Fund', schema);
