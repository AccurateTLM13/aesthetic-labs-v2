import React from 'react';
import { StyleAnalysis } from '../types';

interface JSONViewerProps {
  data: StyleAnalysis | null;
}

export const JSONViewer: React.FC<JSONViewerProps> = ({ data }) => {
  if (!data) {
    return (
      <div className="bg-dark-800 rounded-xl p-6 border border-dark-600 h-full flex flex-col justify-center items-center text-center opacity-50">
        <div className="text-6xl mb-4">🧬</div>
        <h3 className="text-xl font-bold text-gray-500">No DNA Extracted</h3>
        <p className="text-gray-600 text-sm mt-2">Upload an image to reveal its style specification.</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-600 h-full flex flex-col overflow-hidden shadow-xl">
      <div className="bg-dark-900/50 p-4 border-b border-dark-700 flex justify-between items-center">
        <h2 className="text-sm font-bold text-gray-300 font-mono tracking-wider">STYLE_DNA.json</h2>
        <span className="text-xs bg-banana-500/10 text-banana-400 px-2 py-1 rounded border border-banana-500/20">
            Confident
        </span>
      </div>
      <div className="flex-1 overflow-auto p-4 bg-[#0d0d0d]">
        <pre className="text-xs md:text-sm font-mono text-green-400 leading-relaxed whitespace-pre-wrap">
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>
  );
};
