import React from 'react';
import { Layers, Settings, Database, Sparkles, Sun, Moon, LayoutDashboard, Briefcase } from 'lucide-react';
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

  return (
    <header className={`border-b px-6 py-3.5 sticky top-0 z-30 backdrop-blur-md transition-colors ${
      isDark ? 'bg-[#09090b]/95 border-[#27272a] text-[#fafafa]' : 'bg-white/95 border-slate-200 text-slate-900'
    }`}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-none bg-blue-600 flex items-center justify-center text-white font-bold shadow-none">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight uppercase">
                TalentFit AI
              </span>
              <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-none ${
                isDark ? 'bg-blue-950/60 text-blue-400 border border-blue-800/80' : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}>
                SHARP v3.0
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs - Sharp Edges */}
        <div className={`flex items-center gap-1 p-1 rounded-none border ${
          isDark ? 'bg-[#121215] border-[#27272a]' : 'bg-slate-100 border-slate-200'
        }`}>
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold rounded-none transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white'
                : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => onSelectTab('jobs')}
            className={`flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold rounded-none transition-colors ${
              activeTab === 'jobs'
                ? 'bg-blue-600 text-white'
                : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Job Profiles</span>
          </button>

          <button
            onClick={() => onSelectTab('vectors')}
            className={`flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold rounded-none transition-colors ${
              activeTab === 'vectors'
                ? 'bg-blue-600 text-white'
                : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Vector Matrix</span>
          </button>
        </div>

        {/* Action Controls & Theme Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenVectorVisualizer}
            className={`flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-none border transition-colors ${
              isDark ? 'bg-[#18181b] hover:bg-[#27272a] text-zinc-300 border-[#27272a]' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-blue-500" />
            <span>Index: <strong>{apiSettings.pineconeIndexName}</strong></span>
          </button>

          <button
            onClick={onToggleTheme}
            className={`p-1.5 rounded-none border transition-colors ${
              isDark ? 'bg-[#18181b] hover:bg-[#27272a] text-amber-400 border-[#27272a]' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenSettings}
            className={`p-1.5 rounded-none border transition-colors ${
              isDark ? 'bg-[#18181b] hover:bg-[#27272a] text-zinc-400 hover:text-zinc-200 border-[#27272a]' : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-300'
            }`}
            title="Configure OpenRouter & Pinecone Keys"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
