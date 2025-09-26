import React, { useEffect, useState } from 'react';
import { useInvestmentConfigStore, useInvestmentActionStore, useProgressStore } from '../stores';

interface ProgressCircleProps {
  percentage: number;
  size?: number;
}

const ProgressCircle: React.FC<ProgressCircleProps> = ({ percentage, size = 200 }) => {
  const radius = (size - 20) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth="10"
          fill="transparent"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#3b82f6"
          strokeWidth="10"
          fill="transparent"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-3xl font-bold text-gray-900">{percentage.toFixed(1)}%</div>
          <div className="text-sm text-gray-600">Complete</div>
        </div>
      </div>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const { config, loadConfig } = useInvestmentConfigStore();
  const { actions, loadActions, getTotalShares } = useInvestmentActionStore();
  const { calculateProgress, completionEstimate, variance, isCalculating } = useProgressStore();
  
  const [stats, setStats] = useState({
    currentShares: 0,
    targetShares: 500000,
    completionPercentage: 0,
    totalActualShares: 0,
    estimatedCompletion: null as Date | null,
    monthsRemaining: 0
  });

  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        await loadConfig();
        await loadActions();
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      }
    };

    initializeDashboard();
  }, [loadConfig, loadActions]);

  useEffect(() => {
    const updateStats = async () => {
      if (config) {
        try {
          await calculateProgress(config, actions);
          
          const totalActualShares = config.currentShares + getTotalShares();
          const completionPercentage = (totalActualShares / config.targetShares) * 100;

          setStats({
            currentShares: config.currentShares,
            targetShares: config.targetShares,
            completionPercentage: Math.min(completionPercentage, 100),
            totalActualShares,
            estimatedCompletion: completionEstimate?.endDate || null,
            monthsRemaining: completionEstimate?.totalMonths || 0
          });
        } catch (error) {
          console.error('Failed to calculate progress:', error);
        }
      }
    };

    if (config) {
      updateStats();
    }
  }, [config, actions, calculateProgress, completionEstimate, getTotalShares]);

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  const formatDate = (date: Date | null): string => {
    if (!date) return 'Calculating...';
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getVarianceColor = (variance: any) => {
    if (!variance) return 'text-gray-600';
    switch (variance.status) {
      case 'ahead': return 'text-green-600';
      case 'on-track': return 'text-blue-600';
      case 'behind': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getVarianceIcon = (variance: any) => {
    if (!variance) return '📊';
    switch (variance.status) {
      case 'ahead': return '📈';
      case 'on-track': return '🎯';
      case 'behind': return '📉';
      default: return '📊';
    }
  };

  if (!config) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading your investment data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Investment Dashboard</h1>
        <p className="text-gray-600 mt-2">Track your progress toward 500,000 ACB shares</p>
      </div>

      {/* Progress Overview */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col lg:flex-row items-center justify-between space-y-6 lg:space-y-0 lg:space-x-8">
          {/* Progress Circle */}
          <div className="flex-shrink-0">
            <ProgressCircle percentage={stats.completionPercentage} size={200} />
          </div>

          {/* Progress Details */}
          <div className="flex-1 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center md:text-left">
                <h3 className="text-lg font-semibold text-gray-700">Current Progress</h3>
                <p className="text-3xl font-bold text-blue-600">
                  {formatNumber(stats.totalActualShares)}
                </p>
                <p className="text-sm text-gray-600">of {formatNumber(stats.targetShares)} shares</p>
              </div>

              <div className="text-center md:text-left">
                <h3 className="text-lg font-semibold text-gray-700">Estimated Completion</h3>
                <p className="text-xl font-semibold text-gray-800">
                  {formatDate(stats.estimatedCompletion)}
                </p>
                <p className="text-sm text-gray-600">
                  (~{stats.monthsRemaining} months remaining)
                </p>
              </div>
            </div>

            {/* Variance Status */}
            {variance && (
              <div className="mt-4 p-4 bg-gray-50 rounded-md">
                <div className="flex items-center">
                  <span className="text-2xl mr-2">{getVarianceIcon(variance)}</span>
                  <div>
                    <p className={`font-semibold ${getVarianceColor(variance)}`}>
                      You are {variance.status.replace('-', ' ')}
                    </p>
                    <p className="text-sm text-gray-600">
                      {variance.variance > 0 ? '+' : ''}{formatNumber(variance.variance)} shares 
                      ({variance.percentageVariance > 0 ? '+' : ''}{variance.percentageVariance.toFixed(1)}%)
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <span className="text-blue-600 text-xl">📊</span>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Initial Shares</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(stats.currentShares)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <span className="text-green-600 text-xl">💰</span>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Monthly Target</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(config.monthlyPurchase)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <span className="text-purple-600 text-xl">🎁</span>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Dividend Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {(config.dividendRate * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <span className="text-yellow-600 text-xl">📈</span>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Actions</p>
              <p className="text-2xl font-bold text-gray-900">
                {actions.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</h3>
        {actions.length > 0 ? (
          <div className="space-y-3">
            {actions.slice(-5).reverse().map((action, index) => (
              <div key={action.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div className="flex items-center">
                  <span className="text-lg mr-3">
                    {action.type === 'purchase' ? '💰' : '🎁'}
                  </span>
                  <div>
                    <p className="font-medium text-gray-900">
                      {action.type === 'purchase' ? 'Purchase' : 'Dividend'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(action.date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    +{formatNumber(action.quantity)} shares
                  </p>
                  {action.notes && (
                    <p className="text-xs text-gray-500">{action.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <span className="text-4xl">📝</span>
            <p className="text-gray-600 mt-2">No investment actions logged yet</p>
            <p className="text-sm text-gray-500">Start by logging your first purchase or dividend</p>
          </div>
        )}
      </div>

      {/* Next Milestone */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-md p-6 text-white">
        <h3 className="text-xl font-semibold mb-4">Next Milestone</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100">Next dividend period</p>
            <p className="text-2xl font-bold">June 2024</p>
            <p className="text-blue-100">Expected bonus shares based on current pace</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold">
              {formatNumber(Math.floor(stats.totalActualShares * config.dividendRate))}
            </p>
            <p className="text-blue-100">estimated shares</p>
          </div>
        </div>
      </div>

      {isCalculating && (
        <div className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-md shadow-lg">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Calculating...
          </div>
        </div>
      )}
    </div>
  );
};
