import React from 'react';
import { Settings, Database, Sun, Moon, LayoutGrid, Briefcase, SlidersHorizontal } from 'lucide-react';
import { ApiSettings, ThemeMode, ActiveTab } from '../types';

interface HeaderProps {
  apiSettings: ApiSettings;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onOpenVectorVisualizer: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  apiSettings,
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  onOpenSettings,
  onOpenVectorVisualizer
}) => {
  const isDark = theme === 'dark';

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Pipeline', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'jobs', label: 'Open Roles', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'vectors', label: 'Similarity Matrix', icon: <SlidersHorizontal className="w-4 h-4" /> }
  ];

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-[#11161D]/95 border-[#262C36] text-slate-100'
          : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold tracking-tight shadow-sm">
            TF
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-[15px] tracking-tight">TalentFit</span>
            <span
              className={`hidden sm:inline-block text-xs font-medium border-l pl-2 ${
                isDark ? 'text-blue-400 border-[#262C36]' : 'text-blue-700 border-slate-200'
              }`}
            >
              Candidate Intelligence
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          className={`hidden md:flex items-center gap-1 p-1 rounded-lg border ${
            isDark ? 'bg-[#161B22] border-[#262C36]' : 'bg-slate-100/80 border-slate-200/80'
          }`}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-md flex items-center gap-2 text-[13px] font-medium transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-blue-700 shadow-sm'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenVectorVisualizer}
            className={`hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-indigo-950/40 hover:bg-indigo-950/70 text-indigo-300 border-indigo-800/60'
                : 'bg-indigo-50/80 hover:bg-indigo-100/80 text-indigo-700 border-indigo-200/80'
            }`}
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className="w-3.5 h-3.5" />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-lg border transition-colors ${
              isDark
                ? 'bg-[#161B22] hover:bg-[#1E242E] text-amber-400 border-[#262C36]'
                : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
            }`}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle color theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenSettings}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isDark
                ? 'bg-[#161B22] hover:bg-[#1E242E] text-slate-200 border-[#262C36]'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
            title="API & Model Settings"
          >
            <Settings className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className={`flex md:hidden border-t px-4 py-1.5 gap-1 overflow-x-auto ${
          isDark ? 'border-[#262C36] bg-[#11161D]' : 'border-slate-200 bg-slate-50'
        }`}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
