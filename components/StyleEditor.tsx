import React, { useState, useEffect } from 'react';
import { StyleAnalysis } from '../types';

interface StyleEditorProps {
  data: StyleAnalysis | null;
  onChange: (newData: StyleAnalysis) => void;
}

export const StyleEditor: React.FC<StyleEditorProps> = ({ data, onChange }) => {
  const [activeTab, setActiveTab] = useState<'tuner' | 'json'>('tuner');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [rawJson, setRawJson] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Sync raw JSON when data changes externally
  useEffect(() => {
    if (data) {
      setRawJson(JSON.stringify(data, null, 2));
    }
  }, [data]);

  const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setRawJson(newValue);
    try {
      const parsed = JSON.parse(newValue);
      onChange(parsed);
      setJsonError(null);
    } catch (err) {
      setJsonError("Invalid JSON");
    }
  };

  const handleConfigChange = (key: keyof StyleAnalysis['nano_banana_config'], value: number) => {
    if (!data) return;
    onChange({
      ...data,
      nano_banana_config: {
        ...data.nano_banana_config,
        [key]: value
      }
    });
  };

  const handleNegativePromptChange = (value: string) => {
    if (!data) return;
    onChange({
      ...data,
      generation_recipes: {
        ...data.generation_recipes,
        negative_prompt: value
      }
    });
  };

  const handleMediumChange = (value: string) => {
    if (!data) return;
    onChange({
      ...data,
      meta: {
        ...data.meta,
        medium_type: value
      }
    });
  };

  const copyToClipboard = () => {
      navigator.clipboard.writeText(rawJson);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
  };

  if (!data) {
    return (
      <div className="bg-dark-800 rounded-xl p-6 border border-dark-600 h-full flex flex-col justify-center items-center text-center opacity-40">
        <div className="text-5xl mb-4 grayscale">🎛️</div>
        <h3 className="text-lg font-bold text-gray-400">Style Editor</h3>
        <p className="text-gray-500 text-xs mt-2 max-w-[200px]">
            Waiting for analysis...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-600 h-full flex flex-col overflow-hidden shadow-xl">
      {/* Header / Tabs */}
      <div className="flex-none bg-dark-900/50 border-b border-dark-700 p-2 flex items-center justify-between">
          <div className="flex gap-1 bg-dark-900 p-1 rounded-lg border border-dark-700">
            <button
                onClick={() => setActiveTab('tuner')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                    activeTab === 'tuner' 
                    ? 'bg-dark-700 text-banana-400 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
            >
                Variables
            </button>
            <button
                onClick={() => setActiveTab('json')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                    activeTab === 'json' 
                    ? 'bg-dark-700 text-banana-400 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
            >
                Raw DNA
            </button>
          </div>
          
          <button 
            onClick={copyToClipboard}
            className="flex items-center gap-1 px-3 py-1.5 bg-dark-700 hover:bg-dark-600 border border-dark-600 rounded text-[10px] text-gray-300 transition-colors"
            title="Copy JSON to Clipboard"
          >
              {copyFeedback ? (
                  <>
                    <span className="text-green-400">✓</span> Copied
                  </>
              ) : (
                  <>
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    Copy JSON
                  </>
              )}
          </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden relative bg-[#0d0d0d]">
        {activeTab === 'tuner' ? (
            <div className="h-full overflow-y-auto p-5 space-y-6 custom-scrollbar">
                {/* Sliders */}
                <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Core Parameters</h4>
                    
                    <ConfigSlider 
                        label="Style Strength" 
                        value={data.nano_banana_config.style_strength} 
                        onChange={(v) => handleConfigChange('style_strength', v)}
                    />
                    <ConfigSlider 
                        label="Texture Emphasis" 
                        value={data.nano_banana_config.texture_emphasis} 
                        onChange={(v) => handleConfigChange('texture_emphasis', v)}
                    />
                    <ConfigSlider 
                        label="Flatness Enforcement" 
                        value={data.nano_banana_config.flatness_enforcement} 
                        onChange={(v) => handleConfigChange('flatness_enforcement', v)}
                    />
                    <ConfigSlider 
                        label="Color Accuracy" 
                        value={data.nano_banana_config.color_accuracy} 
                        onChange={(v) => handleConfigChange('color_accuracy', v)}
                    />
                </div>

                <div className="h-px bg-dark-700 w-full my-4"></div>

                {/* Prompt Editors */}
                <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Prompt Engineering</h4>
                    
                    <div>
                        <label className="block text-xs text-gray-500 mb-1.5">Negative Prompt (Avoid)</label>
                        <textarea
                            value={data.generation_recipes.negative_prompt}
                            onChange={(e) => handleNegativePromptChange(e.target.value)}
                            className="w-full bg-dark-800 border border-dark-600 text-red-200/80 text-xs rounded p-3 focus:ring-1 focus:ring-red-900/50 outline-none resize-none h-24 leading-relaxed"
                        />
                    </div>
                    
                    <div>
                        <label className="block text-xs text-gray-500 mb-1.5">Detected Medium</label>
                        <input
                            type="text"
                            value={data.meta.medium_type}
                            onChange={(e) => handleMediumChange(e.target.value)}
                            className="w-full bg-dark-800 border border-dark-600 text-banana-200/80 text-xs rounded p-3 focus:ring-1 focus:ring-banana-500/50 outline-none font-mono"
                        />
                    </div>
                </div>
            </div>
        ) : (
            <div className="h-full flex flex-col">
                <textarea
                    value={rawJson}
                    onChange={handleJsonChange}
                    className={`flex-1 w-full bg-[#0d0d0d] text-green-400 font-mono text-xs p-4 resize-none outline-none leading-relaxed ${jsonError ? 'border-2 border-red-900/50' : ''}`}
                    spellCheck={false}
                />
                {jsonError && (
                    <div className="absolute bottom-4 right-4 bg-red-900 text-white text-xs px-3 py-1 rounded shadow-lg border border-red-700">
                        {jsonError}
                    </div>
                )}
            </div>
        )}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
      `}</style>
    </div>
  );
};

const ConfigSlider = ({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) => (
    <div className="group">
        <div className="flex justify-between mb-1.5">
            <label className="text-xs text-gray-300 group-hover:text-banana-400 transition-colors">{label}</label>
            <span className="text-xs font-mono text-gray-500">{value.toFixed(2)}</span>
        </div>
        <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.05" 
            value={value} 
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-dark-700 rounded-lg appearance-none cursor-pointer accent-banana-500 hover:accent-banana-400"
        />
    </div>
);