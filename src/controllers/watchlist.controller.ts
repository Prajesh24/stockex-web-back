// src/controllers/watchlist.controller.ts
import { Request, Response } from "express";
import { WatchlistService } from "../services/watchlist.service";

// src/controllers/watchlist.controller.ts
export const getWatchlist = async (req: any, res: Response) => {
  const data = await WatchlistService.getUserWatchlist(req.user.id);
  // Ensure data is always an array
  res.json(Array.isArray(data) ? data : []);
};


export const addWatchlist = async (req: any, res: Response) => {
  const item = await WatchlistService.addToWatchlist(req.user.id, req.body);
  res.json(item);
};

export const removeWatchlist = async (req: any, res: Response) => {
  await WatchlistService.removeFromWatchlist(req.user.id, req.params.symbol);
  res.json({ success: true });
};
