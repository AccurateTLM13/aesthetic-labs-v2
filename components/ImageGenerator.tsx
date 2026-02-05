import React, { useState, useRef, useEffect } from 'react';
import { generateStyledImage, editImage, ImageInput } from '../services/geminiService';
import { StyleAnalysis, AspectRatio, ImageSize } from '../types';

interface ImageGeneratorProps {
  styleSpec: StyleAnalysis | null;
  onImageGenerated: () => void;
}

const MAX_HISTORY_ITEMS = 20;

interface GeneratedItem {
    id: string;
    url: string;
    prompt: string;
    seed: number;
    timestamp: number;
}

export const ImageGenerator: React.FC<ImageGeneratorProps> = ({ styleSpec, onImageGenerated }) => {
  const [activeTab, setActiveTab] = useState<'create' | 'transform'>('create');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.RATIO_1_1);
  const [imageSize, setImageSize] = useState<ImageSize>(ImageSize.SIZE_1K);
  
  // Seed State
  const [seedInput, setSeedInput] = useState<string>('');
  const [useRandomSeed, setUseRandomSeed] = useState<boolean>(true);

  // Img2Img State
  const [sourceImage, setSourceImage] = useState<ImageInput | null>(null);
  const [sourcePreview, setSourcePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // History Management
  const [history, setHistory] = useState<GeneratedItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Editing state (Result Edit)
  const [editMode, setEditMode] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Lightbox State
  const [showLightbox, setShowLightbox] = useState(false);

  const currentImage = history.length > 0 ? history[currentIndex] : null;


  useEffect(() => {
    return () => {
      if (sourcePreview) {
        URL.revokeObjectURL(sourcePreview);
      }
    };
  }, [sourcePreview]);

  const handleSourceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = () => {
          setSourcePreview((previousPreview) => {
              if (previousPreview) {
                URL.revokeObjectURL(previousPreview);
              }
              return URL.createObjectURL(file);
          });
          setSourceImage({
              base64: (reader.result as string).split(',')[1],
              mimeType: file.type
          });
      };
      reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!prompt && activeTab === 'create') return;
    if (!sourceImage && activeTab === 'transform') {
        alert("Please upload a reference image for transformation.");
        return;
    }

    setIsGenerating(true);
    setEditMode(false); 
    
    // Determine Seed with fix for '0' and NaN
    let effectiveSeed: number;
    if (useRandomSeed) {
        effectiveSeed = Math.floor(Math.random() * 2147483647);
    } else {
        const parsed = parseInt(seedInput);
        // If parsing fails, fallback to random or specific default
        effectiveSeed = isNaN(parsed) ? Math.floor(Math.random() * 2147483647) : parsed;
    }

    try {
      const refImage = activeTab === 'transform' && sourceImage ? sourceImage : undefined;
      const effectivePrompt = prompt || "Apply the style to this image";

      const result = await generateStyledImage(
          effectivePrompt, 
          aspectRatio, 
          imageSize, 
          effectiveSeed, 
          styleSpec, 
          refImage
      );
      
      const newItem: GeneratedItem = {
          id: Date.now().toString(),
          url: result,
          prompt: effectivePrompt,
          seed: effectiveSeed,
          timestamp: Date.now()
      };
      
      setHistory(prev => [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS));
      setCurrentIndex(0); 
      onImageGenerated(); // Trigger cost update
    } catch (error) {
      console.error(error);
      alert("Generation failed. See console for details.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEdit = async () => {
      if (!currentImage || !editPrompt) return;
      setIsEditing(true);
      try {
          const base64 = currentImage.url.split(',')[1];
          const result = await editImage(base64, 'image/png', editPrompt);
          
          const newItem: GeneratedItem = {
              id: Date.now().toString(),
              url: result,
              prompt: `${currentImage.prompt} (Edited: ${editPrompt})`,
              seed: currentImage.seed, // Preserve original seed ref
              timestamp: Date.now()
          };

          setHistory(prev => [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS));
          setCurrentIndex(0);
          setEditPrompt('');
          setEditMode(false);
          onImageGenerated(); // Trigger cost update for edits too
      } catch (e) {
          alert("Edit failed.");
      } finally {
          setIsEditing(false);
      }
  };

  const handleDownload = () => {
      if (!currentImage) return;
      const link = document.createElement('a');
      link.href = currentImage.url;
      link.download = `aesthetic-${currentImage.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const navigateHistory = (direction: 'prev' | 'next') => {
      if (history.length === 0) return;
      if (direction === 'next' && currentIndex < history.length - 1) {
          setCurrentIndex(prev => prev + 1);
      } else if (direction === 'prev' && currentIndex > 0) {
          setCurrentIndex(prev => prev - 1);
      }
  };

  const reuseSeed = () => {
      if (currentImage) {
          setSeedInput(currentImage.seed.toString());
          setUseRandomSeed(false);
      }
  };

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-600 shadow-xl flex flex-col h-full overflow-hidden">
      
      {/* Module Header */}
      <div className="p-4 md:p-6 pb-2 flex-none">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span className="text-banana-400">2.</span> Generate
            </h2>
            
            <div className="flex bg-dark-900 rounded-lg p-1 border border-dark-700">
                <button
                    onClick={() => setActiveTab('create')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                        activeTab === 'create' 
                        ? 'bg-dark-700 text-banana-400 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-300'
                    }`}
                >
                    Text to Image
                </button>
                <button
                    onClick={() => setActiveTab('transform')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                        activeTab === 'transform' 
                        ? 'bg-dark-700 text-banana-400 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-300'
                    }`}
                >
                    Image to Image
                </button>
            </div>
          </div>

          {/* Config Grid */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Aspect Ratio</label>
              <select 
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full bg-dark-900 border border-dark-700 text-gray-200 text-xs rounded-lg p-2.5 focus:ring-banana-500 focus:border-banana-500 outline-none"
              >
                {Object.values(AspectRatio).map((ratio) => (
                  <option key={ratio} value={ratio}>{ratio}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Image Size</label>
              <select 
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value as ImageSize)}
                className="w-full bg-dark-900 border border-dark-700 text-gray-200 text-xs rounded-lg p-2.5 focus:ring-banana-500 focus:border-banana-500 outline-none"
              >
                {Object.values(ImageSize).map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
            <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Seed</label>
                <div className="flex gap-1 h-[34px]">
                    <div 
                        className={`flex-1 flex items-center justify-center border border-dark-700 rounded-l-lg cursor-pointer text-xs font-mono transition-colors ${useRandomSeed ? 'bg-banana-500/20 text-banana-400 border-banana-500/50' : 'bg-dark-900 text-gray-500'}`}
                        onClick={() => setUseRandomSeed(!useRandomSeed)}
                        title="Toggle Random Seed"
                    >
                        🎲
                    </div>
                    <input 
                        type="number" 
                        value={seedInput}
                        onChange={(e) => { setSeedInput(e.target.value); setUseRandomSeed(false); }}
                        placeholder="Random"
                        disabled={useRandomSeed}
                        className="w-20 bg-dark-900 border border-dark-700 border-l-0 text-gray-200 text-xs rounded-r-lg p-2 focus:ring-1 focus:ring-banana-500 focus:border-banana-500 outline-none disabled:opacity-50"
                    />
                </div>
            </div>
          </div>

          {/* Input Area */}
          <div className="space-y-4">
            
            {activeTab === 'transform' && (
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-lg p-3 transition-colors cursor-pointer flex items-center gap-4 relative overflow-hidden
                    ${sourcePreview ? 'border-banana-500/50 bg-dark-900' : 'border-dark-600 hover:border-banana-400 hover:bg-dark-700'}`}
                >
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleSourceImageUpload}
                    />
                    
                    {sourcePreview ? (
                        <>
                           <div className="w-16 h-16 rounded overflow-hidden flex-none border border-dark-600">
                               <img src={sourcePreview} className="w-full h-full object-cover" alt="Source" />
                           </div>
                           <div className="flex-1 min-w-0">
                               <p className="text-banana-400 text-xs font-bold mb-0.5">Reference Image Loaded</p>
                               <p className="text-gray-500 text-[10px]">Click to change</p>
                           </div>
                           <button 
                                onClick={(e) => { e.stopPropagation(); setSourceImage(null); setSourcePreview((previousPreview) => { if (previousPreview) URL.revokeObjectURL(previousPreview); return null; }); }}
                                className="text-gray-500 hover:text-red-400 p-2"
                           >
                               ✕
                           </button>
                        </>
                    ) : (
                        <div className="w-full text-center py-3">
                            <span className="text-gray-400 text-xs font-medium">Click to upload source image</span>
                        </div>
                    )}
                </div>
            )}

            <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                    {activeTab === 'create' ? 'Subject Prompt' : 'Transformation Prompt (Optional)'}
                </label>
                <div className="flex gap-2">
                <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={activeTab === 'create' ? "e.g., A futuristic cyberpunk city..." : "e.g. Turn this person into a..."}
                    className="flex-1 bg-dark-900 border border-dark-700 text-white text-sm rounded-lg p-3 focus:ring-banana-500 focus:border-banana-500 outline-none"
                />
                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || (activeTab === 'create' && !prompt) || (activeTab === 'transform' && !sourceImage)}
                    className={`px-6 py-2 rounded-lg font-bold text-dark-900 transition-all text-xs uppercase tracking-wide flex-none
                    ${isGenerating || (activeTab === 'create' && !prompt) || (activeTab === 'transform' && !sourceImage)
                        ? 'bg-gray-600 cursor-not-allowed' 
                        : 'bg-banana-400 hover:bg-banana-300 shadow-[0_0_15px_rgba(255,191,26,0.3)]'}`}
                >
                    {isGenerating ? 'Working...' : activeTab === 'create' ? 'Generate' : 'Transform'}
                </button>
                </div>
            </div>

            {styleSpec && (
                 <div className="text-[10px] text-banana-400/80 flex items-center gap-1">
                     <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clipRule="evenodd" /></svg>
                     <span>Injecting Style DNA into generation pipeline</span>
                 </div>
            )}
          </div>
      </div>

      {/* Lightbox / Full View Modal */}
      {showLightbox && currentImage && (
        <div 
            className="fixed inset-0 z-[200] bg-black/95 backdrop-blur flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowLightbox(false)}
        >
             <button 
                className="absolute top-4 right-4 text-gray-400 hover:text-white p-2 z-10 bg-black/50 rounded-full"
                onClick={() => setShowLightbox(false)}
             >
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
             <img 
                src={currentImage.url} 
                alt="Full View" 
                className="max-w-full max-h-[95vh] object-contain rounded shadow-2xl animate-fade-in-up" 
                onClick={(e) => e.stopPropagation()} 
             />
             <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur px-4 py-2 rounded-full text-white text-sm font-mono border border-white/10">
                {currentImage.prompt.slice(0, 50)}{currentImage.prompt.length > 50 ? '...' : ''}
             </div>
        </div>
      )}

      {/* Output Area */}
      <div className="flex-1 flex flex-col min-h-0 bg-dark-950 border-t border-dark-700 relative overflow-hidden">
        {currentImage ? (
          <div className="flex-1 relative flex items-center justify-center bg-black/20 p-8">
             {history.length > 1 && (
                 <>
                    <button 
                        onClick={() => navigateHistory('next')} 
                        disabled={currentIndex === history.length - 1}
                        className="absolute left-4 z-10 p-2 bg-black/50 hover:bg-black/80 rounded-full text-white disabled:opacity-30 backdrop-blur transition-opacity"
                    >
                        ←
                    </button>
                    <button 
                        onClick={() => navigateHistory('prev')} 
                        disabled={currentIndex === 0}
                        className="absolute right-4 z-10 p-2 bg-black/50 hover:bg-black/80 rounded-full text-white disabled:opacity-30 backdrop-blur transition-opacity"
                    >
                        →
                    </button>
                 </>
             )}

             {/* Preview Image with Size Constraints & Click to Zoom */}
             <div 
                className="relative max-w-full flex items-center justify-center group/zoom cursor-zoom-in"
                onClick={() => setShowLightbox(true)}
             >
                 <img 
                    src={currentImage.url} 
                    alt="Generated" 
                    className="max-w-full object-contain shadow-2xl rounded-lg"
                    style={{ maxHeight: 'min(55vh, 600px)' }} // Constrain height significantly for the preview
                 />
                 
                 {/* Hover Zoom Hint */}
                 <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/zoom:opacity-100 transition-opacity pointer-events-none">
                    <div className="bg-black/60 backdrop-blur px-3 py-1.5 rounded-full text-xs font-medium text-white flex items-center gap-2 border border-white/10">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                        Expand
                    </div>
                 </div>
             </div>
             
             {/* Action Buttons */}
             <div className="absolute top-4 right-4 flex gap-2 z-10">
                 <button 
                    onClick={handleDownload}
                    className="bg-dark-800/80 hover:bg-dark-700 text-white p-2 rounded-full border border-dark-600 backdrop-blur transition-all"
                    title="Download"
                 >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                 </button>
                 <button 
                    onClick={() => setEditMode(!editMode)}
                    className="bg-dark-800/80 hover:bg-dark-700 text-white p-2 rounded-full border border-dark-600 backdrop-blur transition-all"
                    title="Edit Result"
                 >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                 </button>
             </div>
            
             {/* Seed Display Overlay */}
             <div 
                className="absolute top-4 left-4 bg-black/50 backdrop-blur px-2 py-1 rounded text-[10px] text-gray-400 font-mono border border-white/10 cursor-pointer hover:text-white hover:bg-black/70 transition-colors"
                onClick={reuseSeed}
                title="Click to reuse this seed"
             >
                 Seed: {currentImage.seed}
             </div>

             {/* Edit Overlay */}
             {editMode && (
                 <div className="absolute bottom-4 left-4 right-4 bg-dark-800/90 backdrop-blur border border-dark-600 p-3 rounded-lg flex gap-2 animate-fade-in-up z-20 shadow-xl">
                      <input 
                        type="text" 
                        value={editPrompt}
                        onChange={(e) => setEditPrompt(e.target.value)}
                        placeholder="Refine this result (e.g. make the eyes blue)..."
                        className="flex-1 bg-black/50 border border-gray-600 rounded px-3 text-sm text-white focus:outline-none focus:border-banana-500"
                      />
                      <button 
                        onClick={handleEdit}
                        disabled={isEditing}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-1 rounded"
                      >
                          {isEditing ? '...' : 'Apply Edit'}
                      </button>
                      <button onClick={() => setEditMode(false)} className="text-gray-400 hover:text-white px-2">✕</button>
                 </div>
             )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-600 p-8">
            <svg className="w-12 h-12 mb-3 opacity-20" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
            <p className="text-xs uppercase tracking-widest opacity-40">Output Canvas</p>
          </div>
        )}

        {history.length > 0 && (
            <div className="h-16 bg-dark-900 border-t border-dark-700 flex items-center px-4 gap-2 overflow-x-auto custom-scrollbar flex-none">
                {history.map((item, idx) => (
                    <button 
                        key={item.id}
                        onClick={() => setCurrentIndex(idx)}
                        className={`relative w-10 h-10 rounded overflow-hidden flex-none border-2 transition-all ${
                            idx === currentIndex ? 'border-banana-500 ring-2 ring-banana-500/20' : 'border-transparent opacity-50 hover:opacity-100'
                        }`}
                        title={`Seed: ${item.seed}`}
                    >
                        <img src={item.url} className="w-full h-full object-cover" alt="History" />
                    </button>
                ))}
            </div>
        )}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #000000; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
      `}</style>
    </div>
  );
};