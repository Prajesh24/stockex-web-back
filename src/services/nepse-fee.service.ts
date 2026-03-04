// services/nepse-fee.service.ts
export interface TransactionBreakdown {
  baseAmount: number;
  brokerCommission: number;
  nepseCommission: number;
  sebonFee: number;
  dpCharge: number;
  totalCost: number;
  costPerShare: number;
}

export class NEPSEFeeService {
  // Broker commission tiers (as of Jestha 01, 2081) [^36^][^42^]
  static getBrokerCommissionRate(amount: number): number {
    if (amount <= 50000) return 0.0036;      // 0.36%
    if (amount <= 500000) return 0.0033;   // 0.33%
    if (amount <= 2000000) return 0.0031;  // 0.31%
    if (amount <= 10000000) return 0.0027; // 0.27%
    return 0.0024; // 0.24% for above 1 crore
  }

  static calculateBuyCost(units: number, pricePerShare: number): TransactionBreakdown {
    const baseAmount = units * pricePerShare;
    const brokerRate = this.getBrokerCommissionRate(baseAmount);
    
    // Total commission = Broker (79.4%) + NEPSE (20%) + SEBON (0.6%)
    // But we calculate components separately for transparency
    const brokerCommission = baseAmount * brokerRate;
    const nepseCommission = brokerCommission * 0.20; // 20% of broker commission [^37^]
    const sebonFee = baseAmount * 0.00015; // 0.015% [^37^]
    const dpCharge = 25; // Fixed NPR 25 per transaction [^37^]

    const totalCost = baseAmount + brokerCommission + nepseCommission + sebonFee + dpCharge;

    return {
      baseAmount,
      brokerCommission,
      nepseCommission,
      sebonFee,
      dpCharge,
      totalCost,
      costPerShare: totalCost / units
    };
  }
}