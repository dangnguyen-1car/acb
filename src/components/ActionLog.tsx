import React, { useState, useEffect } from 'react';
import { useInvestmentActionStore } from '../stores';
import { InvestmentAction } from '../types/investment';
import { format } from 'date-fns';

export const ActionLog: React.FC = () => {
  const { actions, addAction, loadActions, deleteAction, isLoading, error, clearError } = useInvestmentActionStore();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'purchase' as 'purchase' | 'dividend',
    date: format(new Date(), 'yyyy-MM-dd'),
    quantity: 0,
    notes: ''
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadActions();
  }, [loadActions]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (formData.quantity <= 0) {
      errors.quantity = 'Quantity must be greater than 0';
    }
    if (formData.quantity > 100000) {
      errors.quantity = 'Quantity seems unreasonably high';
    }

    const actionDate = new Date(formData.date);
    const today = new Date();
    if (actionDate > today) {
      errors.date = 'Action date cannot be in the future';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    clearError();

    try {
      await addAction({
        type: formData.type,
        date: new Date(formData.date),
        quantity: formData.quantity,
        notes: formData.notes || undefined
      });

      // Reset form
      setFormData({
        type: 'purchase',
        date: format(new Date(), 'yyyy-MM-dd'),
        quantity: 0,
        notes: ''
      });
      setShowForm(false);
    } catch (err) {
      console.error('Failed to add action:', err);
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

  const handleDelete = async (actionId: string) => {
    if (window.confirm('Are you sure you want to delete this action?')) {
      try {
        await deleteAction(actionId);
      } catch (err) {
        console.error('Failed to delete action:', err);
      }
    }
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  const getActionIcon = (type: 'purchase' | 'dividend') => {
    return type === 'purchase' ? '💰' : '🎁';
  };

  const getActionColor = (type: 'purchase' | 'dividend') => {
    return type === 'purchase' ? 'text-green-600' : 'text-purple-600';
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Action Log</h1>
          <p className="text-gray-600 mt-2">Track your actual investment purchases and dividend receipts</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
        >
          + Add Action
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Add Action Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Add Investment Action</h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Action Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => handleInputChange('type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="purchase">💰 Purchase</option>
                  <option value="dividend">🎁 Dividend</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    validationErrors.date ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {validationErrors.date && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.date}</p>
                )}
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity (shares)</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => handleInputChange('quantity', parseInt(e.target.value) || 0)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    validationErrors.quantity ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="800"
                />
                {validationErrors.quantity && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.quantity}</p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Additional notes about this action..."
                />
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Saving...' : 'Save Action'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Actions List */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Investment Actions History</h2>
          <p className="text-sm text-gray-600">Total actions: {actions.length}</p>
        </div>

        {actions.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {actions.map((action) => (
              <div key={action.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-2xl">{getActionIcon(action.type)}</span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className={`font-semibold capitalize ${getActionColor(action.type)}`}>
                          {action.type}
                        </h3>
                        <span className="text-gray-500">•</span>
                        <span className="text-sm text-gray-600">
                          {new Date(action.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-lg font-semibold text-gray-900">
                        +{formatNumber(action.quantity)} shares
                      </p>
                      {action.notes && (
                        <p className="text-sm text-gray-600 mt-1">{action.notes}</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(action.id)}
                    className="text-red-500 hover:text-red-700 p-2 rounded-md hover:bg-red-50"
                    title="Delete action"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <span className="text-6xl mb-4 block">📝</span>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No actions logged yet</h3>
            <p className="text-gray-600 mb-6">Start by logging your first investment purchase or dividend receipt</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium"
            >
              Add First Action
            </button>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {actions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-green-50 rounded-lg p-6">
            <div className="flex items-center">
              <span className="text-2xl mr-3">💰</span>
              <div>
                <p className="text-sm text-green-600 font-medium">Total Purchases</p>
                <p className="text-2xl font-bold text-green-700">
                  {actions.filter(a => a.type === 'purchase').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 rounded-lg p-6">
            <div className="flex items-center">
              <span className="text-2xl mr-3">🎁</span>
              <div>
                <p className="text-sm text-purple-600 font-medium">Total Dividends</p>
                <p className="text-2xl font-bold text-purple-700">
                  {actions.filter(a => a.type === 'dividend').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 rounded-lg p-6">
            <div className="flex items-center">
              <span className="text-2xl mr-3">📊</span>
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Shares Added</p>
                <p className="text-2xl font-bold text-blue-700">
                  {formatNumber(actions.reduce((sum, action) => sum + action.quantity, 0))}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-md shadow-lg">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Loading...
          </div>
        </div>
      )}
    </div>
  );
};
