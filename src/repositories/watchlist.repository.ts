// src/repositories/watchlist.repo.ts
import { WatchlistModel } from "../models/watchlist.model";

export const WatchlistRepo = {
  getByUser: (userId: string) => WatchlistModel.find({ userId }),
  add: (data: any) => WatchlistModel.create(data),
  remove: (userId: string, symbol: string) =>
    WatchlistModel.deleteOne({ userId, symbol }),
};
