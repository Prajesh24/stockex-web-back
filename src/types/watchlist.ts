// src/types/watchlist.type.ts
export interface IWatchlistItem {
    _id: string;
  userId: string;
  symbol: string;
  name: string;
  ltp: number;
  high: number;
  low: number;
  pointChange: number;
  percentChange: number;
  previousClose: number;
  open: number;
}
