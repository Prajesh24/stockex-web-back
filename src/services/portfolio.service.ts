// // services/portfolio.service.ts
// import { PortfolioRepository } from "../repositories/portfolio.repository";
// import { CreatePortfolioStockDTO, SellStockDTO } from "../dtos/portfolio.dto";
// import { NEPSEFeeService } from "./nepse-fee.service";
// import { PortfolioStock } from "../types/portfolio.type";

// // Use Mongoose Document type for the returned stock
// import { Document, Types } from "mongoose";

// export interface SellResult {
//   stock: PortfolioStock & { _id: string | Types.ObjectId };
//   realizedPL: number;
//   realizedPLPercent: number;
//   soldUnits: number;
//   sellPrice: number;
//   sellDate: Date;
// }

// export class PortfolioService {
//   repo = new PortfolioRepository();

//   async addStock(userId: string, dto: CreatePortfolioStockDTO) {
//     const feeBreakdown = NEPSEFeeService.calculateBuyCost(dto.units, dto.buyPrice);
    
//     return this.repo.create({
//       userId,
//       symbol: dto.symbol,
//       name: dto.name,
//       sector: dto.sector,
//       transactionType: dto.transactionType,
//       units: dto.units,
//       soldUnits: 0,
//       buyPrice: dto.buyPrice,
//       wacc: feeBreakdown.costPerShare,
//       totalCost: feeBreakdown.totalCost,
//       ltp: dto.buyPrice,
//       fees: {
//         brokerCommission: feeBreakdown.brokerCommission,
//         nepseCommission: feeBreakdown.nepseCommission,
//         sebonFee: feeBreakdown.sebonFee,
//         dpCharge: feeBreakdown.dpCharge
//       },
//       buyDate: new Date(dto.buyDate),
//     });
//   }

//   async getPortfolio(userId: string) {
//     return this.repo.findByUser(userId);
//   }

//   async removeStock(userId: string, stockId: string) {
//     const stock = await this.repo.findById(stockId);
    
//     if (!stock) {
//       throw new Error("Stock not found");
//     }
    
//     if (stock.userId !== userId) {
//       throw new Error("Unauthorized: You can only remove your own stocks");
//     }
    
//     return this.repo.delete(stockId);
//   }

//   async sellStock(userId: string, stockId: string, dto: SellStockDTO): Promise<SellResult> {
//     const stock = await this.repo.findById(stockId);
    
//     if (!stock) {
//       throw new Error("Stock not found");
//     }
    
//     if (stock.userId !== userId) {
//       throw new Error("Unauthorized");
//     }

//     const availableUnits = stock.units - (stock.soldUnits || 0);
    
//     if (dto.units > availableUnits) {
//       throw new Error(`Cannot sell ${dto.units} units. Only ${availableUnits} units available.`);
//     }

//     if (dto.units <= 0) {
//       throw new Error("Units to sell must be greater than 0");
//     }

//     // Calculate sell fees
//     const sellAmount = dto.units * dto.sellPrice;
//     const sellBrokerCommission = sellAmount * 0.0036;
//     const sellNepseCommission = sellBrokerCommission * 0.20;
//     const sellSebonFee = sellAmount * 0.00015;
//     const sellDpCharge = 25;
//     const totalSellFees = sellBrokerCommission + sellNepseCommission + sellSebonFee + sellDpCharge;

//     // Calculate realized P/L
//     const revenueAfterFees = sellAmount - totalSellFees;
//     const costBasis = dto.units * stock.wacc;
//     const realizedPL = revenueAfterFees - costBasis;
//     const realizedPLPercent = costBasis > 0 ? (realizedPL / costBasis) * 100 : 0;

//     // Update stock: increase soldUnits
//     const updatedStock = await this.repo.updateSoldUnits(stockId, (stock.soldUnits || 0) + dto.units, {
//       sellPrice: dto.sellPrice,
//       sellDate: new Date(dto.sellDate),
//       sellFees: {
//         brokerCommission: sellBrokerCommission,
//         nepseCommission: sellNepseCommission,
//         sebonFee: sellSebonFee,
//         dpCharge: sellDpCharge
//       },
//       realizedPL: realizedPL,
//       unitsSold: dto.units
//     });

//     // Handle null return
//     if (!updatedStock) {
//       throw new Error("Failed to update stock. Stock may have been deleted.");
//     }

//     // Convert Mongoose document to plain object and ensure _id is string
//     const stockObject = updatedStock.toObject();
    
//     return {
//       stock: {
//         ...stockObject,
//         _id: stockObject._id.toString(),
//       } as PortfolioStock & { _id: string },
//       realizedPL,
//       realizedPLPercent,
//       soldUnits: dto.units,
//       sellPrice: dto.sellPrice,
//       sellDate: new Date(dto.sellDate)
//     };
//   }

//   async getSellHistory(userId: string) {
//     return this.repo.findSellHistory(userId);
//   }

//   async getOverview(userId: string) {
//     const stocks = await this.repo.findByUser(userId);
    
//     let totalUnits = 0;
//     let totalSoldUnits = 0;
//     let totalInvestment = 0;
//     let currentValue = 0;
//     let totalFees = 0;
//     let totalRealizedPL = 0;

//     stocks.forEach((s) => {
//       const remainingUnits = s.units - (s.soldUnits || 0);
//       const costBasis = remainingUnits * (s.wacc || s.buyPrice);
//       const fees = (s.fees?.brokerCommission || 0) + 
//                    (s.fees?.nepseCommission || 0) + 
//                    (s.fees?.sebonFee || 0) + 
//                    (s.fees?.dpCharge || 0);
      
//       totalUnits += remainingUnits;
//       totalSoldUnits += s.soldUnits || 0;
//       totalInvestment += costBasis;
//       currentValue += remainingUnits * s.ltp;
//       totalFees += fees;
      
//       // Sum up realized P/L from sell history
//       if ((s as any).sellHistory) {
//         totalRealizedPL += (s as any).sellHistory.reduce((sum: number, sell: any) => sum + (sell.realizedPL || 0), 0);
//       }
//     });

//     const unrealizedPL = currentValue - totalInvestment;
//     const totalPL = unrealizedPL + totalRealizedPL;

//     return {
//       totalUnits,
//       totalSoldUnits,
//       totalInvestment,
//       currentValue,
//       unrealizedPL,
//       realizedPL: totalRealizedPL,
//       totalPL,
//       profitLoss: unrealizedPL,
//       profitLossPercent: totalInvestment > 0 ? (unrealizedPL / totalInvestment) * 100 : 0,
//       totalFees,
//       totalStocks: stocks.length,
//     };
//   }
// }

// services/portfolio.service.ts
import { PortfolioRepository } from "../repositories/portfolio.repository";
import { CreatePortfolioStockDTO, SellStockDTO } from "../dtos/portfolio.dto";
import { NEPSEFeeService } from "./nepse-fee.service";
import { PortfolioStock } from "../types/portfolio.type";
import { Document, Types } from "mongoose";

export interface SellResult {
  stock: PortfolioStock & { _id: string | Types.ObjectId };
  realizedPL: number;
  realizedPLPercent: number;
  soldUnits: number;
  sellPrice: number;
  sellDate: Date;
}

export class PortfolioService {
  repo = new PortfolioRepository();

  async addStock(userId: string, dto: CreatePortfolioStockDTO) {
    const feeBreakdown = NEPSEFeeService.calculateBuyCost(dto.units, dto.buyPrice);
    
    return this.repo.create({
      userId,
      symbol: dto.symbol,
      name: dto.name,
      sector: dto.sector,
      transactionType: dto.transactionType,
      units: dto.units,
      soldUnits: 0,
      buyPrice: dto.buyPrice,
      wacc: feeBreakdown.costPerShare,
      totalCost: feeBreakdown.totalCost,
      ltp: dto.ltp ?? dto.buyPrice, // ✅ use market LTP from Flutter, fallback to buyPrice
      fees: {
        brokerCommission: feeBreakdown.brokerCommission,
        nepseCommission: feeBreakdown.nepseCommission,
        sebonFee: feeBreakdown.sebonFee,
        dpCharge: feeBreakdown.dpCharge
      },
      buyDate: new Date(dto.buyDate),
    });
  }

  async getPortfolio(userId: string) {
    return this.repo.findByUser(userId);
  }

  async removeStock(userId: string, stockId: string) {
    const stock = await this.repo.findById(stockId);
    if (!stock) throw new Error("Stock not found");
    if (stock.userId !== userId) throw new Error("Unauthorized: You can only remove your own stocks");
    return this.repo.delete(stockId);
  }

  async sellStock(userId: string, stockId: string, dto: SellStockDTO): Promise<SellResult> {
    const stock = await this.repo.findById(stockId);
    if (!stock) throw new Error("Stock not found");
    if (stock.userId !== userId) throw new Error("Unauthorized");

    const availableUnits = stock.units - (stock.soldUnits || 0);
    if (dto.units > availableUnits)
      throw new Error(`Cannot sell ${dto.units} units. Only ${availableUnits} units available.`);
    if (dto.units <= 0)
      throw new Error("Units to sell must be greater than 0");

    const sellAmount = dto.units * dto.sellPrice;
    const sellBrokerCommission = sellAmount * 0.0036;
    const sellNepseCommission = sellBrokerCommission * 0.20;
    const sellSebonFee = sellAmount * 0.00015;
    const sellDpCharge = 25;
    const totalSellFees = sellBrokerCommission + sellNepseCommission + sellSebonFee + sellDpCharge;

    const revenueAfterFees = sellAmount - totalSellFees;
    const costBasis = dto.units * stock.wacc;
    const realizedPL = revenueAfterFees - costBasis;
    const realizedPLPercent = costBasis > 0 ? (realizedPL / costBasis) * 100 : 0;

    const updatedStock = await this.repo.updateSoldUnits(stockId, (stock.soldUnits || 0) + dto.units, {
      sellPrice: dto.sellPrice,
      sellDate: new Date(dto.sellDate),
      sellFees: {
        brokerCommission: sellBrokerCommission,
        nepseCommission: sellNepseCommission,
        sebonFee: sellSebonFee,
        dpCharge: sellDpCharge
      },
      realizedPL,
      unitsSold: dto.units
    });

    if (!updatedStock) throw new Error("Failed to update stock. Stock may have been deleted.");

    const stockObject = updatedStock.toObject();
    return {
      stock: { ...stockObject, _id: stockObject._id.toString() } as PortfolioStock & { _id: string },
      realizedPL,
      realizedPLPercent,
      soldUnits: dto.units,
      sellPrice: dto.sellPrice,
      sellDate: new Date(dto.sellDate)
    };
  }

  async getSellHistory(userId: string) {
    return this.repo.findSellHistory(userId);
  }

  async getOverview(userId: string) {
    const stocks = await this.repo.findByUser(userId);
    
    let totalUnits = 0;
    let totalSoldUnits = 0;
    let totalInvestment = 0;
    let currentValue = 0;
    let totalFees = 0;
    let totalRealizedPL = 0;

    stocks.forEach((s) => {
      const remainingUnits = s.units - (s.soldUnits || 0);
      const costBasis = remainingUnits * (s.wacc || s.buyPrice);
      const fees = (s.fees?.brokerCommission || 0) +
                   (s.fees?.nepseCommission || 0) +
                   (s.fees?.sebonFee || 0) +
                   (s.fees?.dpCharge || 0);

      totalUnits += remainingUnits;
      totalSoldUnits += s.soldUnits || 0;
      totalInvestment += costBasis;
      currentValue += remainingUnits * s.ltp;
      totalFees += fees;

      if ((s as any).sellHistory) {
        totalRealizedPL += (s as any).sellHistory.reduce(
          (sum: number, sell: any) => sum + (sell.realizedPL || 0), 0
        );
      }
    });

    const unrealizedPL = currentValue - totalInvestment;
    const totalPL = unrealizedPL + totalRealizedPL;

    return {
      totalUnits,
      totalSoldUnits,
      totalInvestment,
      currentValue,
      unrealizedPL,
      realizedPL: totalRealizedPL,
      totalPL,
      profitLoss: unrealizedPL,
      profitLossPercent: totalInvestment > 0 ? (unrealizedPL / totalInvestment) * 100 : 0,
      totalFees,
      totalStocks: stocks.length,
    };
  }
}