// models/portfolio.model.ts
import mongoose from "mongoose";

const FeeSchema = new mongoose.Schema({
  brokerCommission: { type: Number, default: 0 },
  nepseCommission: { type: Number, default: 0 },
  sebonFee: { type: Number, default: 0 },
  dpCharge: { type: Number, default: 0 }
}, { _id: false });

const SellHistorySchema = new mongoose.Schema({
  unitsSold: { type: Number, required: true },
  sellPrice: { type: Number, required: true },
  sellDate: { type: Date, required: true },
  sellFees: { type: FeeSchema, default: () => ({}) },
  realizedPL: { type: Number, required: true }, // Profit/Loss from this sell
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const PortfolioSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    symbol: { type: String, required: true },
    name: { type: String, required: true },
    sector: { type: String },
    transactionType: {
      type: String,
      enum: ["secondary", "ipo", "fpo", "right", "bonus"],
      required: true,
    },
    units: { type: Number, required: true },
    soldUnits: { type: Number, default: 0 },
    
    buyPrice: { type: Number, required: true },
    wacc: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    
    fees: { type: FeeSchema, default: () => ({}) },
    sellHistory: [SellHistorySchema], // NEW: Track all sells

    ltp: { type: Number, default: 0 },
    buyDate: { type: Date, required: true },
    previousClose: { type: Number },
    open: { type: Number },
  },
  { timestamps: true }
);

export const PortfolioModel = mongoose.model("Portfolio", PortfolioSchema);