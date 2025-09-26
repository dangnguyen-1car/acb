/**
 * Core data models and TypeScript interfaces for the ACB Investment Tracker
 * Based on the design document specifications
 */

export interface InvestmentConfig {
  id: string;
  currentShares: number;
  monthlyPurchase: number;
  dividendRate: number; // as decimal (0.15 for 15%)
  targetShares: number; // fixed at 500,000
  startDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvestmentAction {
  id: string;
  type: 'purchase' | 'dividend';
  date: Date;
  quantity: number;
  notes?: string;
  createdAt: Date;
}

export interface ProgressSnapshot {
  date: Date;
  plannedShares: number;
  actualShares: number;
  variance: number;
  completionPercentage: number;
}

export interface NotificationSettings {
  monthlyReminders: boolean;
  dividendReminders: boolean;
  alertsEnabled: boolean;
  missedPurchaseThreshold: number; // months
}
