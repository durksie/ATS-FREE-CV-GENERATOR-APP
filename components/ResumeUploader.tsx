
import React, { useState, useCallback } from 'react';
import { extractTextFromFile } from '../services/fileParserService';
import { parseResumeFromFileContent } from '../services/geminiService';
import { ResumeData, Skill } from '../types';
import { UploadCloudIcon, CheckCircle2Icon, AlertTriangleIcon } from './icons';
import { LoadingSpinner } from './LoadingSpinner';

interface ResumeUploaderProps {
    onParseSuccess: (data: ResumeData) => void;
}

type UploadStatus = 'idle' | 'reading' | 'parsing' | 'confirming' | 'success' | 'error';
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.doc', '.txt', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tiff'];

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({ onParseSuccess }) => {
    const [status, setStatus] = useState<UploadStatus>('idle');
    const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [parsedDataForConfirmation, setParsedDataForConfirmation] = useState<Partial<ResumeData> | null>(null);

    const resetState = () => {
        setStatus('idle');
        setProgress(0);
        setStatusText('');
        setError(null);
        setSuccessMessage(null);
        setParsedDataForConfirmation(null);
    };

    const handleFile = useCallback(async (file: File) => {
        resetState();

        if (!file) return;

        const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!ACCEPTED_EXTENSIONS.includes(fileExtension)) {
            setError(`Invalid file type. Please upload one of: ${ACCEPTED_EXTENSIONS.join(', ')}`);
            setStatus('error');
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setError('File is too large. Maximum size is 20MB.');
            setStatus('error');
            return;
        }

        try {
            setStatus('reading');
            setStatusText('Reading file...');
            setProgress(0);

            const onUploadProgress = (p: number) => {
                setProgress(p);
                setStatusText(`Extracting text from image (OCR)... ${p}%`);
            };

            const textContent = await extractTextFromFile(file, onUploadProgress);

            if (!textContent || textContent.trim().length < 50) {
                throw new Error("Could not extract enough text from the file. It might be empty, corrupted, or an image-based file with unreadable text.");
            }

            setStatus('parsing');
            setStatusText('AI is analyzing the content...');
            setProgress(0);

            const parsedData = await parseResumeFromFileContent(textContent);
            setParsedDataForConfirmation(parsedData);
            setStatus('confirming');
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Parsing failed: ${errorMessage}`);
            setStatus('error');
        }
    }, []);

    const handleConfirmParse = () => {
        if (parsedDataForConfirmation) {
            onParseSuccess(parsedDataForConfirmation as ResumeData);
            setStatus('success');
            setSuccessMessage('Successfully parsed and prefilled your details. Please review and edit as needed.');
            setParsedDataForConfirmation(null);
        }
    };

    const handleCancelParse = () => {
        setStatus('idle');
        setParsedDataForConfirmation(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            handleFile(e.target.files[0]);
        }
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files?.[0]) {
            handleFile(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };
    
    const isLoading = status === 'reading' || status === 'parsing';

    return (
        <div className="mb-6">
            <div
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className={`relative block w-full rounded-lg border-2 border-dashed p-6 text-center transition-colors duration-200 ${isDragging ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-slate-300 dark:border-slate-600 hover:border-primary-400 dark:hover:border-primary-500'}`}
            >
                <input type="file" id="resume-upload" className="sr-only" accept={ACCEPTED_EXTENSIONS.join(',')} onChange={handleFileChange} disabled={isLoading} />
                <label htmlFor="resume-upload" className={isLoading ? 'cursor-wait' : 'cursor-pointer'}>
                    <UploadCloudIcon className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500" />
                    <span className="mt-2 block text-sm font-semibold text-primary-600 dark:text-primary-400">
                        Upload & Parse CV
                    </span>
                    <p className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                        PDF, DOCX, TXT, PNG, JPG, GIF, TIFF (max 20MB)
                    </p>
                </label>
            </div>
            
            {isLoading && (
                <div className="mt-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400 mb-2">
                        <LoadingSpinner />
                        <span>{statusText}</span>
                    </div>
                    {status === 'reading' && progress > 0 && (
                        <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700 mt-2">
                            <div className="bg-primary-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                        </div>
                    )}
                </div>
            )}
            
            {status === 'error' && error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 rounded-md border border-red-200 dark:border-red-500/30 flex items-center gap-3 animate-fade-in">
                    <AlertTriangleIcon className="w-5 h-5"/>
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {status === 'success' && successMessage && (
                <div className="mt-4 p-3 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-300 rounded-md border border-green-200 dark:border-green-500/30 flex items-center gap-3 animate-fade-in">
                    <CheckCircle2Icon className="w-5 h-5"/>
                    <p className="text-sm">{successMessage}</p>
                </div>
            )}

            <ParseConfirmationModal
                isOpen={status === 'confirming'}
                onClose={handleCancelParse}
                onConfirm={handleConfirmParse}
                parsedData={parsedDataForConfirmation}
            />
        </div>
    );
};


// --- Confirmation Modal Component ---
interface ParseConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    parsedData: Partial<ResumeData> | null;
}

const ParseConfirmationModal: React.FC<ParseConfirmationModalProps> = ({ isOpen, onClose, onConfirm, parsedData }) => {
    if (!isOpen || !parsedData) return null;

    const { personalInfo, experience, skills } = parsedData;
    const hasData = personalInfo?.fullName || experience?.[0]?.jobTitle || (skills && skills.length > 0);

    return (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-[60] flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Confirm Resume Import</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">We've extracted the following details. Do you want to replace the current content in the editor?</p>
                </div>
                <div className="p-6 max-h-[50vh] overflow-y-auto">
                    <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Extracted Data Preview:</h3>
                    {hasData ? (
                        <div className="space-y-3 text-sm bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                            {personalInfo?.fullName && <p><strong className="text-slate-600 dark:text-slate-300">Name:</strong> {personalInfo.fullName}</p>}
                            {personalInfo?.email && <p><strong className="text-slate-600 dark:text-slate-300">Email:</strong> {personalInfo.email}</p>}
                            {experience?.[0]?.jobTitle && <p><strong className="text-slate-600 dark:text-slate-300">Latest Role:</strong> {experience[0].jobTitle} at {experience[0].company}</p>}
                            {skills && skills.length > 0 && (
                                <div>
                                    <strong className="text-slate-600 dark:text-slate-300">Skills:</strong>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {skills.slice(0, 10).map((skill: Skill, i) => skill.name && (
                                            <span key={i} className="bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-medium px-2.5 py-1 rounded-full">{skill.name}</span>
                                        ))}
                                        {skills.length > 10 && <span className="text-xs text-slate-500 self-center">...and {skills.length - 10} more.</span>}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500 dark:text-slate-400 italic">Could not find significant data to preview. The document might be empty or in an unusual format.</p>
                    )}
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3 rounded-b-xl">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md shadow-sm hover:bg-slate-50 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600 dark:hover:bg-slate-600">Cancel</button>
                    <button onClick={onConfirm} className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md shadow-sm hover:bg-primary-700">Yes, Replace Content</button>
                </div>
            </div>
        </div>
    );
};
