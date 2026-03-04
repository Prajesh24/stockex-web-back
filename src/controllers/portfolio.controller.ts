// controllers/portfolio.controller.ts
import { Request, Response } from "express";
import { PortfolioService } from "../services/portfolio.service";
import { SellStockSchema } from "../dtos/portfolio.dto";

const service = new PortfolioService();

export class PortfolioController {
  async addStock(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const userId = req.user._id.toString();
      const stock = await service.addStock(userId, req.body);

      res.status(201).json({ success: true, data: stock });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async getPortfolio(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const userId = req.user._id.toString();
      const stocks = await service.getPortfolio(userId);

      res.json({ success: true, data: stocks });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async getOverview(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const userId = req.user._id.toString();
      const overview = await service.getOverview(userId);

      res.json({ success: true, data: overview });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async removeStock(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const userId = req.user._id.toString();
      const { id } = req.params;

      await service.removeStock(userId, id);
      res.json({ success: true, message: "Stock removed successfully" });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // NEW: Sell stock
  async sellStock(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // Validate input
      const validated = SellStockSchema.parse(req.body);

      const userId = req.user._id.toString();
      const { id } = req.params;

      const result = await service.sellStock(userId, id, validated);
      
      res.json({ 
        success: true, 
        data: result,
        message: `Successfully sold ${result.soldUnits} units with realized P/L of ${result.realizedPL.toFixed(2)}`
      });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // NEW: Get sell history
  async getSellHistory(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const userId = req.user._id.toString();
      const history = await service.getSellHistory(userId);

      res.json({ success: true, data: history });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}