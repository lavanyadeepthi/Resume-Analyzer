import React, { useState } from 'react';
import { X, Settings, Check, Key, Database, Cpu } from 'lucide-react';
import { ApiSettings, ThemeMode } from '../types';

interface ApiSettingsModalProps {
  settings: ApiSettings;
  theme?: ThemeMode;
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

  const inputClass =
    'bg-surface-input text-ink-primary border-line focus:border-accent-teal placeholder:text-ink-secondary/60';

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
    <div className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-surface-card border border-line text-ink-primary rounded-lg w-full max-w-md max-h-[92vh] overflow-y-auto shadow-xl relative">
        {/* Header */}
        <div className="bg-surface-nav border-b border-line px-5 py-4 flex items-center justify-between text-ink-primary">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Settings className="w-4 h-4 text-accent-amber" />
            <span>Model &amp; Integration Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md border border-line bg-surface-secondary hover:bg-surface-card text-ink-secondary hover:text-ink-primary transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-surface-secondary border border-line p-3.5 rounded-lg flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold block text-ink-primary">
                Enable Live OpenRouter Requests
              </span>
              <span className="text-xs block mt-0.5 text-ink-secondary">
                Run AI resume parsing and semantic assessments live
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUseLive(!useLive)}
              className={`w-10 h-5 rounded-full transition-colors p-0.5 relative shrink-0 ${
                useLive ? 'bg-accent-teal' : 'bg-[#3B4E6B]'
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
            <label className="text-xs font-medium mb-1.5 flex items-center gap-1.5 text-ink-secondary">
              <Cpu className="w-3.5 h-3.5 text-accent-teal" />
              <span>OpenRouter Model</span>
            </label>
            <select
              value={openRouterModel}
              onChange={(e) => setOpenRouterModel(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
            >
              <option value="openai/gpt-4o-mini">openai/gpt-4o-mini (Fast &amp; Reliable)</option>
              <option value="anthropic/claude-3.5-sonnet">anthropic/claude-3.5-sonnet</option>
              <option value="google/gemini-2.5-flash">google/gemini-2.5-flash</option>
              <option value="meta-llama/llama-3.3-70b-instruct">meta-llama/llama-3.3-70b-instruct</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 flex items-center gap-1.5 text-ink-secondary">
              <Key className="w-3.5 h-3.5 text-accent-sage" />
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
            <label className="text-xs font-medium mb-1.5 flex items-center gap-1.5 text-ink-secondary">
              <Database className="w-3.5 h-3.5 text-accent-amber" />
              <span>Pinecone API Key (Optional)</span>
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
              className="px-3.5 py-2 rounded-md text-xs font-medium border border-line bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-surface-secondary transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors flex items-center gap-1.5"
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
