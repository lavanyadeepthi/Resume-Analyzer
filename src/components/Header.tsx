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
    { id: 'dashboard', label: 'Pipeline', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'jobs', label: 'Open Roles', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'vectors', label: 'Similarity Matrix', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> }
  ];

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-[#09090B]/85 border-zinc-800/80 text-zinc-100'
          : 'bg-white/85 border-zinc-200/80 text-zinc-950'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold tracking-tight ${
              isDark ? 'bg-zinc-100 text-zinc-950' : 'bg-zinc-900 text-white'
            }`}
          >
            TF
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-semibold text-[15px] tracking-tight">TalentFit</span>
            <span
              className={`hidden sm:inline-block text-xs border-l pl-2.5 ${
                isDark ? 'text-zinc-500 border-zinc-800' : 'text-zinc-400 border-zinc-200'
              }`}
            >
              Candidate Intelligence
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          className={`hidden md:flex items-center gap-1 p-1 rounded-lg border ${
            isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-zinc-100/80 border-zinc-200/80'
          }`}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`px-3 py-1.5 rounded-md flex items-center gap-2 text-[13px] font-medium transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'bg-white text-zinc-950 shadow-sm'
                    : isDark
                    ? 'text-zinc-400 hover:text-zinc-200'
                    : 'text-zinc-600 hover:text-zinc-950'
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
                ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
                : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
            }`}
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isDark
                ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
                : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'
            }`}
            title={isDark ? 'Switch to Light Theme' : 'Switch to Classic Dark Theme'}
            aria-label="Toggle color theme"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden lg:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-zinc-600" />
                <span className="hidden lg:inline">Dark</span>
              </>
            )}
          </button>

          <button
            onClick={onOpenSettings}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isDark
                ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
                : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-200'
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
          isDark ? 'border-zinc-800 bg-[#09090B]' : 'border-zinc-200 bg-zinc-50'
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
                    ? 'bg-zinc-800 text-white'
                    : 'bg-zinc-900 text-white'
                  : isDark
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-zinc-600 hover:text-zinc-950'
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
