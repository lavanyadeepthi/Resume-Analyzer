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
    ? 'bg-[#111113] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-950';
  const insetClass = isDark
    ? 'bg-[#16161A] border-zinc-800/80'
    : 'bg-zinc-50 border-zinc-200/80';
  const inputClass = isDark
    ? 'bg-[#09090B] text-zinc-100 border-zinc-800 focus:border-blue-500 placeholder:text-zinc-500'
    : 'bg-white text-zinc-950 border-zinc-300 focus:border-blue-600 placeholder:text-zinc-400';
  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const borderClass = isDark ? 'border-zinc-800' : 'border-zinc-200';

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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className={`${modalClass} border rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div className={`border-b ${borderClass} px-5 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Settings className={`w-4 h-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
            <span>Model &amp; Integration Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                : 'bg-white hover:bg-zinc-50 text-zinc-500 hover:text-zinc-900 border-zinc-300'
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
                useLive ? 'bg-blue-600' : isDark ? 'bg-zinc-700' : 'bg-zinc-300'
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
              className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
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
              className={`w-full text-xs px-3 py-2 rounded-lg border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div>
            <label className={`text-xs font-medium mb-1.5 flex items-center gap-1.5 ${mutedClass}`}>
              <Database className="w-3.5 h-3.5" />
              <span>Pinecone API Key (Optional)</span>
            </label>
            <input
              type="password"
              placeholder="pcsk_..."
              value={pineconeKey}
              onChange={(e) => setPineconeKey(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-lg border outline-none font-mono transition-colors ${inputClass}`}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                isDark
                  ? 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors flex items-center gap-1.5"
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
