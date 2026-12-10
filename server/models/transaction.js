import mongoose from "mongoose";

export const Transaction = mongoose.model(
  "Transaction",
  new mongoose.Schema(
    {
      _id: String,
      ownerId: { type: String, index: true },
      date: String,
      type: String,
      category: String,
      description: String,
      cents: Number,
      fundId: String,
    },
    { versionKey: false },
  ),
);
