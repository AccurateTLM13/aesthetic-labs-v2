import React, { useState, useRef, useEffect } from 'react';
import { analyzeImageStyle, ImageInput } from '../services/geminiService';
import { StyleAnalysis } from '../types';

interface StyleAnalyzerProps {
  onAnalysisComplete: (style: StyleAnalysis) => void;
  sessionStats: {
      analysisRuns: number;
      generations: number;
  };
}

export const StyleAnalyzer: React.FC<StyleAnalyzerProps> = ({ onAnalysisComplete, sessionStats }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [imageInputs, setImageInputs] = useState<ImageInput[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Inputs
  const [negativePrompt, setNegativePrompt] = useState('');
  const [focusDetails, setFocusDetails] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef<string[]>([]);

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Estimation Constants (Approximate)
  const COST_PER_ANALYSIS = 0.015; // Gemini 1.5/3 Pro Vision estimate
  const COST_PER_GENERATION = 0.04; // Imagen 3 / Gemini Image Gen estimate
  const estimatedTotal = (sessionStats.analysisRuns * COST_PER_ANALYSIS) + (sessionStats.generations * COST_PER_GENERATION);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    const newPreviews: string[] = [];
    const newInputs: ImageInput[] = [];

    const fileReaders: Promise<void>[] = [];

    Array.from(files).forEach((file: File) => {
        newPreviews.push(URL.createObjectURL(file));
        
        const readerPromise = new Promise<void>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                newInputs.push({
                    base64: base64String,
                    mimeType: file.type
                });
                resolve();
            };
            reader.readAsDataURL(file);
        });
        fileReaders.push(readerPromise);
    });

    await Promise.all(fileReaders);
    
    // Append to existing
    setPreviews(prev => [...prev, ...newPreviews]);
    setImageInputs(prev => [...prev, ...newInputs]);
    
    // Reset file input so same files can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearImages = (e: React.MouseEvent) => {
      e.stopPropagation();
      previews.forEach((url) => URL.revokeObjectURL(url));
      setPreviews([]);
      setImageInputs([]);
  };

  const executeAnalysis = async () => {
      if (imageInputs.length === 0) {
          setError("Please upload at least one reference image.");
          return;
      }

      setIsAnalyzing(true);
      setError(null);

      try {
        const analysis = await analyzeImageStyle(imageInputs, focusDetails);
        
        // Merge user negative prompt
        if (negativePrompt.trim()) {
            if (analysis.generation_recipes) {
                analysis.generation_recipes.negative_prompt = analysis.generation_recipes.negative_prompt 
                    ? `${analysis.generation_recipes.negative_prompt}, ${negativePrompt.trim()}`
                    : negativePrompt.trim();
            } else {
                 // Fallback if generation_recipes is missing from AI response, though type expects it
                 analysis.generation_recipes = {
                     prompt_structure: "",
                     universal_prompt: "",
                     negative_prompt: negativePrompt.trim()
                 };
            }
        }
        
        onAnalysisComplete(analysis);
      } catch (err) {
        setError("Analysis failed. Please try again.");
        console.error(err);
      } finally {
        setIsAnalyzing(false);
      }
  };

  return (
    <div className="bg-dark-800 rounded-xl p-4 md:p-6 border border-dark-600 shadow-xl flex flex-col h-full overflow-hidden">
      <div className="flex-none mb-4">
          <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
            <span className="text-banana-400">1.</span> Inject Style DNA
          </h2>
          <p className="text-gray-400 text-xs">
            Upload images, add optional constraints, then run the sequencer.
          </p>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-1 custom-scrollbar">
        
        {/* Drop / Preview Zone - More Compact */}
        <div 
            className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors relative group min-h-[120px] flex flex-col justify-center
            ${imageInputs.length > 0 ? 'border-banana-500/30 bg-dark-900' : 'border-dark-600 hover:border-banana-400 hover:bg-dark-700 cursor-pointer'}`}
            onClick={() => imageInputs.length === 0 && !isAnalyzing && fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            multiple 
            onChange={handleFileChange}
            disabled={isAnalyzing}
          />
          
          {imageInputs.length > 0 ? (
            <div className="w-full">
               <div className="grid grid-cols-4 gap-2 mb-2">
                  {previews.map((src, idx) => (
                      <div key={idx} className="relative aspect-square rounded overflow-hidden shadow-sm border border-dark-700 group/item">
                          <img src={src} alt={`Ref ${idx}`} className="w-full h-full object-cover" />
                      </div>
                  ))}
                  {/* Add More Button inside grid */}
                  <button 
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                    className="aspect-square flex flex-col items-center justify-center border border-dark-600 rounded hover:bg-dark-700 text-gray-500 hover:text-white transition-colors"
                  >
                      <span className="text-lg font-bold">+</span>
                      <span className="text-[9px]">Add</span>
                  </button>
               </div>
               
               <div className="flex justify-between items-center px-1">
                   <span className="text-xs text-gray-500">{imageInputs.length} images loaded</span>
                   <button 
                      onClick={handleClearImages}
                      className="text-xs text-red-400 hover:text-red-300 underline"
                   >
                       Clear All
                   </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col items-center py-2">
              <svg className="w-8 h-8 text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-gray-300 text-sm font-medium">Click to Upload</span>
            </div>
          )}
        </div>

        {/* Inputs */}
        <div className="space-y-3">
             {/* Analysis Focus */}
            <div className="bg-dark-900/50 rounded-lg p-3 border border-dark-700">
                <label className="block text-[10px] font-bold text-banana-400/80 mb-1 uppercase tracking-wide">
                    Analysis Focus (Optional)
                </label>
                <textarea
                    value={focusDetails}
                    onChange={(e) => setFocusDetails(e.target.value)}
                    placeholder="e.g. Focus on the brush texture, ignore the background colors..."
                    className="w-full bg-dark-800 border border-dark-600 text-gray-300 text-xs rounded p-2 focus:ring-1 focus:ring-banana-500 focus:border-banana-500 outline-none resize-none h-16 placeholder-gray-600"
                />
            </div>

            {/* Negative Constraints */}
            <div className="bg-dark-900/50 rounded-lg p-3 border border-dark-700">
                <label className="block text-[10px] font-bold text-red-400/80 mb-1 uppercase tracking-wide">
                    Negative Constraints
                </label>
                <textarea
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    placeholder="e.g. text, watermark, blurry..."
                    className="w-full bg-dark-800 border border-dark-600 text-gray-300 text-xs rounded p-2 focus:ring-1 focus:ring-banana-500 focus:border-banana-500 outline-none resize-none h-16 placeholder-gray-600"
                />
            </div>
        </div>

        {/* Analyze Button */}
        <button
            onClick={executeAnalysis}
            disabled={isAnalyzing || imageInputs.length === 0}
            className={`w-full py-3 rounded-lg font-bold text-sm uppercase tracking-wide transition-all shadow-lg
            ${isAnalyzing 
                ? 'bg-dark-700 text-gray-500 cursor-not-allowed' 
                : imageInputs.length === 0 
                    ? 'bg-dark-700 text-gray-600'
                    : 'bg-gradient-to-r from-banana-600 to-banana-500 text-white hover:from-banana-500 hover:to-banana-400 shadow-banana-500/20'}`}
        >
            {isAnalyzing ? (
                <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Sequencing DNA...
                </span>
            ) : "Sequencing Style DNA"}
        </button>
        
        {error && (
            <div className="p-3 bg-red-900/30 border border-red-800 text-red-300 rounded text-xs flex items-start gap-2">
                <span>⚠️</span>
                <span>{error}</span>
            </div>
        )}
      </div>
      
      {/* Session Cost Estimator */}
      <div className="mt-4 pt-4 border-t border-dark-700 flex-none">
          <div className="bg-dark-900 rounded-lg p-3 border border-dark-700">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Session Usage & Cost</span>
                <span className="text-[10px] bg-dark-800 text-gray-400 px-1.5 py-0.5 rounded border border-dark-600">Est.</span>
              </div>
              
              <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="flex justify-between items-center bg-dark-800/50 p-2 rounded">
                      <span className="text-[10px] text-gray-400">Analysis ({sessionStats.analysisRuns})</span>
                      <span className="text-xs font-mono text-gray-300">${(sessionStats.analysisRuns * COST_PER_ANALYSIS).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center bg-dark-800/50 p-2 rounded">
                      <span className="text-[10px] text-gray-400">Images ({sessionStats.generations})</span>
                      <span className="text-xs font-mono text-gray-300">${(sessionStats.generations * COST_PER_GENERATION).toFixed(2)}</span>
                  </div>
              </div>
              
              <div className="flex justify-between items-end border-t border-dark-700/50 pt-2">
                  <span className="text-xs text-banana-400/80">Total Est. Cost</span>
                  <span className="text-sm font-bold font-mono text-banana-400">${estimatedTotal.toFixed(3)}</span>
              </div>
          </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
      `}</style>
    </div>
  );
};