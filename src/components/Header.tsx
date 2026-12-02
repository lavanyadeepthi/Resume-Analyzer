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
      className={`sticky top-0 z-30 border-b transition-colors shadow-sm ${
        isDark
          ? 'bg-[#171B1E] border-[#293036] text-stone-100'
          : 'bg-[#0F4C5C] border-[#0B3A47] text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#E05A36] flex items-center justify-center text-white text-xs font-bold tracking-tight shadow-sm">
            TF
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-bold text-base tracking-tight text-white">TalentFit</span>
            <span
              className={`hidden sm:inline-block text-xs font-medium border-l pl-2.5 ${
                isDark ? 'text-teal-300 border-[#293036]' : 'text-teal-100/90 border-white/20'
              }`}
            >
              Recruiting Studio
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          className={`hidden md:flex items-center gap-1 p-1 rounded-xl ${
            isDark ? 'bg-[#111417] border border-[#293036]' : 'bg-black/20'
          }`}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-[13px] font-medium transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-[#0F766E] text-white shadow-sm'
                      : 'bg-white text-[#0F4C5C] shadow-sm font-semibold'
                    : isDark
                    ? 'text-stone-400 hover:text-stone-100'
                    : 'text-teal-50/85 hover:text-white hover:bg-white/10'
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
                ? 'bg-[#1F2529] hover:bg-[#272F34] text-teal-300 border-[#2F3940]'
                : 'bg-white/15 hover:bg-white/25 text-white border-white/20'
            }`}
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`p-2 rounded-lg border transition-colors ${
              isDark
                ? 'bg-[#1F2529] hover:bg-[#272F34] text-amber-300 border-[#2F3940]'
                : 'bg-white/15 hover:bg-white/25 text-amber-200 border-white/20'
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
                ? 'bg-[#1F2529] hover:bg-[#272F34] text-stone-200 border-[#2F3940]'
                : 'bg-[#E05A36] hover:bg-[#C94D2C] text-white border-[#C94D2C] shadow-xs'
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
          isDark ? 'border-[#293036] bg-[#13171A]' : 'border-white/15 bg-[#0C3F4D]'
        }`}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? isDark
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-white text-[#0F4C5C] font-semibold'
                  : 'text-teal-50/80 hover:text-white'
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
