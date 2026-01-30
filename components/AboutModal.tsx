import React from 'react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-fade-in" 
        onClick={onClose}
      />
      
      {/* Modal Card */}
      <div className="relative bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar flex flex-col animate-fade-in-up">
        
        {/* Header */}
        <div className="sticky top-0 bg-dark-800/95 backdrop-blur border-b border-dark-700 p-6 flex justify-between items-center z-10">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-8 h-8 flex items-center justify-center bg-dark-700 rounded-lg border border-dark-600">
                    <span className="text-lg">ℹ️</span>
                </div>
                <span>About aesthetic labs</span>
            </h2>
            <button 
                onClick={onClose}
                className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-dark-700 transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8 text-gray-300">
            
            {/* Concept */}
            <section>
                <h3 className="text-banana-400 font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2">
                    <span className="w-8 h-[1px] bg-banana-500/50"></span>
                    App Concept & Outcome
                </h3>
                <div className="space-y-4">
                    <div>
                        <h4 className="font-bold text-white mb-1 text-sm">What does it do?</h4>
                        <p className="text-sm leading-relaxed text-gray-400">
                            aesthetic labs is a universal style replication engine. It extracts "Style DNA" from any reference image into a readable JSON format and uses it to reproduce that exact aesthetic on completely new subjects.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <h4 className="font-bold text-white mb-1 text-sm">Problem & User</h4>
                            <p className="text-sm leading-relaxed text-gray-400">
                                Solves "style drift" in generative AI. Built for designers and brand managers who need infinite assets that strictly adhere to a specific visual language.
                            </p>
                        </div>
                        <div>
                            <h4 className="font-bold text-white mb-1 text-sm">Impact</h4>
                            <p className="text-sm leading-relaxed text-gray-400">
                                Democratizes art direction. A single artist can define a style guide (DNA), enabling a whole team to generate consistent assets instantly.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* AI Capabilities */}
            <section className="bg-dark-900/50 p-5 rounded-xl border border-dark-700">
                <h3 className="text-banana-400 font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2">
                    <span className="w-8 h-[1px] bg-banana-500/50"></span>
                    AI Capabilities
                </h3>
                <ul className="space-y-4 text-sm text-gray-400">
                    <li className="flex gap-3">
                        <span className="text-xl flex-none">👁️</span>
                        <div>
                            <strong className="text-white block mb-1">Gemini 3 Pro Vision & Reasoning</strong>
                            We use Gemini to deconstruct artistic techniques—analyzing brushwork, lighting physics, and compositional rules—and codify this abstract "vibe" into a structured, programmable JSON specification.
                        </div>
                    </li>
                    <li className="flex gap-3">
                        <span className="text-xl flex-none">🎨</span>
                        <div>
                            <strong className="text-white block mb-1">High-Fidelity Generation</strong>
                            The system uses the extracted JSON spec to drive the latest image generation models, ensuring the output matches the reference style pixel-perfectly.
                        </div>
                    </li>
                </ul>
            </section>

            {/* Technical Setup */}
            <section>
                <h3 className="text-banana-400 font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2">
                    <span className="w-8 h-[1px] bg-banana-500/50"></span>
                    Technical Setup
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-400">
                    <div className="bg-dark-900 p-3 rounded-lg border border-dark-700">
                        <span className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Tech Stack</span>
                        React 19, TypeScript, Tailwind CSS, Google GenAI SDK (Node/Web).
                    </div>
                    <div className="bg-dark-900 p-3 rounded-lg border border-dark-700">
                        <span className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Architecture</span>
                        Zero-shot style transfer. No model fine-tuning required; learns instantly from context.
                    </div>
                </div>
            </section>

            {/* User Flow */}
            <section>
                <h3 className="text-banana-400 font-bold uppercase tracking-wider text-xs mb-4 flex items-center gap-2">
                    <span className="w-8 h-[1px] bg-banana-500/50"></span>
                    User Flow & Demo
                </h3>
                <ol className="relative border-l border-dark-600 ml-3 space-y-6">
                    <li className="ml-6">
                        <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-banana-500 border border-dark-900"></span>
                        <h4 className="text-white font-bold text-sm">1. Inject DNA</h4>
                        <p className="text-sm text-gray-500 mt-1">Upload reference images. Gemini extracts the style into JSON.</p>
                    </li>
                    <li className="ml-6">
                        <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-dark-600 border border-dark-900"></span>
                        <h4 className="text-white font-bold text-sm">2. Tuning</h4>
                        <p className="text-sm text-gray-500 mt-1">Review the "Style Spec". Tweak texture, palette, or negative prompts.</p>
                    </li>
                    <li className="ml-6">
                        <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-dark-600 border border-dark-900"></span>
                        <h4 className="text-white font-bold text-sm">3. Generate</h4>
                        <p className="text-sm text-gray-500 mt-1">Enter a prompt (e.g., "A cat eating pizza"). The system applies the DNA.</p>
                    </li>
                </ol>
                <div className="mt-6 p-4 bg-gradient-to-r from-banana-500/10 to-transparent border-l-4 border-banana-500 rounded-r-lg text-sm text-gray-300">
                    <span className="text-banana-400 font-bold block mb-1">✨ The "Wow" Moment</span> 
                    The instant transformation of a chaotic visual moodboard into a clean, structured JSON "recipe" that describes the art style better than a human could.
                </div>
            </section>

        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-dark-800/95 backdrop-blur border-t border-dark-700 p-4 flex justify-end z-10">
            <button 
                onClick={onClose}
                className="px-6 py-2 bg-dark-700 hover:bg-dark-600 text-white font-medium rounded-lg transition-colors text-sm border border-dark-600"
            >
                Close
            </button>
        </div>

      </div>
    </div>
  );
};