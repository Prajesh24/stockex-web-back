// // dtos/portfolio.dto.ts
// import { z } from "zod";

// export type TransactionType = "secondary" | "ipo" | "fpo" | "right" | "bonus";

// export const CreatePortfolioStockSchema = z.object({
//   symbol: z.string().min(1),
//   name: z.string().min(1),
//   sector: z.string().optional(),
//   transactionType: z.enum(["secondary", "ipo", "fpo", "right", "bonus"]),
//   units: z.number().positive(),
//   buyPrice: z.number().nonnegative(),
//   buyDate: z.string(),
// });

// export const SellStockSchema = z.object({
//   units: z.number().positive(),
//   sellPrice: z.number().positive(),
//   sellDate: z.string(),
// });

// export interface CreatePortfolioStockDTO {
//   symbol: string;
//   name: string;
//   sector?: string;
//   transactionType: TransactionType;
//   units: number;
//   buyPrice: number;
//   buyDate: string;
// }

// export interface SellStockDTO {
//   units: number;
//   sellPrice: number;
//   sellDate: string;
// }


// dtos/portfolio.dto.ts
import { z } from "zod";

export type TransactionType = "secondary" | "ipo" | "fpo" | "right" | "bonus";

export const CreatePortfolioStockSchema = z.object({
  symbol: z.string().min(1),
  name: z.string().min(1),
  sector: z.string().optional(),
  transactionType: z.enum(["secondary", "ipo", "fpo", "right", "bonus"]),
  units: z.number().positive(),
  buyPrice: z.number().nonnegative(),
  buyDate: z.string(),
  ltp: z.number().nonnegative().optional(), // ✅ added
});

export const SellStockSchema = z.object({
  units: z.number().positive(),
  sellPrice: z.number().positive(),
  sellDate: z.string(),
});

export interface CreatePortfolioStockDTO {
  symbol: string;
  name: string;
  sector?: string;
  transactionType: TransactionType;
  units: number;
  buyPrice: number;
  buyDate: string;
  ltp?: number; // ✅ added
}

export interface SellStockDTO {
  units: number;
  sellPrice: number;
  sellDate: string;
}