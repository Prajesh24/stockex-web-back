// src/services/watchlist.service.ts
import { WatchlistModel } from "../models/watchlist.model";

export class WatchlistService {
  static async getUserWatchlist(userId: string) {
    return WatchlistModel.find({ userId }).lean();
  }

  static async addToWatchlist(userId: string, stock: any) {
    const watchlistItem = new WatchlistModel({ userId, ...stock });
    return watchlistItem.save();
  }

  static async removeFromWatchlist(userId: string, symbol: string) {
    return WatchlistModel.findOneAndDelete({ userId, symbol });
  }
}
