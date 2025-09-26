import { create } from 'zustand';
import { InvestmentConfig, InvestmentAction, ProgressSnapshot } from '../types/investment';
import { InvestmentCalculationService, ProjectionData, CompletionEstimate, VarianceData } from '../services/InvestmentCalculationService';
import { DataService } from '../services/DataService';

interface ProgressState {
  projectedData: ProjectionData[];
  progressSnapshots: ProgressSnapshot[];
  completionEstimate: CompletionEstimate | null;
  variance: VarianceData | null;
  isCalculating: boolean;
  error: string | null;
  
  // Simulation state for 'what-if' planner (separate from persisted data)
  simulationConfig: InvestmentConfig | null;
  simulationProjection: ProjectionData[];
  isSimulating: boolean;
  
  // Actions
  calculateProgress: (config: InvestmentConfig, actions: InvestmentAction[]) => Promise<void>;
  updateProjections: (config: InvestmentConfig) => Promise<void>;
  generateSnapshots: (config: InvestmentConfig, actions: InvestmentAction[]) => Promise<void>;
  saveSnapshot: (snapshot: ProgressSnapshot) => Promise<void>;
  loadSnapshots: (dateRange?: { start: Date; end: Date }) => Promise<void>;
  
  // Simulation actions for 'what-if' planner
  setSimulationConfig: (config: InvestmentConfig) => void;
  runSimulation: (config: InvestmentConfig) => void;
  clearSimulation: () => void;
  
  clearError: () => void;
}

const calculationService = new InvestmentCalculationService();
const dataService = new DataService();

export const useProgressStore = create<ProgressState>()((set, get) => ({
  projectedData: [],
  progressSnapshots: [],
  completionEstimate: null,
  variance: null,
  isCalculating: false,
  error: null,
  
  // Simulation state
  simulationConfig: null,
  simulationProjection: [],
  isSimulating: false,

  calculateProgress: async (config, actions) => {
    set({ isCalculating: true, error: null });
    try {
      // Calculate projections
      const projectedData = calculationService.calculateProjection(config);
      
      // Calculate completion estimate
      const completionEstimate = calculationService.estimateCompletion(config);
      
      // Generate progress snapshots
      const progressSnapshots = calculationService.generateProgressSnapshots(config, actions);
      
      // Calculate current variance if we have actions
      let variance: VarianceData | null = null;
      if (actions.length > 0) {
        const totalActualShares = actions.reduce((sum, action) => sum + action.quantity, 0) + config.currentShares;
        const currentProjection = projectedData.find(p => 
          p.date <= new Date()
        ) || projectedData[0];
        
        if (currentProjection) {
          variance = calculationService.calculateVariance(
            currentProjection.cumulativeShares,
            totalActualShares
          );
        }
      }

      set({
        projectedData,
        completionEstimate,
        progressSnapshots,
        variance,
        isCalculating: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to calculate progress',
        isCalculating: false
      });
      throw error;
    }
  },

  updateProjections: async (config) => {
    set({ isCalculating: true, error: null });
    try {
      const projectedData = calculationService.calculateProjection(config);
      const completionEstimate = calculationService.estimateCompletion(config);

      set({
        projectedData,
        completionEstimate,
        isCalculating: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update projections',
        isCalculating: false
      });
      throw error;
    }
  },

  generateSnapshots: async (config, actions) => {
    set({ isCalculating: true, error: null });
    try {
      const snapshots = calculationService.generateProgressSnapshots(config, actions);
      
      // Save snapshots to database
      for (const snapshot of snapshots) {
        await dataService.saveSnapshot(snapshot);
      }

      set({
        progressSnapshots: snapshots,
        isCalculating: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to generate snapshots',
        isCalculating: false
      });
      throw error;
    }
  },

  saveSnapshot: async (snapshot) => {
    try {
      await dataService.saveSnapshot(snapshot);
      
      // Update local state
      set(state => ({
        progressSnapshots: [...state.progressSnapshots.filter(s => 
          s.date.getTime() !== snapshot.date.getTime()
        ), snapshot].sort((a, b) => 
          a.date.getTime() - b.date.getTime()
        )
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to save snapshot'
      });
      throw error;
    }
  },

  loadSnapshots: async (dateRange) => {
    set({ isCalculating: true, error: null });
    try {
      const snapshots = await dataService.loadSnapshots(dateRange);
      set({
        progressSnapshots: snapshots.sort((a, b) => 
          a.date.getTime() - b.date.getTime()
        ),
        isCalculating: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load snapshots',
        isCalculating: false
      });
      throw error;
    }
  },

  // Simulation methods for 'what-if' planner
  setSimulationConfig: (config) => {
    set({ simulationConfig: config });
  },

  runSimulation: (config) => {
    set({ isSimulating: true, simulationConfig: config });
    try {
      const simulationProjection = calculationService.calculateProjection(config);
      set({
        simulationProjection,
        isSimulating: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to run simulation',
        isSimulating: false
      });
    }
  },

  clearSimulation: () => {
    set({
      simulationConfig: null,
      simulationProjection: [],
      isSimulating: false
    });
  },

  clearError: () => {
    set({ error: null });
  }
}));
