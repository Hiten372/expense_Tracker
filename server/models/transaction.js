import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    _id: String,
    ownerId: String,
    date: String,
    type: String,
    category: String,
    description: String,
    cents: Number,
    fundId: String,
  },
  { versionKey: false },
);
schema.index({ ownerId: 1, date: -1, _id: -1 });

export const Transaction = mongoose.model("Transaction", schema);
