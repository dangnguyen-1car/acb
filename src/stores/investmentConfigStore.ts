import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { InvestmentConfig } from '../types/investment';
import { DataService } from '../services/DataService';

interface InvestmentConfigState {
  config: InvestmentConfig | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setConfig: (config: InvestmentConfig) => Promise<void>;
  loadConfig: () => Promise<void>;
  updateConfig: (updates: Partial<InvestmentConfig>) => Promise<void>;
  resetConfig: () => Promise<void>;
  clearError: () => void;
}

const dataService = new DataService();

export const useInvestmentConfigStore = create<InvestmentConfigState>()(
  persist(
    (set, get) => ({
      config: null,
      isLoading: false,
      error: null,

      setConfig: async (config: InvestmentConfig) => {
        set({ isLoading: true, error: null });
        try {
          await dataService.saveConfig(config);
          set({ config, isLoading: false });
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to save configuration',
            isLoading: false 
          });
          throw error;
        }
      },

      loadConfig: async () => {
        set({ isLoading: true, error: null });
        try {
          const config = await dataService.loadConfig();
          set({ config, isLoading: false });
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to load configuration',
            isLoading: false 
          });
          throw error;
        }
      },

      updateConfig: async (updates: Partial<InvestmentConfig>) => {
        const { config } = get();
        if (!config) {
          throw new Error('No configuration to update');
        }

        const updatedConfig: InvestmentConfig = {
          ...config,
          ...updates,
          updatedAt: new Date()
        };

        await get().setConfig(updatedConfig);
      },

      resetConfig: async () => {
        set({ isLoading: true, error: null });
        try {
          await dataService.clearAllData();
          set({ config: null, isLoading: false });
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to reset configuration',
            isLoading: false 
          });
          throw error;
        }
      },

      clearError: () => {
        set({ error: null });
      }
    }),
    {
      name: 'investment-config-store',
      partialize: (state) => ({ 
        config: state.config 
      })
    }
  )
);
