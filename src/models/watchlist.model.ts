// src/models/watchlist.model.ts
import mongoose, { Schema } from "mongoose";

const WatchlistSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    symbol: { type: String, required: true },
    name: { type: String, required: true },
    ltp: Number,
    high: Number,
    low: Number,
    pointChange: Number,
    percentChange: Number,
    previousClose: Number,
    open: Number,
  },
  { timestamps: true }
);

WatchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true });

export const WatchlistModel = mongoose.model("Watchlist", WatchlistSchema);
