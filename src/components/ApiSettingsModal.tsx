import React, { useState } from 'react';
import { X, Settings, Sparkles, Database, Key, Check } from 'lucide-react';
import { ApiSettings } from '../types';

interface ApiSettingsModalProps {
  settings: ApiSettings;
  onSave: (newSettings: ApiSettings) => void;
  onClose: () => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  settings,
  onSave,
  onClose
}) => {
  const [openRouterKey, setOpenRouterKey] = useState(settings.openRouterApiKey);
  const [openRouterModel, setOpenRouterModel] = useState(settings.openRouterModel);
  const [pineconeKey, setPineconeKey] = useState(settings.pineconeApiKey);
  const [useLive, setUseLive] = useState(settings.useLiveApi);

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
    <div className="fixed inset-0 z-50 bg-[#09090b]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121215] border border-[#27272a] rounded-none w-full max-w-md overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="bg-[#121215] border-b border-[#27272a] p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-zinc-100 font-bold text-sm">
            <Settings className="w-4 h-4 text-blue-400" />
            <span>AI & Vector Engine Settings</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-none text-zinc-400 hover:text-zinc-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[#09090b] p-3 rounded-none border border-[#27272a] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-zinc-200 block">Live API Network Calls</span>
              <span className="text-[10px] text-zinc-400 block">Perform real OpenRouter / Pinecone calls</span>
            </div>

            <button
              type="button"
              onClick={() => setUseLive(!useLive)}
              className={`w-10 h-5 rounded-none transition-colors p-0.5 relative ${
                useLive ? 'bg-blue-600' : 'bg-[#27272a]'
              }`}
            >
              <div className={`w-4 h-4 rounded-none bg-white transition-transform ${useLive ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          <div>
            <label className="text-xs text-zinc-400 mb-1 block flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" /> OpenRouter Model Selection
            </label>
            <select
              value={openRouterModel}
              onChange={(e) => setOpenRouterModel(e.target.value)}
              className="w-full bg-[#09090b] text-xs text-zinc-200 p-2.5 rounded-none border border-[#27272a] focus:border-blue-500 outline-none"
            >
              <option value="anthropic/claude-3-5-sonnet">anthropic/claude-3-5-sonnet (Recommended)</option>
              <option value="google/gemini-flash-1.5">google/gemini-flash-1.5</option>
              <option value="openai/gpt-4o-mini">openai/gpt-4o-mini</option>
              <option value="meta-llama/llama-3-70b-instruct">meta-llama/llama-3-70b-instruct</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-400 mb-1 block flex items-center gap-1">
              <Key className="w-3.5 h-3.5 text-blue-400" /> OpenRouter API Key
            </label>
            <input
              type="password"
              placeholder="sk-or-v1-..."
              value={openRouterKey}
              onChange={(e) => setOpenRouterKey(e.target.value)}
              className="w-full bg-[#09090b] text-xs text-zinc-200 px-3 py-2 rounded-none border border-[#27272a] focus:border-blue-500 outline-none font-mono"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 mb-1 block flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-emerald-400" /> Pinecone Vector Index Key
            </label>
            <input
              type="password"
              placeholder="pcsk_..."
              value={pineconeKey}
              onChange={(e) => setPineconeKey(e.target.value)}
              className="w-full bg-[#09090b] text-xs text-zinc-200 px-3 py-2 rounded-none border border-[#27272a] focus:border-blue-500 outline-none font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-none shadow-none transition-colors flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" /> Save API Preferences
          </button>
        </form>
      </div>
    </div>
  );
};
