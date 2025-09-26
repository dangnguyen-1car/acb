import React, { useEffect } from 'react';
import { useInvestmentConfigStore, useInvestmentActionStore, useProgressStore } from '../stores';
import { format, startOfMonth, endOfMonth, eachMonthOfInterval, isSameMonth } from 'date-fns';

export const ProgressComparison: React.FC = () => {
  const { config } = useInvestmentConfigStore();
  const { actions, getTotalShares } = useInvestmentActionStore();
  const { calculateProgress, progressSnapshots, variance, isCalculating } = useProgressStore();

  useEffect(() => {
    if (config) {
      calculateProgress(config, actions);
    }
  }, [config, actions, calculateProgress]);

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  const getVarianceColor = (variance: number): string => {
    if (variance > 0) return 'text-green-600';
    if (Math.abs(variance) <= config?.monthlyPurchase! * 0.1) return 'text-blue-600'; // Within 10% of monthly target
    return 'text-red-600';
  };

  const getVarianceIcon = (variance: number): string => {
    if (variance > 0) return '📈';
    if (Math.abs(variance) <= config?.monthlyPurchase! * 0.1) return '🎯';
    return '📉';
  };

  const getVarianceStatus = (variance: number): string => {
    if (variance > 0) return 'Ahead of Plan';
    if (Math.abs(variance) <= config?.monthlyPurchase! * 0.1) return 'On Track';
    return 'Behind Plan';
  };

  const getMonthlyComparison = () => {
    if (!config || !progressSnapshots.length) return [];

    // Generate monthly data from start date to current date
    const startDate = startOfMonth(config.startDate);
    const endDate = startOfMonth(new Date());
    
    const months = eachMonthOfInterval({ start: startDate, end: endDate });
    
    return months.map(month => {
      // Find snapshot for this month
      const snapshot = progressSnapshots.find(s => isSameMonth(s.date, month));
      
      // Calculate planned shares for this month
      const monthsElapsed = Math.floor((month.getTime() - config.startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
      let plannedShares = config.currentShares + (monthsElapsed * config.monthlyPurchase);
      
      // Add dividends for June months
      const year = month.getFullYear();
      const startYear = config.startDate.getFullYear();
      const junesElapsed = Math.max(0, year - startYear + (month.getMonth() >= 5 ? 1 : 0) - (config.startDate.getMonth() >= 5 ? 1 : 0));
      
      if (junesElapsed > 0) {
        // Simplified dividend calculation - in reality this would need the exact shares at each June
        const avgSharesAtJune = config.currentShares + (monthsElapsed / 2 * config.monthlyPurchase);
        plannedShares += avgSharesAtJune * config.dividendRate * junesElapsed;
      }

      // Calculate actual shares up to this month
      const actionsUpToMonth = actions.filter(a => a.date <= endOfMonth(month));
      const actualShares = config.currentShares + actionsUpToMonth.reduce((sum, action) => sum + action.quantity, 0);

      return {
        month,
        plannedShares: Math.floor(plannedShares),
        actualShares,
        variance: actualShares - Math.floor(plannedShares),
        completionPercentage: (actualShares / config.targetShares) * 100
      };
    });
  };

  const monthlyData = getMonthlyComparison();
  const currentShares = config ? config.currentShares + getTotalShares() : 0;
  const completionPercentage = config ? (currentShares / config.targetShares) * 100 : 0;

  // Calculate catch-up recommendation
  const getCatchUpRecommendation = () => {
    if (!config || !variance || variance.variance >= 0) return null;

    const remainingShares = config.targetShares - currentShares;
    const monthsRemaining = Math.ceil(remainingShares / config.monthlyPurchase);
    
    if (monthsRemaining <= 0) return null;

    const requiredMonthly = Math.ceil(remainingShares / monthsRemaining);
    const catchUpAmount = Math.max(0, requiredMonthly - config.monthlyPurchase);

    return {
      monthsRemaining,
      requiredMonthly,
      catchUpAmount,
      newMonthlyTarget: config.monthlyPurchase + catchUpAmount
    };
  };

  const catchUpInfo = getCatchUpRecommendation();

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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Progress Comparison</h1>
        <p className="text-gray-600">Compare your actual investment progress against your planned timeline</p>
      </div>

      {/* Current Status Summary */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <h3 className="text-sm text-gray-600 font-medium">Current Shares</h3>
            <p className="text-3xl font-bold text-blue-600">{formatNumber(currentShares)}</p>
            <p className="text-sm text-gray-500">of {formatNumber(config.targetShares)} target</p>
          </div>
          
          <div className="text-center">
            <h3 className="text-sm text-gray-600 font-medium">Completion</h3>
            <p className="text-3xl font-bold text-green-600">{completionPercentage.toFixed(1)}%</p>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full" 
                style={{ width: `${Math.min(completionPercentage, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-sm text-gray-600 font-medium">Current Status</h3>
            {variance ? (
              <>
                <div className="flex items-center justify-center mb-1">
                  <span className="text-2xl mr-2">{getVarianceIcon(variance.variance)}</span>
                  <p className={`text-xl font-bold ${getVarianceColor(variance.variance)}`}>
                    {getVarianceStatus(variance.variance)}
                  </p>
                </div>
                <p className="text-sm text-gray-500">
                  {variance.variance > 0 ? '+' : ''}{formatNumber(variance.variance)} shares
                  ({variance.percentageVariance > 0 ? '+' : ''}{variance.percentageVariance.toFixed(1)}%)
                </p>
              </>
            ) : (
              <p className="text-xl font-bold text-gray-500">Calculating...</p>
            )}
          </div>

          <div className="text-center">
            <h3 className="text-sm text-gray-600 font-medium">Total Actions</h3>
            <p className="text-3xl font-bold text-purple-600">{actions.length}</p>
            <p className="text-sm text-gray-500">
              {actions.filter(a => a.type === 'purchase').length} purchases, 
              {actions.filter(a => a.type === 'dividend').length} dividends
            </p>
          </div>
        </div>
      </div>

      {/* Catch-up Recommendation */}
      {catchUpInfo && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-start">
            <span className="text-2xl mr-3">⚠️</span>
            <div>
              <h3 className="text-lg font-semibold text-red-800 mb-2">Catch-up Recommendation</h3>
              <p className="text-red-700 mb-3">
                You're behind schedule. To get back on track, consider increasing your monthly investment.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium text-red-800">Current Monthly:</span>
                  <p className="text-red-700">{formatNumber(config.monthlyPurchase)} shares</p>
                </div>
                <div>
                  <span className="font-medium text-red-800">Recommended Monthly:</span>
                  <p className="text-red-700">{formatNumber(catchUpInfo.newMonthlyTarget)} shares</p>
                </div>
                <div>
                  <span className="font-medium text-red-800">Additional Needed:</span>
                  <p className="text-red-700">+{formatNumber(catchUpInfo.catchUpAmount)} shares/month</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Progress Comparison Table */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Monthly Progress Comparison</h2>
          <p className="text-sm text-gray-600">Planned vs actual share accumulation by month</p>
        </div>

        {isCalculating ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Calculating comparison...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Month</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Planned Shares</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Actual Shares</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Variance</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-700">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {monthlyData.slice(-12).map((data, index) => { // Show last 12 months
                  const isCurrentMonth = isSameMonth(data.month, new Date());
                  
                  return (
                    <tr key={index} className={`${isCurrentMonth ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          {format(data.month, 'MMM yyyy')}
                          {isCurrentMonth && (
                            <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">Current</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">{formatNumber(data.plannedShares)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatNumber(data.actualShares)}</td>
                      <td className={`px-4 py-3 text-right font-semibold ${getVarianceColor(data.variance)}`}>
                        {data.variance > 0 ? '+' : ''}{formatNumber(data.variance)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end">
                          <span className="mr-1">{getVarianceIcon(data.variance)}</span>
                          <span className={`text-sm font-medium ${getVarianceColor(data.variance)}`}>
                            {getVarianceStatus(data.variance)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end">
                          <span className="text-xs text-gray-600 mr-2">{data.completionPercentage.toFixed(1)}%</span>
                          <div className="w-12 bg-gray-200 rounded-full h-1">
                            <div
                              className="bg-blue-600 h-1 rounded-full"
                              style={{ width: `${Math.min(data.completionPercentage, 100)}%` }}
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

      {/* Progress Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Performance Analysis</h3>
          <div className="space-y-3">
            {monthlyData.length > 0 && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-600">Months tracked:</span>
                  <span className="font-semibold">{monthlyData.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Months ahead/on track:</span>
                  <span className="font-semibold text-green-600">
                    {monthlyData.filter(d => d.variance >= 0).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Months behind:</span>
                  <span className="font-semibold text-red-600">
                    {monthlyData.filter(d => d.variance < 0).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Average monthly variance:</span>
                  <span className={`font-semibold ${getVarianceColor(monthlyData.reduce((sum, d) => sum + d.variance, 0) / monthlyData.length)}`}>
                    {formatNumber(Math.floor(monthlyData.reduce((sum, d) => sum + d.variance, 0) / monthlyData.length))}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">💡 Recommendations</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            {variance ? (
              variance.variance >= 0 ? (
                <>
                  <li>• 🎉 Congratulations! You're {variance.status.replace('-', ' ')}</li>
                  <li>• Continue your consistent investment strategy</li>
                  <li>• Consider maintaining your current pace to reach your goal early</li>
                  <li>• Track dividend periods for bonus acceleration</li>
                </>
              ) : (
                <>
                  <li>• ⚠️ You're currently behind your investment plan</li>
                  <li>• Consider increasing monthly purchases to catch up</li>
                  <li>• Review your budget to find additional investment capacity</li>
                  <li>• Stay disciplined with monthly investing to get back on track</li>
                </>
              )
            ) : (
              <li>• Start logging your investment actions to see recommendations</li>
            )}
          </ul>
        </div>
      </div>

      {/* Action Items */}
      {actions.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <span className="text-yellow-600 text-xl mr-3">📝</span>
            <div>
              <h3 className="text-sm font-medium text-yellow-900 mb-1">No Actions Logged Yet</h3>
              <p className="text-sm text-yellow-800">
                To see accurate progress comparison, start logging your actual investment purchases and dividend receipts 
                in the Action Log section.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
