// src/routes/watchlist.routes.ts
import { Router } from "express";
import {
  getWatchlist,
  addWatchlist,
  removeWatchlist,
} from "../controllers/watchlist.controller";
import { authorizedMiddleware } from "../middlewears/authorized.middlewear";


const router = Router();

router.get("/", authorizedMiddleware, getWatchlist);
router.post("/", authorizedMiddleware, addWatchlist);
router.delete("/:symbol", authorizedMiddleware, removeWatchlist);

export default router;
