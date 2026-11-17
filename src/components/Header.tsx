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
      className={`sticky top-0 z-30 border-b backdrop-blur-sm transition-colors ${
        isDark
          ? 'bg-[#15181C]/95 border-[#2A2E37] text-stone-100'
          : 'bg-white/95 border-stone-200 text-stone-900'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-semibold tracking-tight ${
              isDark ? 'bg-[#2C5282] text-white' : 'bg-[#1E3A5F] text-white'
            }`}
          >
            TF
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-[15px] tracking-tight">TalentFit</span>
            <span
              className={`hidden sm:inline-block text-xs border-l pl-2 ${
                isDark ? 'text-stone-400 border-[#2A2E37]' : 'text-stone-500 border-stone-200'
              }`}
            >
              Candidate Screening
            </span>
          </div>
        </div>

        {/* Classic Underline Navigation */}
        <nav className="hidden md:flex items-center h-full gap-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`relative h-full px-3.5 flex items-center gap-2 text-[13px] font-medium transition-colors ${
                  isActive
                    ? isDark
                      ? 'text-white'
                      : 'text-[#1E3A5F]'
                    : isDark
                    ? 'text-stone-400 hover:text-stone-200'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-t-full ${
                      isDark ? 'bg-[#5B8EC9]' : 'bg-[#1E3A5F]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenVectorVisualizer}
            className={`hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-md border transition-colors ${
              isDark
                ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-300 border-[#303641]'
                : 'bg-[#FAFAF8] hover:bg-stone-100 text-stone-700 border-stone-200'
            }`}
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className={`w-3.5 h-3.5 ${isDark ? 'text-[#6B9CD4]' : 'text-[#1E3A5F]'}`} />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-md border transition-colors ${
              isDark
                ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-300 border-[#303641]'
                : 'bg-white hover:bg-stone-50 text-stone-600 border-stone-200'
            }`}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle color theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenSettings}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
              isDark
                ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-200 border-[#303641]'
                : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200'
            }`}
            title="API & Model Settings"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className={`flex md:hidden border-t px-4 py-1.5 gap-1 overflow-x-auto ${
          isDark ? 'border-[#2A2E37] bg-[#13161A]' : 'border-stone-200 bg-[#FAFAF8]'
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
                  ? isDark
                    ? 'bg-[#2C5282] text-white'
                    : 'bg-[#1E3A5F] text-white'
                  : isDark
                  ? 'text-stone-400 hover:text-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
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
