import Dexie, { Table } from 'dexie';
import { InvestmentConfig, InvestmentAction, ProgressSnapshot, NotificationSettings } from '../types/investment';

/**
 * Data Service using IndexedDB via Dexie.js
 * Provides local-first data persistence for the ACB Investment Tracker
 */

export interface ExportOptions {
  format: 'csv' | 'pdf';
  includeProjections?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

class ACBTrackerDatabase extends Dexie {
  configs!: Table<InvestmentConfig>;
  actions!: Table<InvestmentAction>;
  snapshots!: Table<ProgressSnapshot>;
  notifications!: Table<NotificationSettings>;

  constructor() {
    super('ACBTrackerDatabase');
    
    this.version(1).stores({
      configs: '++id, targetShares, createdAt, updatedAt',
      actions: '++id, type, date, quantity, createdAt',
      snapshots: '++date, plannedShares, actualShares, completionPercentage',
      notifications: '++id, monthlyReminders, dividendReminders, alertsEnabled'
    });
  }
}

export class DataService {
  private db: ACBTrackerDatabase;

  constructor() {
    this.db = new ACBTrackerDatabase();
  }

  /**
   * Save investment configuration
   */
  async saveConfig(config: InvestmentConfig): Promise<void> {
    try {
      const existingConfig = await this.loadConfig();
      
      if (existingConfig) {
        // Update existing config
        await this.db.configs.update(existingConfig.id, {
          ...config,
          updatedAt: new Date()
        });
      } else {
        // Create new config
        await this.db.configs.add({
          ...config,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    } catch (error) {
      throw new Error(`Failed to save configuration: ${error}`);
    }
  }

  /**
   * Load investment configuration
   */
  async loadConfig(): Promise<InvestmentConfig | null> {
    try {
      const config = await this.db.configs.orderBy('updatedAt').last();
      return config || null;
    } catch (error) {
      throw new Error(`Failed to load configuration: ${error}`);
    }
  }

  /**
   * Save investment action
   */
  async saveAction(action: InvestmentAction): Promise<void> {
    try {
      await this.db.actions.add({
        ...action,
        createdAt: new Date()
      });
    } catch (error) {
      throw new Error(`Failed to save action: ${error}`);
    }
  }

  /**
   * Load investment actions with optional date range filter
   */
  async loadActions(dateRange?: { start: Date; end: Date }): Promise<InvestmentAction[]> {
    try {
      let query = this.db.actions.orderBy('date');

      if (dateRange) {
        query = query.filter(action => 
          action.date >= dateRange.start && action.date <= dateRange.end
        );
      }

      return await query.toArray();
    } catch (error) {
      throw new Error(`Failed to load actions: ${error}`);
    }
  }

  /**
   * Delete an investment action
   */
  async deleteAction(actionId: string): Promise<void> {
    try {
      await this.db.actions.delete(actionId);
    } catch (error) {
      throw new Error(`Failed to delete action: ${error}`);
    }
  }

  /**
   * Save progress snapshot
   */
  async saveSnapshot(snapshot: ProgressSnapshot): Promise<void> {
    try {
      await this.db.snapshots.put(snapshot);
    } catch (error) {
      throw new Error(`Failed to save snapshot: ${error}`);
    }
  }

  /**
   * Load progress snapshots
   */
  async loadSnapshots(dateRange?: { start: Date; end: Date }): Promise<ProgressSnapshot[]> {
    try {
      let query = this.db.snapshots.orderBy('date');

      if (dateRange) {
        query = query.filter(snapshot => 
          snapshot.date >= dateRange.start && snapshot.date <= dateRange.end
        );
      }

      return await query.toArray();
    } catch (error) {
      throw new Error(`Failed to load snapshots: ${error}`);
    }
  }

  /**
   * Save notification settings
   */
  async saveNotificationSettings(settings: NotificationSettings): Promise<void> {
    try {
      await this.db.notifications.clear(); // Only keep one settings record
      await this.db.notifications.add(settings);
    } catch (error) {
      throw new Error(`Failed to save notification settings: ${error}`);
    }
  }

  /**
   * Load notification settings
   */
  async loadNotificationSettings(): Promise<NotificationSettings | null> {
    try {
      const settings = await this.db.notifications.toCollection().first();
      return settings || null;
    } catch (error) {
      throw new Error(`Failed to load notification settings: ${error}`);
    }
  }

  /**
   * Export data in CSV format
   */
  async exportDataCSV(options: ExportOptions = { format: 'csv' }): Promise<Blob> {
    try {
      const config = await this.loadConfig();
      const actions = await this.loadActions(options.dateRange);
      const snapshots = await this.loadSnapshots(options.dateRange);

      let csvContent = '';

      // Investment Configuration
      csvContent += 'Investment Configuration\n';
      csvContent += 'Field,Value\n';
      if (config) {
        csvContent += `Current Shares,${config.currentShares}\n`;
        csvContent += `Monthly Purchase,${config.monthlyPurchase}\n`;
        csvContent += `Dividend Rate,${(config.dividendRate * 100).toFixed(1)}%\n`;
        csvContent += `Target Shares,${config.targetShares}\n`;
        csvContent += `Start Date,${config.startDate.toISOString().split('T')[0]}\n`;
      }
      csvContent += '\n';

      // Investment Actions
      csvContent += 'Investment Actions\n';
      csvContent += 'Date,Type,Quantity,Notes\n';
      actions.forEach(action => {
        csvContent += `${action.date.toISOString().split('T')[0]},${action.type},${action.quantity},"${action.notes || ''}"\n`;
      });
      csvContent += '\n';

      // Progress Snapshots
      csvContent += 'Progress Snapshots\n';
      csvContent += 'Date,Planned Shares,Actual Shares,Variance,Completion %\n';
      snapshots.forEach(snapshot => {
        csvContent += `${snapshot.date.toISOString().split('T')[0]},${snapshot.plannedShares},${snapshot.actualShares},${snapshot.variance},${snapshot.completionPercentage}%\n`;
      });

      return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    } catch (error) {
      throw new Error(`Failed to export CSV data: ${error}`);
    }
  }

  /**
   * Export data in PDF format (placeholder - would need PDF library)
   */
  async exportDataPDF(options: ExportOptions = { format: 'pdf' }): Promise<Blob> {
    try {
      // This is a placeholder implementation
      // In a real application, you would use a PDF library like jsPDF
      const csvBlob = await this.exportDataCSV(options);
      const csvText = await csvBlob.text();
      
      // For now, return CSV data as text blob
      // TODO: Implement actual PDF generation with jsPDF or similar library
      return new Blob([`PDF Export (Placeholder)\n\n${csvText}`], { 
        type: 'application/pdf' 
      });
    } catch (error) {
      throw new Error(`Failed to export PDF data: ${error}`);
    }
  }

  /**
   * Clear all data (for reset functionality)
   */
  async clearAllData(): Promise<void> {
    try {
      await this.db.transaction('rw', this.db.configs, this.db.actions, this.db.snapshots, this.db.notifications, async () => {
        await this.db.configs.clear();
        await this.db.actions.clear();
        await this.db.snapshots.clear();
        await this.db.notifications.clear();
      });
    } catch (error) {
      throw new Error(`Failed to clear all data: ${error}`);
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats(): Promise<{
    configsCount: number;
    actionsCount: number;
    snapshotsCount: number;
    totalSize: string;
  }> {
    try {
      const configsCount = await this.db.configs.count();
      const actionsCount = await this.db.actions.count();
      const snapshotsCount = await this.db.snapshots.count();

      // Estimate database size (rough calculation)
      const estimatedSize = (configsCount * 1000) + (actionsCount * 500) + (snapshotsCount * 300);
      const totalSize = estimatedSize > 1024 * 1024 
        ? `${(estimatedSize / (1024 * 1024)).toFixed(2)} MB`
        : `${(estimatedSize / 1024).toFixed(2)} KB`;

      return {
        configsCount,
        actionsCount,
        snapshotsCount,
        totalSize
      };
    } catch (error) {
      throw new Error(`Failed to get database statistics: ${error}`);
    }
  }

  /**
   * Check if database is available and working
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.db.open();
      return this.db.isOpen();
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }
}
