// types/portfolio.type.ts
// Base interface for database
export interface PortfolioStock {
  _id?: string;
  userId: string;
  symbol: string;
  name: string;
  sector?: string;
  transactionType: "secondary" | "ipo" | "fpo" | "right" | "bonus";
  units: number;
  soldUnits: number;
  buyPrice: number;
  wacc: number;            // NEW
  totalCost: number;       // NEW
  fees?: FeeBreakdown;     // NEW
  ltp: number;
  buyDate: Date;
  previousClose?: number;
  open?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface FeeBreakdown {
  brokerCommission: number;
  nepseCommission: number;
  sebonFee: number;
  dpCharge: number;
}