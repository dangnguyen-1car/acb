import React, { useState, useEffect } from 'react';
import { useInvestmentConfigStore } from './stores';
import { SetupForm } from './components/SetupForm';
import { Dashboard } from './components/Dashboard';
import { ActionLog } from './components/ActionLog';
import { PlanSimulation } from './components/PlanSimulation';
import { ProgressComparison } from './components/ProgressComparison';
import './App.css';

type ViewType = 'setup' | 'dashboard' | 'plan' | 'actions' | 'comparison' | 'settings';

function App() {
  const { config, loadConfig, isLoading } = useInvestmentConfigStore();
  const [currentView, setCurrentView] = useState<ViewType>('setup');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        await loadConfig();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      } finally {
        setIsInitialized(true);
      }
    };

    initializeApp();
  }, [loadConfig]);

  useEffect(() => {
    if (isInitialized) {
      if (config) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('setup');
      }
    }
  }, [config, isInitialized]);

  const handleSetupComplete = () => {
    setCurrentView('dashboard');
  };

  const navigationItems = [
    { key: 'dashboard', label: 'Dashboard', icon: '📊', description: 'Overview & Progress', color: 'from-blue-500 to-cyan-500' },
    { key: 'plan', label: 'Plan Simulation', icon: '📈', description: 'Investment Timeline', color: 'from-emerald-500 to-green-500' },
    { key: 'actions', label: 'Action Log', icon: '📝', description: 'Log Transactions', color: 'from-purple-500 to-pink-500' },
    { key: 'comparison', label: 'Progress Comparison', icon: '🔍', description: 'Planned vs Actual', color: 'from-orange-500 to-red-500' },
    { key: 'settings', label: 'Settings', icon: '⚙️', description: 'Configuration', color: 'from-gray-500 to-slate-600' }
  ];

  const renderCurrentView = () => {
    switch (currentView) {
      case 'setup':
      case 'settings':
        return (
          <SetupForm 
            onComplete={handleSetupComplete} 
            isEdit={currentView === 'settings'}
          />
        );
      case 'dashboard':
        return <Dashboard />;
      case 'plan':
        return <PlanSimulation />;
      case 'actions':
        return <ActionLog />;
      case 'comparison':
        return <ProgressComparison />;
      default:
        return <Dashboard />;
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-purple-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-yellow-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-pink-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>
        
        <div className="relative z-10 text-center">
          <div className="relative mb-8">
            {/* Modern Loading Animation */}
            <div className="w-24 h-24 relative mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-transparent bg-gradient-to-r from-blue-500 to-purple-600 animate-spin"></div>
              <div className="absolute inset-2 rounded-full bg-slate-900"></div>
              <div className="absolute inset-6 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 animate-pulse"></div>
            </div>
          </div>
          
          <h2 className="text-4xl font-bold text-white mb-4 tracking-tight">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
              ACB Investment Tracker
            </span>
          </h2>
          <p className="text-xl text-gray-300 animate-pulse">Preparing your modern investment dashboard...</p>
          
          {/* Loading Progress Bar */}
          <div className="mt-8 w-64 mx-auto">
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show setup form if no config exists
  if (!config && currentView !== 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <SetupForm onComplete={handleSetupComplete} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex flex-col">
      {/* Ultra Modern Navigation */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/70 shadow-xl border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            {/* Brand Section */}
            <div className="flex items-center">
              <div className="flex items-center space-x-4">
                {/* Modern Logo */}
                <div className="relative">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300">
                    <span className="text-white text-xl font-black">A</span>
                  </div>
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full animate-pulse"></div>
                </div>
                
                {/* Brand Text */}
                <div>
                  <h1 className="text-2xl font-black bg-gradient-to-r from-slate-800 via-blue-800 to-purple-800 bg-clip-text text-transparent">
                    ACB Tracker
                  </h1>
                  <p className="text-xs text-slate-500 font-medium tracking-wide">INVESTMENT ANALYTICS</p>
                </div>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-3">
              {navigationItems.map(({ key, label, icon, color }) => (
                <button
                  key={key}
                  onClick={() => setCurrentView(key as ViewType)}
                  className={`group relative px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 ${
                    currentView === key
                      ? `bg-gradient-to-r ${color} text-white shadow-2xl shadow-blue-500/25`
                      : 'text-slate-700 hover:bg-white/60 hover:shadow-lg backdrop-blur-sm'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg filter drop-shadow-sm">{icon}</span>
                    <span className="font-bold tracking-tight">{label}</span>
                  </div>
                  
                  {/* Active Indicator */}
                  {currentView === key && (
                    <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-lg animate-bounce"></div>
                  )}
                  
                  {/* Hover Effect */}
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                </button>
              ))}
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="relative p-3 text-slate-700 hover:text-slate-900 hover:bg-white/60 rounded-2xl transition-all duration-300 backdrop-blur-sm"
              >
                <div className="w-6 h-6 flex flex-col justify-center items-center">
                  <span className={`bg-current block transition-all duration-300 h-0.5 w-6 rounded-full ${isMobileMenuOpen ? 'rotate-45 translate-y-1' : '-translate-y-0.5'}`}></span>
                  <span className={`bg-current block transition-all duration-300 h-0.5 w-6 rounded-full ${isMobileMenuOpen ? 'opacity-0' : 'opacity-100'}`}></span>
                  <span className={`bg-current block transition-all duration-300 h-0.5 w-6 rounded-full ${isMobileMenuOpen ? '-rotate-45 -translate-y-1' : 'translate-y-0.5'}`}></span>
                </div>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Menu */}
          {isMobileMenuOpen && (
            <div className="md:hidden pb-4">
              <div className="bg-white/80 backdrop-blur-md rounded-3xl p-4 mx-4 shadow-2xl border border-white/20 animate-in slide-in-from-top duration-300">
                <div className="grid grid-cols-1 gap-3">
                  {navigationItems.map(({ key, label, icon, description, color }) => (
                    <button
                      key={key}
                      onClick={() => {
                        setCurrentView(key as ViewType);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`group relative p-4 text-left rounded-2xl transition-all duration-300 transform hover:scale-102 ${
                        currentView === key
                          ? `bg-gradient-to-r ${color} text-white shadow-xl`
                          : 'text-slate-700 hover:bg-gradient-to-r hover:from-white/50 hover:to-transparent hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-xl ${currentView === key ? 'bg-white/20' : 'bg-slate-100'}`}>
                          <span className="text-xl">{icon}</span>
                        </div>
                        <div>
                          <div className="font-bold text-lg">{label}</div>
                          <div className={`text-sm ${currentView === key ? 'text-white/80' : 'text-slate-500'}`}>
                            {description}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Main Content Area with Modern Styling */}
      <main className="flex-1 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white/50 pointer-events-none"></div>
        <div className="relative z-10">
          {renderCurrentView()}
        </div>
      </main>

      {/* Modern Footer */}
      <footer className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex flex-col sm:flex-row sm:justify-between items-center space-y-4 sm:space-y-0">
              <div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  ACB Investment Tracker
                </h3>
                <p className="text-slate-300">Professional Portfolio Management System</p>
              </div>
              
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-lg"></div>
                  <span className="text-slate-300 text-sm">All data stored locally & secure</span>
                </div>
                
                {config && (
                  <div className="text-right">
                    <div className="text-blue-400 font-bold text-lg">
                      Target: {config.targetShares.toLocaleString()}
                    </div>
                    <div className="text-slate-400 text-sm">shares goal</div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-700">
              <p className="text-slate-400 text-sm">
                © 2024 ACB Investment Tracker - Built with modern React & TypeScript
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Modern Floating Action Button */}
      {config && currentView !== 'actions' && (
        <div className="fixed bottom-8 right-8 z-40">
          <button
            onClick={() => setCurrentView('actions')}
            className="group relative w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl shadow-2xl hover:shadow-3xl transform hover:scale-110 transition-all duration-300 animate-bounce-subtle"
            title="Quick Add Action"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <span className="relative z-10 text-2xl font-bold">+</span>
            
            {/* Ripple Effect */}
            <div className="absolute inset-0 rounded-2xl bg-white opacity-0 group-active:opacity-20 transition-opacity duration-150"></div>
          </button>
        </div>
      )}

      {/* Modern Page Indicator for Mobile */}
      {config && (
        <div className="fixed top-24 left-4 right-4 md:hidden z-30 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl px-6 py-3 shadow-xl border border-white/20 animate-in slide-in-from-top duration-500">
            <div className="flex items-center justify-center space-x-3">
              <div className={`p-2 rounded-xl bg-gradient-to-r ${navigationItems.find(item => item.key === currentView)?.color}`}>
                <span className="text-white text-lg">
                  {navigationItems.find(item => item.key === currentView)?.icon}
                </span>
              </div>
              <div>
                <div className="font-bold text-slate-800">
                  {navigationItems.find(item => item.key === currentView)?.label}
                </div>
                <div className="text-sm text-slate-500">
                  {navigationItems.find(item => item.key === currentView)?.description}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
