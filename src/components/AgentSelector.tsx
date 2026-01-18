'use client';

import { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import type { AgentConfig, Provider } from '@/types';
import { AVAILABLE_MODELS } from '@/types';
import { useStore } from '@/lib/store';
import { cn, generateId } from '@/lib/utils';

interface AgentSelectorProps {
  label: string;
  color: 'cyan' | 'fuchsia';
  selectedAgent: AgentConfig | null;
  onSelect: (agent: AgentConfig | null) => void;
}

export function AgentSelector({ label, color, selectedAgent, onSelect }: AgentSelectorProps) {
  const { savedAgents, addAgent, removeAgent } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    provider: 'claude' as Provider,
    model: 'claude-sonnet-4-20250514',
    apiKey: '',
  });

  const colorClasses = {
    cyan: 'border-agent-a/50 hover:border-agent-a',
    fuchsia: 'border-agent-b/50 hover:border-agent-b',
  };

  const handleAddAgent = () => {
    if (!formData.name || !formData.apiKey) return;

    const newAgent: AgentConfig = {
      id: generateId(),
      name: formData.name,
      provider: formData.provider,
      model: formData.model,
      apiKey: formData.apiKey,
    };

    addAgent(newAgent);
    onSelect(newAgent);
    setShowForm(false);
    setFormData({ name: '', provider: 'claude', model: 'claude-sonnet-4-20250514', apiKey: '' });
  };

  const handleProviderChange = (provider: Provider) => {
    const models = AVAILABLE_MODELS[provider];
    setFormData({
      ...formData,
      provider,
      model: models[0]?.id || '',
    });
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-300">{label}</label>

      {/* Saved agents list */}
      <div className="space-y-2">
        {savedAgents.map((agent) => (
          <div
            key={agent.id}
            onClick={() => onSelect(selectedAgent?.id === agent.id ? null : agent)}
            className={cn(
              'flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all',
              selectedAgent?.id === agent.id
                ? `${colorClasses[color]} bg-gray-800`
                : 'border-gray-700 hover:border-gray-600'
            )}
          >
            <div>
              <p className="font-medium">{agent.name}</p>
              <p className="text-xs text-gray-400">
                {agent.provider} / {agent.model}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                removeAgent(agent.id);
                if (selectedAgent?.id === agent.id) onSelect(null);
              }}
              className="p-1 text-gray-400 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add new agent */}
      {showForm ? (
        <div className="p-4 rounded-lg border border-gray-700 bg-gray-800/50 space-y-3">
          <input
            type="text"
            placeholder="Agent name (e.g., Claude Sonnet)"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500"
          />

          <select
            value={formData.provider}
            onChange={(e) => handleProviderChange(e.target.value as Provider)}
            className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-700 text-white focus:outline-none focus:border-primary-500"
          >
            <option value="claude">Claude (Anthropic)</option>
            <option value="openai">OpenAI (GPT-4)</option>
            <option value="gemini">Gemini (Google)</option>
            <option value="kimi">Kimi (Moonshot)</option>
          </select>

          <select
            value={formData.model}
            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-700 text-white focus:outline-none focus:border-primary-500"
          >
            {AVAILABLE_MODELS[formData.provider].map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <input
              type={showApiKey ? 'text' : 'password'}
              placeholder="API Key"
              value={formData.apiKey}
              onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
              className="w-full px-3 py-2 pr-10 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleAddAgent}
              disabled={!formData.name || !formData.apiKey}
              className="flex-1 px-4 py-2 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Add Agent
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-gray-600 text-gray-400 hover:border-gray-500 hover:text-gray-300 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Agent
        </button>
      )}
    </div>
  );
}
