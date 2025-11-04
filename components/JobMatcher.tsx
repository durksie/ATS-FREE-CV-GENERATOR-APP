import React, { useState } from 'react';
import { ResumeData, JobAnalysisResult } from '../types';
import { analyzeJobDescription } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';
import { CheckCircle2Icon, XCircleIcon, LightbulbIcon } from './icons';

interface JobMatcherProps {
    resumeData: ResumeData;
}

export const JobMatcher: React.FC<JobMatcherProps> = ({ resumeData }) => {
    const [jobDescription, setJobDescription] = useState('');
    const [analysisResult, setAnalysisResult] = useState<JobAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleAnalyze = async () => {
        if (!jobDescription.trim()) {
            setError('Please paste a job description first.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);
        try {
            const result = await analyzeJobDescription(resumeData, jobDescription);
            setAnalysisResult(result);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm">
            <h2 className="text-xl font-semibold mb-4 text-slate-700 dark:text-slate-200">Job Description Matcher</h2>
            <div className="space-y-4">
                <div>
                    <label htmlFor="job-description" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Paste Job Description Here
                    </label>
                    <textarea
                        id="job-description"
                        rows={8}
                        className="block w-full rounded-lg border-0 px-3 py-2.5 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-200 ring-1 ring-inset ring-slate-300 dark:ring-slate-600 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm sm:leading-6 transition"
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste the full job description to get feedback..."
                    />
                </div>
                <button
                    onClick={handleAnalyze}
                    disabled={isLoading}
                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-primary-300"
                >
                    {isLoading ? <LoadingSpinner size="sm" /> : 'Analyze & Get Recommendations'}
                </button>
                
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
                
                {analysisResult && <AnalysisReport result={analysisResult} />}

            </div>
        </div>
    );
};

const AnalysisReport: React.FC<{ result: JobAnalysisResult }> = ({ result }) => (
    <div className="mt-4 p-4 bg-white dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 space-y-6 animate-fade-in">
        <ScoreDisplay score={result.jobFitScore} />

        <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Summary</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">{result.summary}</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkillList title="Matching Skills" skills={result.matchingSkills} icon={<CheckCircle2Icon className="w-5 h-5 text-green-500"/>} />
            <SkillList title="Missing Skills" skills={result.missingSkills} icon={<XCircleIcon className="w-5 h-5 text-red-500"/>} />
        </div>

        <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2">
                <LightbulbIcon className="w-5 h-5 text-yellow-500"/>
                Recommended Improvements
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-400">
                {result.improvements.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
        </div>
    </div>
);

const ScoreDisplay: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = () => {
        if (score >= 75) return 'text-green-600 dark:text-green-400';
        if (score >= 50) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-red-600 dark:text-red-400';
    };
    return (
        <div className="text-center">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Job Fit Score</h3>
            <p className={`text-6xl font-bold ${getScoreColor()}`}>{score}<span className="text-3xl text-slate-400 dark:text-slate-500">/100</span></p>
        </div>
    );
};

const SkillList: React.FC<{title: string; skills: string[]; icon: React.ReactNode}> = ({ title, skills, icon }) => (
    <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
        <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-2">
            {icon} {title}
        </h4>
        {skills.length > 0 ? (
            <ul className="space-y-1">
                {skills.map((skill, index) => (
                    <li key={index} className="text-sm text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 p-1.5 rounded border border-slate-200 dark:border-slate-600">{skill}</li>
                ))}
            </ul>
        ) : (
             <p className="text-sm text-slate-500 dark:text-slate-400 italic">No specific items identified.</p>
        )}
    </div>
);