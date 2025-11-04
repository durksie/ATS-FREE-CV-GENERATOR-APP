import React, { useState } from 'react';
import { JobRoleSuggestions } from '../types';
import { LightbulbIcon, SparklesIcon } from './icons';
import { LoadingSpinner } from './LoadingSpinner';

interface SuggestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestions: JobRoleSuggestions | null;
  jobTitle: string;
  isLoading: boolean;
  purpose?: 'summary' | 'experience' | 'skills';
}

const SuggestionItem: React.FC<{ text: string }> = ({ text }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <li 
      className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-700 p-2 rounded border border-slate-200 dark:border-slate-600 flex justify-between items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-600"
      onClick={handleCopy}
    >
      <span>{text}</span>
      <button className="text-xs font-semibold text-primary-600 dark:text-primary-400 w-12 text-right">
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </li>
  );
};


export const SuggestionsModal: React.FC<SuggestionsModalProps> = ({ isOpen, onClose, suggestions, jobTitle, isLoading, purpose = 'experience' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Content Suggestions</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">For role: <span className="font-semibold">{jobTitle}</span></p>
                </div>
                <button onClick={onClose} className="text-2xl text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">&times;</button>
            </div>
        </div>
        
        <div className="p-6">
            {isLoading ? (
                <div className="flex flex-col items-center justify-center p-8 gap-4">
                    <LoadingSpinner size="lg" />
                    <p className="text-slate-500 dark:text-slate-400">Fetching AI suggestions...</p>
                </div>
            ) : suggestions ? (
                <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2 -mr-2">
                    {purpose === 'summary' &&
                        <SuggestionCategory title="Summary Ideas" items={suggestions.responsibilities} icon={<LightbulbIcon className="w-5 h-5 text-yellow-500"/>} />
                    }
                    {purpose === 'skills' &&
                        <SuggestionCategory title="Relevant Skills" items={suggestions.skills} icon={<SparklesIcon className="w-5 h-5 text-blue-500"/>} />
                    }
                    {purpose === 'experience' &&
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <SuggestionCategory title="Key Responsibilities" items={suggestions.responsibilities} icon={<LightbulbIcon className="w-5 h-5 text-yellow-500"/>} />
                            <div className="space-y-6">
                                <SuggestionCategory title="Relevant Skills" items={suggestions.skills} icon={<SparklesIcon className="w-5 h-5 text-blue-500"/>} />
                                <SuggestionCategory title="Action Verbs" items={suggestions.actionVerbs} icon={<SparklesIcon className="w-5 h-5 text-green-500"/>} />
                            </div>
                        </div>
                    }
                </div>
            ) : (
                <div className="text-center p-8">
                    <p className="text-slate-500 dark:text-slate-400">No suggestions available.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

const SuggestionCategory: React.FC<{ title: string; items: string[]; icon: React.ReactNode }> = ({ title, items, icon }) => (
  <div>
    <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
      {icon} {title}
    </h3>
    {items.length > 0 ? (
      <ul className="space-y-2">
        {items.map((item, index) => <SuggestionItem key={index} text={item} />)}
      </ul>
    ) : (
      <p className="text-sm text-slate-500 dark:text-slate-400 italic">No suggestions found.</p>
    )}
  </div>
);