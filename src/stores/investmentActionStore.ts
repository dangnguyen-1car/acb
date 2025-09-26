import { create } from 'zustand';
import { InvestmentAction } from '../types/investment';
import { DataService } from '../services/DataService';

interface InvestmentActionState {
  actions: InvestmentAction[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  addAction: (action: Omit<InvestmentAction, 'id' | 'createdAt'>) => Promise<void>;
  loadActions: (dateRange?: { start: Date; end: Date }) => Promise<void>;
  deleteAction: (actionId: string) => Promise<void>;
  getActionsByType: (type: 'purchase' | 'dividend') => InvestmentAction[];
  getTotalShares: () => number;
  getActionsInDateRange: (start: Date, end: Date) => InvestmentAction[];
  clearError: () => void;
}

const dataService = new DataService();

export const useInvestmentActionStore = create<InvestmentActionState>()((set, get) => ({
  actions: [],
  isLoading: false,
  error: null,

  addAction: async (actionData) => {
    set({ isLoading: true, error: null });
    try {
      const action: InvestmentAction = {
        ...actionData,
        id: crypto.randomUUID(),
        createdAt: new Date()
      };

      await dataService.saveAction(action);
      
      // Add to local state
      set(state => ({
        actions: [...state.actions, action].sort((a, b) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        ),
        isLoading: false
      }));
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add action',
        isLoading: false 
      });
      throw error;
    }
  },

  loadActions: async (dateRange) => {
    set({ isLoading: true, error: null });
    try {
      const actions = await dataService.loadActions(dateRange);
      set({ 
        actions: actions.sort((a, b) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        ),
        isLoading: false 
      });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load actions',
        isLoading: false 
      });
      throw error;
    }
  },

  deleteAction: async (actionId) => {
    set({ isLoading: true, error: null });
    try {
      await dataService.deleteAction(actionId);
      
      // Remove from local state
      set(state => ({
        actions: state.actions.filter(action => action.id !== actionId),
        isLoading: false
      }));
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete action',
        isLoading: false 
      });
      throw error;
    }
  },

  getActionsByType: (type) => {
    const { actions } = get();
    return actions.filter(action => action.type === type);
  },

  getTotalShares: () => {
    const { actions } = get();
    return actions.reduce((total, action) => total + action.quantity, 0);
  },

  getActionsInDateRange: (start, end) => {
    const { actions } = get();
    return actions.filter(action => {
      const actionDate = new Date(action.date);
      return actionDate >= start && actionDate <= end;
    });
  },

  clearError: () => {
    set({ error: null });
  }
}));
