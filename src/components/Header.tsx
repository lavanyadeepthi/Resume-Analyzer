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
    <header className="sticky top-0 z-30 bg-surface-nav border-b border-[#482F23] text-[#FAF4ED] shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-md bg-accent-teal border border-[#8D5A3E] flex items-center justify-center text-[#FAF4ED] text-xs font-semibold tracking-tight">
            TF
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-semibold text-[15px] tracking-tight text-[#FAF4ED]">TalentFit</span>
            <span className="hidden sm:inline-block text-xs text-[#E4CFC0] border-l border-[#745140] pl-2.5">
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
                  isActive
                    ? 'text-[#FAF4ED]'
                    : 'text-[#DFC8B6] hover:text-[#FAF4ED]'
                }`}
              >
                <span className={isActive ? 'text-[#F3D8BE]' : 'text-[#DFC8B6]'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#E6C29F] rounded-t-sm" />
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
            className="hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-md bg-[#4A3024] hover:bg-[#3F281E] text-[#FAF4ED] border border-[#745140] transition-colors"
            title="Inspect 1536-dimensional embedding matrix"
          >
            <Database className="w-3.5 h-3.5 text-[#E6C29F]" />
            <span className="font-mono text-[11px]">{apiSettings.pineconeIndexName}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#4A3024] hover:bg-[#3F281E] text-[#FAF4ED] border border-[#745140] text-xs font-medium transition-colors"
            title="API & Model Settings"
          >
            <Settings className="w-3.5 h-3.5 text-[#E6C29F]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex md:hidden border-t border-[#745140] bg-[#4A3024] px-4 py-1.5 gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-accent-teal text-[#FAF4ED]'
                  : 'text-[#DFC8B6] hover:text-[#FAF4ED]'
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
