
import React from 'react';
import { X, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface GeminiPanelProps {
  content: string | null;
  onClose: () => void;
}

export const GeminiPanel: React.FC<GeminiPanelProps> = ({ content, onClose }) => {
  if (!content) return null;

  return (
    <div className="absolute top-4 right-4 w-96 bg-gray-900/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl p-6 text-gray-100 transform transition-all animate-fade-in-up">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2 text-pink-400">
          <Sparkles size={20} />
          <h2 className="font-bold text-lg">Physics Explanation</h2>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>
      <div className="prose prose-invert prose-sm max-h-[60vh] overflow-y-auto custom-scrollbar">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    </div>
  );
};
