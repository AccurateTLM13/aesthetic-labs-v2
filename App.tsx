import React, { useState, useEffect } from 'react';
import { StyleAnalyzer } from './components/StyleAnalyzer';
import { StyleEditor } from './components/StyleEditor';
import { ImageGenerator } from './components/ImageGenerator';
import { AboutModal } from './components/AboutModal';
import { StyleAnalysis } from './types';
import { validateApiKey, saveApiKey, checkApiKey, clearApiKey } from './services/geminiService';

function App() {
  const [currentStyle, setCurrentStyle] = useState<StyleAnalysis | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [checkingKey, setCheckingKey] = useState(true);
  
  // BYOK State
  const [inputKey, setInputKey] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAIStudio, setIsAIStudio] = useState(false);

  // Session Stats for Cost Estimation
  const [usageStats, setUsageStats] = useState({
    analysisRuns: 0,
    generations: 0
  });

  useEffect(() => {
    const checkKey = async () => {
      try {
        if ((window as any).aistudio) {
          setIsAIStudio(true);
          const hasKey = await (window as any).aistudio.hasSelectedApiKey();
          setHasApiKey(hasKey);
        } else {
          // Check LocalStorage via service
          const hasKey = await checkApiKey();
          setHasApiKey(hasKey);
        }
      } catch (e) {
        console.error("Error checking API key:", e);
      } finally {
        setCheckingKey(false);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    try {
      if ((window as any).aistudio) {
        await (window as any).aistudio.openSelectKey();
        setHasApiKey(true);
      }
    } catch (e) {
      console.error("Error selecting key:", e);
      setHasApiKey(false);
    }
  };

  const handleManualKeySubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inputKey.trim()) return;
      
      setIsValidating(true);
      setAuthError(null);
      
      try {
          const isValid = await validateApiKey(inputKey.trim());
          if (isValid) {
              saveApiKey(inputKey.trim());
              setHasApiKey(true);
          } else {
              setAuthError("Invalid API Key. Please check permissions and try again.");
          }
      } catch (err) {
          setAuthError("Validation failed. Please check your network.");
      } finally {
          setIsValidating(false);
      }
  };

  const handleLogout = () => {
      clearApiKey();
      setHasApiKey(false);
      setInputKey('');
  };

  const handleAnalysisComplete = (style: StyleAnalysis) => {
    setCurrentStyle(style);
    setUsageStats(prev => ({
      ...prev,
      analysisRuns: prev.analysisRuns + 1
    }));
  };

  const handleGenerationComplete = () => {
    setUsageStats(prev => ({
      ...prev,
      generations: prev.generations + 1
    }));
  };

  if (checkingKey) {
     return <div className="min-h-screen bg-[#0f0f12] flex items-center justify-center text-banana-400 font-mono animate-pulse">Initializing DNA Sequencer...</div>;
  }

  if (!hasApiKey) {
    return (
      <div className="min-h-screen bg-[#0f0f12] flex flex-col items-center justify-center p-4 relative overflow-hidden">
         {/* Background Decoration */}
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-banana-500/5 rounded-full blur-3xl pointer-events-none"></div>

         <div className="max-w-md w-full bg-dark-800/80 backdrop-blur-xl p-8 rounded-2xl border border-dark-600 shadow-2xl relative z-10 animate-fade-in-up">
             <div className="flex justify-center mb-6">
                 <div className="bg-dark-900 p-4 rounded-full border border-dark-600">
                    <span className="text-4xl">🧬</span>
                 </div>
             </div>
             
             <h1 className="text-2xl font-bold text-white mb-2 text-center">aesthetic labs</h1>
             <p className="text-gray-400 mb-8 text-center text-sm leading-relaxed">
                Connect your Gemini API key to access the universal style engine. Your key is stored securely in your browser's Local Storage.
             </p>
             
             {isAIStudio ? (
                 <button 
                    onClick={handleSelectKey}
                    className="w-full py-3 bg-gradient-to-r from-banana-500 to-banana-400 hover:from-banana-400 hover:to-banana-300 text-dark-900 font-bold rounded-lg transition-all shadow-lg shadow-banana-500/20 mb-4"
                 >
                    Select Google Cloud API Key
                 </button>
             ) : (
                 <form onSubmit={handleManualKeySubmit} className="space-y-4">
                     <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Gemini API Key</label>
                        <input 
                            type="password" 
                            value={inputKey}
                            onChange={(e) => setInputKey(e.target.value)}
                            placeholder="AIzaSy..."
                            className="w-full bg-dark-900 border border-dark-600 focus:border-banana-500 text-white p-3 rounded-lg outline-none font-mono text-sm transition-colors"
                        />
                     </div>
                     
                     {authError && (
                         <div className="text-red-400 text-xs bg-red-900/20 border border-red-900/50 p-2 rounded flex items-center gap-2">
                             <span>🚫</span> {authError}
                         </div>
                     )}

                     <button 
                        type="submit"
                        disabled={isValidating || !inputKey}
                        className={`w-full py-3 font-bold rounded-lg transition-all shadow-lg flex items-center justify-center gap-2
                        ${isValidating || !inputKey
                            ? 'bg-dark-700 text-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-banana-500 to-banana-400 hover:from-banana-400 hover:to-banana-300 text-dark-900 shadow-banana-500/20'
                        }`}
                     >
                        {isValidating ? (
                            <>
                                <span className="w-4 h-4 border-2 border-dark-900/30 border-t-dark-900 rounded-full animate-spin"></span>
                                Verifying...
                            </>
                        ) : 'Connect & Initialize'}
                     </button>
                 </form>
             )}

             <div className="mt-6 pt-6 border-t border-dark-700/50 text-center">
                <p className="text-xs text-gray-500">
                    Don't have a key? <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-banana-400 hover:underline">Get one from Google AI Studio</a>
                </p>
             </div>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f12] text-gray-200 font-sans selection:bg-banana-500/30 selection:text-banana-200 flex flex-col">
      {/* Header */}
      <header className="border-b border-dark-700 bg-dark-900/50 backdrop-blur sticky top-0 z-50 flex-none">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-4">
            {/* Branding */}
            <div className="flex items-center gap-4">
                <div className="flex items-baseline select-none">
                    <span className="text-2xl md:text-3xl text-white italic tracking-tight" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
                        aesthetic
                    </span>
                    <span className="text-2xl md:text-3xl text-white font-bold ml-1.5" style={{ fontFamily: '"Nunito Sans", sans-serif' }}>
                        labs
                    </span>
                </div>
                
                <div className="h-8 w-px bg-dark-700"></div>

                <div className="flex flex-col justify-center h-full pt-1">
                    <span className="text-[10px] tracking-[0.2em] font-bold text-gray-400 uppercase">Universal Style Engine</span>
                </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
              <span className="hidden md:inline text-xs text-gray-600 font-medium font-mono">GEMINI-3-PRO-PIPELINE</span>
              
              <div className="h-4 w-px bg-dark-700 hidden md:block"></div>

              <button 
                onClick={handleLogout}
                className="text-xs text-red-400 hover:text-red-300 border border-dark-600 hover:border-red-900 bg-dark-800 px-3 py-1 rounded transition-colors"
                title="Disconnect API Key"
              >
                  Disconnect Key
              </button>

              <button 
                onClick={() => setShowAbout(true)}
                className="text-gray-400 hover:text-white transition-colors flex items-center gap-2 group"
                title="About this app"
              >
                  <div className="w-5 h-5 rounded-full border border-dark-600 flex items-center justify-center bg-dark-800 group-hover:border-banana-500/50 transition-colors">
                    <span className="text-[10px] font-serif italic text-gray-400 group-hover:text-banana-400">i</span>
                  </div>
              </button>

              <div className="text-[10px] font-mono text-banana-500/80 border border-banana-500/20 bg-banana-500/5 px-2 py-0.5 rounded-full">
                v3.0.2
              </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 md:px-6 py-6 overflow-hidden">
        {/* 
            Desktop: Grid with fixed height relative to viewport 
            Mobile: Flex column with natural height
        */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-120px)] h-auto">
          
          {/* Column 1: Analyzer */}
          <div className="lg:col-span-3 lg:h-full flex flex-col">
            <StyleAnalyzer 
                onAnalysisComplete={handleAnalysisComplete}
                sessionStats={usageStats} 
            />
          </div>

          {/* Column 2: Editor */}
          <div className="lg:col-span-4 lg:h-full flex flex-col">
            <StyleEditor 
                data={currentStyle} 
                onChange={setCurrentStyle} 
            />
          </div>

          {/* Column 3: Generator */}
          <div className="lg:col-span-5 lg:h-full flex flex-col">
            <ImageGenerator 
                styleSpec={currentStyle} 
                onImageGenerated={handleGenerationComplete}
            />
          </div>
          
        </div>
      </main>

      <AboutModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
    </div>
  );
}

export default App;