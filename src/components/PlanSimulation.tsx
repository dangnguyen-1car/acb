import React, { useEffect, useState } from 'react';
import { useInvestmentConfigStore, useProgressStore } from '../stores';
import { ProjectionData } from '../services/InvestmentCalculationService';
import { format, addMonths } from 'date-fns';

export const PlanSimulation: React.FC = () => {
  const { config } = useInvestmentConfigStore();
  const { updateProjections, completionEstimate, projectedData, isCalculating } = useProgressStore();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'6months' | '1year' | '3years' | 'all'>('1year');

  useEffect(() => {
    if (config) {
      updateProjections(config);
    }
  }, [config, updateProjections]);

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  const formatDate = (date: Date): string => {
    return format(date, 'MMM yyyy');
  };

  const getFilteredProjections = (): ProjectionData[] => {
    if (!projectedData.length) return [];
    
    const now = new Date();
    let cutoffDate: Date;
    
    switch (selectedTimeframe) {
      case '6months':
        cutoffDate = addMonths(now, 6);
        break;
      case '1year':
        cutoffDate = addMonths(now, 12);
        break;
      case '3years':
        cutoffDate = addMonths(now, 36);
        break;
      default:
        return projectedData;
    }

    return projectedData.filter(p => p.date <= cutoffDate);
  };

  const getCompletionStats = () => {
    if (!completionEstimate || !config) return null;
    
    const yearsToCompletion = completionEstimate.totalMonths / 12;
    const totalInvestment = config.monthlyPurchase * completionEstimate.totalMonths;
    
    return {
      totalMonths: completionEstimate.totalMonths,
      years: yearsToCompletion,
      endDate: completionEstimate.endDate,
      totalInvestment,
      dividendBonus: config.targetShares - config.currentShares - totalInvestment
    };
  };

  const stats = getCompletionStats();

  if (!config) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <span className="text-4xl mb-4 block">⚙️</span>
          <p className="text-gray-600">Please set up your investment configuration first</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Investment Plan Simulation</h1>
        <p className="text-gray-600">
          Projected timeline to reach your goal of {formatNumber(config.targetShares)} ACB shares
        </p>
      </div>

      {/* Completion Summary */}
      {stats && (
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
            <div>
              <h3 className="text-blue-100 text-sm font-medium">Estimated Completion</h3>
              <p className="text-2xl font-bold">{formatDate(stats.endDate)}</p>
              <p className="text-blue-100 text-sm">({stats.years.toFixed(1)} years)</p>
            </div>
            <div>
              <h3 className="text-blue-100 text-sm font-medium">Total Investment</h3>
              <p className="text-2xl font-bold">{formatNumber(stats.totalInvestment)}</p>
              <p className="text-blue-100 text-sm">shares purchased</p>
            </div>
            <div>
              <h3 className="text-blue-100 text-sm font-medium">Dividend Bonus</h3>
              <p className="text-2xl font-bold">{formatNumber(Math.floor(stats.dividendBonus))}</p>
              <p className="text-blue-100 text-sm">bonus shares</p>
            </div>
            <div>
              <h3 className="text-blue-100 text-sm font-medium">Monthly Target</h3>
              <p className="text-2xl font-bold">{formatNumber(config.monthlyPurchase)}</p>
              <p className="text-blue-100 text-sm">shares/month</p>
            </div>
          </div>
        </div>
      )}

      {/* Timeframe Filter */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex flex-wrap justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Projection Timeline</h2>
          <div className="flex space-x-2">
            {[
              { key: '6months', label: '6 Months' },
              { key: '1year', label: '1 Year' },
              { key: '3years', label: '3 Years' },
              { key: 'all', label: 'Complete Plan' }
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setSelectedTimeframe(key as any)}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  selectedTimeframe === key
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Projection Table */}
        {isCalculating ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Calculating projections...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Period</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Month</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Monthly Purchase</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Dividend Bonus</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Cumulative Total</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {getFilteredProjections().map((projection, index) => {
                  const isCurrentPeriod = projection.date <= new Date();
                  const isDividendMonth = projection.dividendShares > 0;
                  
                  return (
                    <tr key={index} className={`${isCurrentPeriod ? 'bg-blue-50' : 'hover:bg-gray-50'} ${isDividendMonth ? 'border-l-4 border-l-purple-500' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          {formatDate(projection.date)}
                          {isCurrentPeriod && (
                            <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">Current</span>
                          )}
                          {isDividendMonth && (
                            <span className="ml-2 px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded">Dividend</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">{projection.monthsPassed}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(projection.monthlyPurchase)}</td>
                      <td className="px-4 py-3 text-right">
                        {projection.dividendShares > 0 ? (
                          <span className="font-semibold text-purple-600">
                            +{formatNumber(Math.floor(projection.dividendShares))}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatNumber(projection.cumulativeShares)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end">
                          <span className="text-sm font-medium">{projection.completionPercentage.toFixed(1)}%</span>
                          <div className="ml-2 w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${Math.min(projection.completionPercentage, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Key Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Key Insights</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• Monthly purchases of {formatNumber(config.monthlyPurchase)} shares will steadily build your portfolio</li>
            <li>• Annual dividend bonus of {(config.dividendRate * 100).toFixed(1)}% is applied each June</li>
            <li>• Dividend compounds your growth, reducing time to goal by several months</li>
            <li>• Consistent monthly investing is key to staying on track</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🎯 Milestones</h3>
          <div className="space-y-3">
            {[25, 50, 75, 90].map(percent => {
              const targetShares = Math.floor(config.targetShares * (percent / 100));
              const milestone = projectedData.find(p => p.cumulativeShares >= targetShares);
              
              return (
                <div key={percent} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">{percent}% Complete</span>
                  <div className="text-right">
                    <div className="font-semibold">{formatNumber(targetShares)} shares</div>
                    <div className="text-xs text-gray-500">
                      {milestone ? formatDate(milestone.date) : 'Calculating...'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dividend Schedule */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">🎁 Dividend Schedule</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projectedData.filter(p => p.dividendShares > 0).slice(0, 6).map((dividend, index) => (
            <div key={index} className="border border-purple-200 rounded-lg p-4 bg-purple-50">
              <div className="text-sm text-purple-600 font-medium">
                June {dividend.date.getFullYear()}
              </div>
              <div className="text-lg font-bold text-purple-700">
                +{formatNumber(Math.floor(dividend.dividendShares))} shares
              </div>
              <div className="text-xs text-purple-600">
                {(config.dividendRate * 100).toFixed(1)}% on {formatNumber(Math.floor(dividend.cumulativeShares - dividend.dividendShares))} shares
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Help Text */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <h3 className="text-sm font-medium text-yellow-900 mb-2">💡 How to Read This Simulation</h3>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• <strong>Monthly Purchase:</strong> Regular shares you buy each month</li>
          <li>• <strong>Dividend Bonus:</strong> Additional shares received in June each year</li>
          <li>• <strong>Purple highlight:</strong> Months when dividends are distributed</li>
          <li>• <strong>Blue highlight:</strong> Current time period (if applicable)</li>
          <li>• This simulation assumes consistent monthly investing and historical dividend rates</li>
        </ul>
      </div>
    </div>
  );
};
