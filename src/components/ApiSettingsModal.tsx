import React, { useState } from 'react';
import { X, Settings, Check, Key, Database, Cpu } from 'lucide-react';
import { ApiSettings, ThemeMode } from '../types';

interface ApiSettingsModalProps {
  settings: ApiSettings;
  theme: ThemeMode;
  onSave: (newSettings: ApiSettings) => void;
  onClose: () => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  settings,
  theme,
  onSave,
  onClose
}) => {
  const isDark = theme === 'dark';
  const [openRouterKey, setOpenRouterKey] = useState(settings.openRouterApiKey);
  const [openRouterModel, setOpenRouterModel] = useState(settings.openRouterModel);
  const [pineconeKey, setPineconeKey] = useState(settings.pineconeApiKey);
  const [useLive, setUseLive] = useState(settings.useLiveApi);

  const modalClass = isDark
    ? 'bg-[#181B20] border-[#2A2E37] text-stone-100'
    : 'bg-white border-stone-200 text-stone-900';
  const insetClass = isDark
    ? 'bg-[#13161A] border-[#252932]'
    : 'bg-[#FAFAF8] border-stone-200/80';
  const inputClass = isDark
    ? 'bg-[#111315] text-stone-100 border-[#303641] focus:border-[#5B8EC9] placeholder:text-stone-500'
    : 'bg-white text-stone-900 border-stone-300 focus:border-[#1E3A5F] placeholder:text-stone-400';
  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#2A2E37]' : 'border-stone-200';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...settings,
      openRouterApiKey: openRouterKey.trim(),
      openRouterModel: openRouterModel.trim(),
      pineconeApiKey: pineconeKey.trim(),
      useLiveApi: useLive
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className={`${modalClass} border rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div className={`border-b ${borderClass} px-5 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Settings className={`w-4 h-4 ${isDark ? 'text-[#7EB0E6]' : 'text-[#1E3A5F]'}`} />
            <span>Model &amp; Integration Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-md border transition-colors ${
              isDark
                ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-400 hover:text-stone-200 border-[#303641]'
                : 'bg-white hover:bg-stone-50 text-stone-500 hover:text-stone-900 border-stone-300'
            }`}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className={`${insetClass} p-3.5 rounded-lg border flex items-center justify-between gap-3`}>
            <div>
              <span className="text-xs font-semibold block">Enable Live OpenRouter Requests</span>
              <span className={`text-xs block mt-0.5 ${mutedClass}`}>
                Run AI resume parsing and candidate assessments live
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUseLive(!useLive)}
              className={`w-10 h-5 rounded-full transition-colors p-0.5 relative shrink-0 ${
                useLive
                  ? isDark
                    ? 'bg-[#2C5282]'
                    : 'bg-[#1E3A5F]'
                  : isDark
                  ? 'bg-[#303641]'
                  : 'bg-stone-300'
              }`}
              aria-pressed={useLive}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                  useLive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Cpu className="w-3.5 h-3.5" />
              <span>OpenRouter Model</span>
            </label>
            <select
              value={openRouterModel}
              onChange={(e) => setOpenRouterModel(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
            >
              <option value="openai/gpt-4o-mini">openai/gpt-4o-mini (Fast &amp; Reliable)</option>
              <option value="anthropic/claude-sonnet-5.5">anthropic/claude-sonnet-5.5</option>
              <option value="google/gemini-4-hydrogen">google/gemini-4-hydrogen</option>
              <option value="meta-llama/llama-3.3-70b-instruct">meta-llama/llama-3.3-70b-instruct</option>
            </select>
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Key className="w-3.5 h-3.5" />
              <span>OpenRouter API Key</span>
            </label>
            <input
              type="password"
              placeholder="sk-or-v1-..."
              value={openRouterKey}
              onChange={(e) => setOpenRouterKey(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-md border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Database className="w-3.5 h-3.5" />
              <span>External Vector Store Key (Optional)</span>
            </label>
            <input
              type="password"
              placeholder="pcsk_..."
              value={pineconeKey}
              onChange={(e) => setPineconeKey(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-md border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors ${
                isDark
                  ? 'bg-[#1E2229] text-stone-300 border-[#303641] hover:bg-[#262B33]'
                  : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-md text-xs font-medium text-white transition-colors flex items-center gap-1.5 ${
                isDark ? 'bg-[#2C5282] hover:bg-[#23436B]' : 'bg-[#1E3A5F] hover:bg-[#162D4A]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
