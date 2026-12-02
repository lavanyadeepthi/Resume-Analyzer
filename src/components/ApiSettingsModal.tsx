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
    ? 'bg-[#171B1E] border-[#293036] text-stone-100'
    : 'bg-white border-[#E6DFD3] text-stone-900';
  const insetClass = isDark
    ? 'bg-[#142022] border-[#223B3E]'
    : 'bg-[#ECF8F8] border-[#BCE6E5]';
  const inputClass = isDark
    ? 'bg-[#111417] text-stone-100 border-[#303840] focus:border-teal-500 placeholder:text-stone-500'
    : 'bg-white text-stone-900 border-[#D8CFC2] focus:border-[#0F766E] placeholder:text-stone-400';
  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#293036]' : 'border-[#EAE3D7]';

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
    <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className={`${modalClass} border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div
          className={`border-b ${borderClass} px-5 py-4 flex items-center justify-between ${
            isDark
              ? 'bg-[#1C2124]'
              : 'bg-gradient-to-r from-[#FFF6EE] via-[#FAF7F2] to-white'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            <Settings className={`w-4 h-4 ${isDark ? 'text-orange-300' : 'text-[#E05A36]'}`} />
            <span>Model &amp; Integration Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-xl border transition-colors ${
              isDark
                ? 'bg-[#22282D] hover:bg-[#2A3238] text-stone-400 hover:text-stone-200 border-[#323B42]'
                : 'bg-white hover:bg-[#FAF7F2] text-stone-500 hover:text-stone-900 border-[#D8CFC2]'
            }`}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className={`${insetClass} p-3.5 rounded-xl border flex items-center justify-between gap-3`}>
            <div>
              <span className="text-xs font-semibold block">Enable Live OpenRouter Requests</span>
              <span className={`text-xs block mt-0.5 ${mutedClass}`}>
                Run AI resume parsing and semantic assessments live
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUseLive(!useLive)}
              className={`w-10 h-5 rounded-full transition-colors p-0.5 relative shrink-0 ${
                useLive ? 'bg-[#0F766E]' : isDark ? 'bg-[#323B42]' : 'bg-stone-300'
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
              <Cpu className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>OpenRouter Model</span>
            </label>
            <select
              value={openRouterModel}
              onChange={(e) => setOpenRouterModel(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
            >
              <option value="openai/gpt-4o-mini">openai/gpt-4o-mini (Fast &amp; Reliable)</option>
              <option value="anthropic/claude-sonnet-5.5">anthropic/claude-sonnet-5.5</option>
              <option value="google/gemini-4-hydrogen">google/gemini-4-hydrogen</option>
              <option value="meta-llama/llama-3.3-70b-instruct">meta-llama/llama-3.3-70b-instruct</option>
            </select>
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Key className="w-3.5 h-3.5 text-[#E05A36]" />
              <span>OpenRouter API Key</span>
            </label>
            <input
              type="password"
              placeholder="sk-or-v1-..."
              value={openRouterKey}
              onChange={(e) => setOpenRouterKey(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-xl border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Database className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Pinecone API Key (Optional)</span>
            </label>
            <input
              type="password"
              placeholder="pcsk_..."
              value={pineconeKey}
              onChange={(e) => setPineconeKey(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-xl border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                isDark
                  ? 'bg-[#22282D] text-stone-300 border-[#323B42] hover:bg-[#2A3238]'
                  : 'bg-white text-stone-700 border-[#D8CFC2] hover:bg-[#FAF7F2]'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] shadow-xs transition-colors flex items-center gap-1.5"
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
