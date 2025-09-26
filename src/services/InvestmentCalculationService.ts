import { InvestmentConfig, InvestmentAction, ProgressSnapshot } from '../types/investment';
import { addMonths, getMonth } from 'date-fns';

/**
 * Investment Calculation Service
 * Implements iterative simulation algorithm for accurate timeline projection,
 * accounting for monthly purchases and annual compounding dividends.
 */

export interface ProjectionData {
  date: Date;
  monthsPassed: number;
  monthlyPurchase: number;
  dividendShares: number;
  cumulativeShares: number;
  completionPercentage: number;
}

export interface ProgressData {
  date: Date;
  actualShares: number;
  cumulativeShares: number;
}

export interface VarianceData {
  variance: number;
  percentageVariance: number;
  status: 'ahead' | 'on-track' | 'behind';
}

export interface CompletionEstimate {
  totalMonths: number;
  endDate: Date;
  projectedData: ProjectionData[];
}

export class InvestmentCalculationService {
  /**
   * Calculate complete investment projection using iterative simulation
   * This ensures accuracy for long-term projections with compound growth
   */
  calculateProjection(config: InvestmentConfig): ProjectionData[] {
    const projectionData: ProjectionData[] = [];
    let currentDate = new Date(config.startDate);
    let simulatedShares = config.currentShares;
    let months = 0;

    // Continue simulation until target is reached or reasonable limit (20 years)
    while (simulatedShares < config.targetShares && months < 240) {
      months++;
      currentDate = addMonths(config.startDate, months);
      
      // Add monthly purchase
      simulatedShares += config.monthlyPurchase;
      
      // Check for dividend at end of June each year
      let dividendShares = 0;
      if (getMonth(currentDate) === 5) { // June (0-indexed)
        dividendShares = simulatedShares * config.dividendRate;
        simulatedShares += dividendShares;
      }
      
      // Calculate completion percentage
      const completionPercentage = Math.min(
        (simulatedShares / config.targetShares) * 100,
        100
      );

      // Store data for 6-month intervals or significant milestones
      if (months % 6 === 0 || dividendShares > 0 || completionPercentage >= 100) {
        projectionData.push({
          date: new Date(currentDate),
          monthsPassed: months,
          monthlyPurchase: config.monthlyPurchase,
          dividendShares,
          cumulativeShares: Math.floor(simulatedShares),
          completionPercentage: parseFloat(completionPercentage.toFixed(2))
        });
      }

      // Stop if target is reached
      if (simulatedShares >= config.targetShares) {
        break;
      }
    }

    return projectionData;
  }

  /**
   * Calculate actual progress from logged investment actions
   */
  calculateActualProgress(actions: InvestmentAction[]): ProgressData[] {
    const progressData: ProgressData[] = [];
    let cumulativeShares = 0;

    // Sort actions by date
    const sortedActions = [...actions].sort((a, b) => a.date.getTime() - b.date.getTime());

    sortedActions.forEach(action => {
      cumulativeShares += action.quantity;
      progressData.push({
        date: new Date(action.date),
        actualShares: action.quantity,
        cumulativeShares: Math.floor(cumulativeShares)
      });
    });

    return progressData;
  }

  /**
   * Calculate variance between planned and actual progress
   */
  calculateVariance(planned: number, actual: number): VarianceData {
    const variance = actual - planned;
    const percentageVariance = planned > 0 ? (variance / planned) * 100 : 0;
    
    let status: 'ahead' | 'on-track' | 'behind';
    if (Math.abs(percentageVariance) <= 5) {
      status = 'on-track';
    } else if (percentageVariance > 0) {
      status = 'ahead';
    } else {
      status = 'behind';
    }

    return {
      variance: Math.floor(variance),
      percentageVariance: parseFloat(percentageVariance.toFixed(2)),
      status
    };
  }

  /**
   * Estimate completion timeline with iterative algorithm
   */
  estimateCompletion(config: InvestmentConfig): CompletionEstimate {
    const projectedData = this.calculateProjection(config);
    const lastProjection = projectedData[projectedData.length - 1];

    return {
      totalMonths: lastProjection?.monthsPassed || 0,
      endDate: lastProjection?.date || new Date(),
      projectedData
    };
  }

  /**
   * Calculate catch-up amount required to get back on track
   */
  calculateCatchUpRequired(variance: number, remainingMonths: number): number {
    if (variance >= 0 || remainingMonths <= 0) {
      return 0; // No catch-up needed if ahead or on track
    }

    // Calculate additional monthly purchase needed to compensate for the deficit
    const catchUpPerMonth = Math.abs(variance) / remainingMonths;
    return Math.ceil(catchUpPerMonth);
  }

  /**
   * Generate progress snapshots for comparison charts
   */
  generateProgressSnapshots(
    config: InvestmentConfig,
    actions: InvestmentAction[]
  ): ProgressSnapshot[] {
    const projectedData = this.calculateProjection(config);
    const actualData = this.calculateActualProgress(actions);
    const snapshots: ProgressSnapshot[] = [];

    // Create snapshots for each month with data
    const allDates = new Set([
      ...projectedData.map(p => p.date.toISOString().slice(0, 7)), // YYYY-MM
      ...actualData.map(a => a.date.toISOString().slice(0, 7))
    ]);

    Array.from(allDates).sort().forEach(monthString => {
      const date = new Date(monthString + '-01');
      
      // Find closest projected data
      const projectedShares = projectedData
        .filter(p => p.date <= date)
        .reduce((max, current) => current.date > max.date ? current : max, projectedData[0])
        ?.cumulativeShares || config.currentShares;

      // Find actual shares up to this date
      const actualShares = actualData
        .filter(a => a.date <= date)
        .reduce((total, current) => total + current.actualShares, config.currentShares);

      const variance = this.calculateVariance(projectedShares, actualShares);
      const completionPercentage = Math.min((actualShares / config.targetShares) * 100, 100);

      snapshots.push({
        date,
        plannedShares: projectedShares,
        actualShares,
        variance: variance.variance,
        completionPercentage: parseFloat(completionPercentage.toFixed(2))
      });
    });

    return snapshots;
  }
}
