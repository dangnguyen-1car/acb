import React, { useState, useEffect } from 'react';
import { useInvestmentConfigStore } from '../stores';
import { InvestmentConfig } from '../types/investment';
import { format } from 'date-fns';

interface SetupFormProps {
  onComplete: () => void;
  isEdit?: boolean;
}

export const SetupForm: React.FC<SetupFormProps> = ({ onComplete, isEdit = false }) => {
  const { config, setConfig, updateConfig, isLoading, error, clearError } = useInvestmentConfigStore();
  
  const [formData, setFormData] = useState({
    currentShares: 15000,
    monthlyPurchase: 800,
    dividendRate: 15,
    startDate: format(new Date(), 'yyyy-MM-dd')
  });
  
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Load existing config for editing
  useEffect(() => {
    if (isEdit && config) {
      setFormData({
        currentShares: config.currentShares,
        monthlyPurchase: config.monthlyPurchase,
        dividendRate: config.dividendRate * 100, // Convert to percentage
        startDate: format(config.startDate, 'yyyy-MM-dd')
      });
    }
  }, [isEdit, config]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (formData.currentShares < 0) {
      errors.currentShares = 'Current shares must be 0 or greater';
    }
    if (formData.currentShares > 500000) {
      errors.currentShares = 'Current shares cannot exceed target (500,000)';
    }

    if (formData.monthlyPurchase <= 0) {
      errors.monthlyPurchase = 'Monthly purchase must be greater than 0';
    }
    if (formData.monthlyPurchase > 10000) {
      errors.monthlyPurchase = 'Monthly purchase seems unreasonably high';
    }

    if (formData.dividendRate < 0 || formData.dividendRate > 100) {
      errors.dividendRate = 'Dividend rate must be between 0% and 100%';
    }

    const startDate = new Date(formData.startDate);
    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    
    if (startDate > oneYearFromNow) {
      errors.startDate = 'Start date cannot be more than 1 year in the future';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    clearError();

    try {
      const configData: InvestmentConfig = {
        id: config?.id || crypto.randomUUID(),
        currentShares: formData.currentShares,
        monthlyPurchase: formData.monthlyPurchase,
        dividendRate: formData.dividendRate / 100, // Convert percentage to decimal
        targetShares: 500000, // Fixed target
        startDate: new Date(formData.startDate),
        createdAt: config?.createdAt || new Date(),
        updatedAt: new Date()
      };

      if (isEdit) {
        await updateConfig(configData);
      } else {
        await setConfig(configData);
      }

      onComplete();
    } catch (err) {
      console.error('Failed to save configuration:', err);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear validation error when user starts typing
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const resetToDefaults = () => {
    setFormData({
      currentShares: 15000,
      monthlyPurchase: 800,
      dividendRate: 15,
      startDate: format(new Date(), 'yyyy-MM-dd')
    });
    setValidationErrors({});
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {isEdit ? 'Update Investment Configuration' : 'ACB Investment Tracker Setup'}
        </h1>
        <p className="text-gray-600">
          Configure your investment parameters to start tracking your progress toward 500,000 ACB shares.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Configuration Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Current Shares */}
        <div>
          <label htmlFor="currentShares" className="block text-sm font-medium text-gray-700 mb-1">
            Current Shares
          </label>
          <input
            type="number"
            id="currentShares"
            value={formData.currentShares}
            onChange={(e) => handleInputChange('currentShares', parseInt(e.target.value) || 0)}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.currentShares ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="15000"
          />
          {validationErrors.currentShares && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.currentShares}</p>
          )}
          <p className="mt-1 text-sm text-gray-500">
            Number of ACB shares you currently own
          </p>
        </div>

        {/* Monthly Purchase */}
        <div>
          <label htmlFor="monthlyPurchase" className="block text-sm font-medium text-gray-700 mb-1">
            Monthly Purchase Amount (shares)
          </label>
          <input
            type="number"
            id="monthlyPurchase"
            value={formData.monthlyPurchase}
            onChange={(e) => handleInputChange('monthlyPurchase', parseInt(e.target.value) || 0)}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.monthlyPurchase ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="800"
          />
          {validationErrors.monthlyPurchase && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.monthlyPurchase}</p>
          )}
          <p className="mt-1 text-sm text-gray-500">
            Number of shares you plan to purchase each month
          </p>
        </div>

        {/* Dividend Rate */}
        <div>
          <label htmlFor="dividendRate" className="block text-sm font-medium text-gray-700 mb-1">
            Annual Dividend Rate (%)
          </label>
          <input
            type="number"
            id="dividendRate"
            value={formData.dividendRate}
            onChange={(e) => handleInputChange('dividendRate', parseFloat(e.target.value) || 0)}
            step="0.1"
            min="0"
            max="100"
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.dividendRate ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="15"
          />
          {validationErrors.dividendRate && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.dividendRate}</p>
          )}
          <p className="mt-1 text-sm text-gray-500">
            Expected annual dividend rate (distributed in June)
          </p>
        </div>

        {/* Start Date */}
        <div>
          <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
            Investment Start Date
          </label>
          <input
            type="date"
            id="startDate"
            value={formData.startDate}
            onChange={(e) => handleInputChange('startDate', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.startDate ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {validationErrors.startDate && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.startDate}</p>
          )}
          <p className="mt-1 text-sm text-gray-500">
            Date when you started or plan to start your investment journey
          </p>
        </div>

        {/* Target Shares (Display Only) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Target Shares
          </label>
          <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md text-gray-700">
            500,000 shares (fixed goal)
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Your investment goal - this cannot be changed
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 pt-6">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? 'Saving...' : isEdit ? 'Update Configuration' : 'Start Tracking'}
          </button>
          
          <button
            type="button"
            onClick={resetToDefaults}
            className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 font-medium"
          >
            Reset to Defaults
          </button>
        </div>

        {/* Help Text */}
        <div className="mt-6 p-4 bg-blue-50 rounded-md">
          <h3 className="text-sm font-medium text-blue-900 mb-2">💡 Setup Tips</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Default values are optimized for typical ACB investment strategies</li>
            <li>• You can modify these settings later from the Settings page</li>
            <li>• Start date affects dividend calculations and timeline projections</li>
            <li>• Dividend rate is applied annually in June based on shares owned</li>
          </ul>
        </div>
      </form>
    </div>
  );
};
