// repositories/portfolio.repository.ts
import { PortfolioModel } from "../models/portfolio.model";
import { PortfolioStock } from "../types/portfolio.type";

export class PortfolioRepository {
  async create(stock: PortfolioStock) {
    return PortfolioModel.create(stock);
  }

  async findByUser(userId: string) {
    return PortfolioModel.find({ userId }).sort({ buyDate: -1 });
  }

  async findById(id: string) {
    return PortfolioModel.findById(id);
  }

  async delete(id: string) {
    return PortfolioModel.findByIdAndDelete(id);
  }

  // NEW: Update sold units and add sell history
 // repositories/portfolio.repository.ts
async updateSoldUnits(id: string, soldUnits: number, sellRecord: any) {
  const updated = await PortfolioModel.findByIdAndUpdate(
    id,
    { 
      $set: { soldUnits },
      $push: { sellHistory: sellRecord }
    },
    { new: true }
  );
  
  if (!updated) {
    throw new Error("Stock not found or update failed");
  }
  
  return updated;
}

  async findSellHistory(userId: string) {
    const stocks = await PortfolioModel.find({ userId, 'sellHistory.0': { $exists: true } });
    return stocks.map(s => ({
      symbol: s.symbol,
      name: s.name,
      sellHistory: (s as any).sellHistory || []
    }));
  }

  async updateLTP(symbol: string, ltp: number) {
    return PortfolioModel.updateMany({ symbol }, { ltp });
  }
}