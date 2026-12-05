import React from 'react';
import { Settings, Database, LayoutGrid, Briefcase, SlidersHorizontal } from 'lucide-react';
import { ApiSettings, ThemeMode, ActiveTab } from '../types';

interface HeaderProps {
  apiSettings: ApiSettings;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onOpenVectorVisualizer: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  apiSettings,
  activeTab,
  onSelectTab,
  onOpenSettings,
  onOpenVectorVisualizer
}) => {
  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Pipeline', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'jobs', label: 'Open Roles', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'vectors', label: 'Similarity Matrix', icon: <SlidersHorizontal className="w-4 h-4" /> }
  ];

  return (
    <header className="sticky top-0 z-30 bg-surface-nav border-b border-line text-ink-primary transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-md bg-accent-teal border border-[#538EC4]/40 flex items-center justify-center text-white text-xs font-semibold tracking-tight">
            TF
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-semibold text-[15px] tracking-tight text-ink-primary">TalentFit</span>
            <span className="hidden sm:inline-block text-xs text-ink-secondary border-l border-line pl-2.5">
              Candidate Intelligence
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center h-full gap-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative h-full px-3.5 flex items-center gap-2 text-[13px] font-medium transition-colors ${
                  isActive ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span className={isActive ? 'text-accent-amber' : 'text-ink-secondary'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-accent-amber rounded-t-sm" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenVectorVisualizer}
            className="hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-md bg-transparent hover:bg-surface-secondary text-ink-secondary hover:text-ink-primary border border-line transition-colors"
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className="w-3.5 h-3.5 text-accent-amber" />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-transparent hover:bg-surface-secondary text-ink-primary border border-line text-xs font-medium transition-colors"
            title="API & Model Settings"
          >
            <Settings className="w-3.5 h-3.5 text-ink-secondary" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="grid grid-cols-3 md:hidden border-t border-line bg-surface-main px-2 py-1.5 gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-accent-teal text-white'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
