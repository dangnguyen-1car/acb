import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { NotificationSettings } from '../types/investment';
import { DataService } from '../services/DataService';

interface NotificationState {
  settings: NotificationSettings | null;
  notifications: InAppNotification[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadSettings: () => Promise<void>;
  updateSettings: (settings: NotificationSettings) => Promise<void>;
  addNotification: (notification: Omit<InAppNotification, 'id' | 'timestamp' | 'dismissed'>) => void;
  dismissNotification: (notificationId: string) => void;
  clearAllNotifications: () => void;
  scheduleReminder: (type: ReminderType, date: Date) => void;
  checkPendingReminders: () => PendingReminder[];
  showBrowserNotification: (notification: InAppNotification) => Promise<void>;
  clearError: () => void;
}

export interface InAppNotification {
  id: string;
  type: 'reminder' | 'alert' | 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  dismissed: boolean;
  actionUrl?: string;
  actionText?: string;
}

export interface PendingReminder {
  id: string;
  type: ReminderType;
  scheduledDate: Date;
  title: string;
  message: string;
}

export type ReminderType = 
  | 'monthly-purchase'
  | 'dividend-period'
  | 'missed-purchase-alert'
  | 'goal-milestone'
  | 'portfolio-review';

const dataService = new DataService();

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      settings: null,
      notifications: [],
      isLoading: false,
      error: null,

      loadSettings: async () => {
        set({ isLoading: true, error: null });
        try {
          const settings = await dataService.loadNotificationSettings();
          set({ 
            settings: settings || {
              monthlyReminders: true,
              dividendReminders: true,
              alertsEnabled: true,
              missedPurchaseThreshold: 2
            },
            isLoading: false 
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to load notification settings',
            isLoading: false
          });
          throw error;
        }
      },

      updateSettings: async (settings) => {
        set({ isLoading: true, error: null });
        try {
          await dataService.saveNotificationSettings(settings);
          set({ settings, isLoading: false });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to update notification settings',
            isLoading: false
          });
          throw error;
        }
      },

      addNotification: (notificationData) => {
        const notification: InAppNotification = {
          ...notificationData,
          id: crypto.randomUUID(),
          timestamp: new Date(),
          dismissed: false
        };

        set(state => ({
          notifications: [notification, ...state.notifications]
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .slice(0, 50) // Keep only latest 50 notifications
        }));

        // Show browser notification if supported and enabled
        get().showBrowserNotification(notification);
      },

      dismissNotification: (notificationId) => {
        set(state => ({
          notifications: state.notifications.map(notif => 
            notif.id === notificationId ? { ...notif, dismissed: true } : notif
          )
        }));
      },

      clearAllNotifications: () => {
        set({ notifications: [] });
      },

      scheduleReminder: (type, date) => {
        const { settings } = get();
        if (!settings) return;

        // Check if this type of reminder is enabled
        const isEnabled = 
          (type === 'monthly-purchase' && settings.monthlyReminders) ||
          (type === 'dividend-period' && settings.dividendReminders) ||
          (type === 'missed-purchase-alert' && settings.alertsEnabled);

        if (!isEnabled) return;

        // Create reminder notification
        const reminderMessages = {
          'monthly-purchase': {
            title: 'Monthly Purchase Reminder',
            message: `Time to make your monthly ACB stock purchase of ${settings.monthlyReminders ? '800' : 'your planned'} shares.`
          },
          'dividend-period': {
            title: 'Dividend Period Approaching',
            message: 'ACB dividend distribution is approaching on June 25th. Your bonus shares will be calculated soon!'
          },
          'missed-purchase-alert': {
            title: 'Missed Purchase Alert',
            message: `You've missed ${settings.missedPurchaseThreshold} consecutive monthly purchases. Consider catching up to stay on track.`
          },
          'goal-milestone': {
            title: 'Goal Milestone Reached',
            message: 'Congratulations! You\'ve reached a significant milestone in your investment journey.'
          },
          'portfolio-review': {
            title: 'Portfolio Review',
            message: 'Time for your regular portfolio review to assess your progress.'
          }
        };

        const reminderContent = reminderMessages[type];
        
        // Add notification immediately if the date is now or past
        if (date <= new Date()) {
          get().addNotification({
            type: 'reminder',
            title: reminderContent.title,
            message: reminderContent.message
          });
        } else {
          // In a real app, you'd schedule this with a service worker or server
          // For now, we'll store it and check on app load
          const reminder: PendingReminder = {
            id: crypto.randomUUID(),
            type,
            scheduledDate: date,
            title: reminderContent.title,
            message: reminderContent.message
          };

          // Store pending reminders in localStorage
          const pendingReminders = JSON.parse(
            localStorage.getItem('acb-pending-reminders') || '[]'
          );
          pendingReminders.push(reminder);
          localStorage.setItem('acb-pending-reminders', JSON.stringify(pendingReminders));
        }
      },

      checkPendingReminders: () => {
        const pendingReminders = JSON.parse(
          localStorage.getItem('acb-pending-reminders') || '[]'
        ) as PendingReminder[];

        const now = new Date();
        const dueReminders = pendingReminders.filter(reminder => 
          new Date(reminder.scheduledDate) <= now
        );

        // Add due reminders as notifications
        dueReminders.forEach(reminder => {
          get().addNotification({
            type: 'reminder',
            title: reminder.title,
            message: reminder.message
          });
        });

        // Remove processed reminders
        const remainingReminders = pendingReminders.filter(reminder => 
          new Date(reminder.scheduledDate) > now
        );
        localStorage.setItem('acb-pending-reminders', JSON.stringify(remainingReminders));

        return remainingReminders;
      },

      // Helper method to show browser notifications
      showBrowserNotification: async (notification: InAppNotification) => {
        const { settings } = get();
        if (!settings?.alertsEnabled) return;

        if ('Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification(notification.title, {
              body: notification.message,
              icon: '/favicon.ico',
              tag: notification.id
            });
          } else if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
              new Notification(notification.title, {
                body: notification.message,
                icon: '/favicon.ico',
                tag: notification.id
              });
            }
          }
        }
      },

      clearError: () => {
        set({ error: null });
      }
    }),
    {
      name: 'notification-store',
      partialize: (state) => ({
        settings: state.settings,
        notifications: state.notifications.filter(n => !n.dismissed)
      })
    }
  )
);
