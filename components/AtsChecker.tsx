import React, { useState } from 'react';
import { ResumeData, AtsAnalysisResult } from '../types';
import { checkAtsCompatibility, improveResumeForAts } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';
import { ShieldCheckIcon, AlertTriangleIcon, CheckCircle2Icon, XCircleIcon, LightbulbIcon, WandSparklesIcon } from './icons';

interface AtsCheckerProps {
    resumeData: ResumeData;
    onImprovementSuccess: (improvedData: ResumeData) => void;
}

export const AtsChecker: React.FC<AtsCheckerProps> = ({ resumeData, onImprovementSuccess }) => {
    const [analysisResult, setAnalysisResult] = useState<AtsAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isImproving, setIsImproving] = useState(false);
    const [improvementSuccess, setImprovementSuccess] = useState<string | null>(null);


    const handleAnalyze = async () => {
        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);
        setImprovementSuccess(null);
        try {
            const result = await checkAtsCompatibility(resumeData);
            setAnalysisResult(result);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleAutoImprove = async () => {
        if (!analysisResult) return;
        setIsImproving(true);
        setError(null);
        setImprovementSuccess(null);
        try {
            const improvedData = await improveResumeForAts(resumeData, analysisResult);
            onImprovementSuccess(improvedData);
            setImprovementSuccess('Your resume has been automatically improved! Review the changes in the editor.');
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during improvement.');
        } finally {
            setIsImproving(false);
        }
    };

    const hasContent = resumeData.summary.trim() !== '' || resumeData.experience.length > 0;

    return (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm">
            <h2 className="text-xl font-semibold mb-4 text-slate-700 dark:text-slate-200">ATS Compatibility Check</h2>
            <div className="space-y-4">
                 <p className="text-sm text-slate-600 dark:text-slate-400">
                    Check how well your resume is optimized for Applicant Tracking Systems (ATS). This tool analyzes your resume's content for keywords, formatting, and common ATS pitfalls.
                </p>
                <button
                    onClick={handleAnalyze}
                    disabled={isLoading || !hasContent}
                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-primary-300 disabled:cursor-not-allowed"
                >
                    {isLoading ? <LoadingSpinner size="sm" /> : <ShieldCheckIcon className="w-5 h-5 mr-2" />}
                    {isLoading ? 'Analyzing Resume...' : 'Run ATS Check'}
                </button>
                
                {!hasContent && (
                    <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 rounded-md border border-yellow-200 dark:border-yellow-500/30 flex items-center gap-3">
                        <AlertTriangleIcon className="w-5 h-5"/>
                        <p className="text-sm">Please add some content to your resume before running the check.</p>
                    </div>
                )}

                {isLoading && (
                    <div className="flex justify-center items-center p-8">
                        <LoadingSpinner size="lg" />
                    </div>
                )}

                {error && (
                    <div className="mt-4 p-4 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 rounded-md border border-red-200 dark:border-red-500/30">
                        <h3 className="font-semibold">Analysis Failed</h3>
                        <p className="text-sm">{error}</p>
                    </div>
                )}
                
                {analysisResult && <AtsReport result={analysisResult} onAutoImprove={handleAutoImprove} isImproving={isImproving} />}
                
                {improvementSuccess && (
                    <div className="mt-4 p-3 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-300 rounded-md border border-green-200 dark:border-green-500/30 flex items-center gap-3 animate-fade-in">
                        <CheckCircle2Icon className="w-5 h-5"/>
                        <p className="text-sm">{improvementSuccess}</p>
                    </div>
                )}

            </div>
        </div>
    );
};

interface AtsReportProps {
    result: AtsAnalysisResult;
    onAutoImprove: () => void;
    isImproving: boolean;
}

const AtsReport: React.FC<AtsReportProps> = ({ result, onAutoImprove, isImproving }) => (
    <div className="mt-4 p-4 bg-white dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 space-y-6 animate-fade-in">
        <ScoreDisplay score={result.score} />
        
        <div className="text-center">
            <button
                onClick={onAutoImprove}
                disabled={isImproving}
                className="inline-flex justify-center items-center gap-2 px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-primary-500 to-purple-600 hover:from-primary-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-wait"
            >
                {isImproving ? <LoadingSpinner size="sm" /> : <WandSparklesIcon className="w-5 h-5" />}
                {isImproving ? 'Improving...' : 'Auto-Improve My Resume'}
            </button>
             <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Let AI rewrite your resume based on this feedback.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AtsPointList title="Strengths" items={result.strengths} icon={<CheckCircle2Icon className="w-5 h-5 text-green-500"/>} />
            <AtsPointList title="Weaknesses" items={result.weaknesses} icon={<XCircleIcon className="w-5 h-5 text-red-500"/>} />
        </div>

        <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2">
                <LightbulbIcon className="w-5 h-5 text-yellow-500"/>
                Actionable Suggestions
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-400">
                {result.suggestions.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
        </div>
    </div>
);

const ScoreDisplay: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = () => {
        if (score >= 85) return 'text-green-600 dark:text-green-400';
        if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-red-600 dark:text-red-400';
    };
    return (
        <div className="text-center">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">ATS Compatibility Score</h3>
            <p className={`text-6xl font-bold ${getScoreColor()}`}>{score}<span className="text-3xl text-slate-400 dark:text-slate-500">/100</span></p>
        </div>
    );
};

const AtsPointList: React.FC<{title: string; items: string[]; icon: React.ReactNode}> = ({ title, items, icon }) => (
    <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
        <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-2">
            {icon} {title}
        </h4>
        {items.length > 0 ? (
            <ul className="space-y-1">
                {items.map((item, index) => (
                    <li key={index} className="text-sm text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 p-1.5 rounded border border-slate-200 dark:border-slate-600">{item}</li>
                ))}
            </ul>
        ) : (
             <p className="text-sm text-slate-500 dark:text-slate-400 italic">No specific items identified.</p>
        )}
    </div>
);