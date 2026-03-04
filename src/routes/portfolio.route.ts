// routes/portfolio.routes.ts
import { Router } from "express";
import { PortfolioController } from "../controllers/portfolio.controller";
import { authorizedMiddleware } from "../middlewears/authorized.middlewear";

const router = Router();
const controller = new PortfolioController();

// GET /portfolio - Get all stocks
router.get("/", authorizedMiddleware, controller.getPortfolio);

// GET /portfolio/overview - Get portfolio overview/stats
router.get("/overview", authorizedMiddleware, controller.getOverview);

// GET /portfolio/sell-history - Get sell history
router.get("/sell-history", authorizedMiddleware, controller.getSellHistory);

// POST /portfolio - Add new stock
router.post("/", authorizedMiddleware, controller.addStock);

// POST /portfolio/:id/sell - Sell stock (NEW)
router.post("/:id/sell", authorizedMiddleware, controller.sellStock);

// DELETE /portfolio/:id - Remove stock completely
router.delete("/:id", authorizedMiddleware, controller.removeStock);

export default router;