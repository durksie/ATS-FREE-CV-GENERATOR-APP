import React from 'react';
import { DownloadIcon } from './icons';
import { LoadingSpinner } from './LoadingSpinner';

interface ToolbarProps {
    onExportPdf: () => void;
    onExportDocx: () => void;
    onExportHtml: () => void;
    isExportingPdf?: boolean;
    isExportingDocx?: boolean;
    isExportingHtml?: boolean;
}

export const Controls: React.FC<ToolbarProps> = ({ 
    onExportPdf,
    onExportDocx,
    onExportHtml,
    isExportingPdf = false,
    isExportingDocx = false,
    isExportingHtml = false,
}) => {
    const isAnyExporting = isExportingPdf || isExportingDocx || isExportingHtml;
    return (
       <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 z-40 transition-colors duration-300">
           <div className="container mx-auto px-4 lg:px-8 py-3">
               <div className="flex items-center justify-center md:justify-end gap-2">
                    <ExportButton format="PDF" onClick={onExportPdf} isLoading={isExportingPdf} disabled={isAnyExporting} />
                    <ExportButton format="DOCX" onClick={onExportDocx} isLoading={isExportingDocx} disabled={isAnyExporting} />
                    <ExportButton format="HTML" onClick={onExportHtml} isLoading={isExportingHtml} disabled={isAnyExporting} />
               </div>
           </div>
       </div>
    );
};

const ExportButton: React.FC<{
    format: 'PDF' | 'DOCX' | 'HTML', 
    onClick: () => void, 
    isLoading?: boolean, 
    disabled?: boolean
}> = ({ format, onClick, isLoading = false, disabled = false }) => {
    const colorClasses = {
        PDF: 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white',
        DOCX: 'bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white',
        HTML: 'bg-slate-600 hover:bg-slate-700 dark:bg-slate-500 dark:hover:bg-slate-600 text-white',
    };
    
    return (
        <button
            onClick={onClick}
            disabled={isLoading || disabled}
            className={`flex items-center justify-center gap-2 px-3 py-2 border border-transparent text-sm font-semibold rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors disabled:opacity-50 disabled:cursor-wait min-w-[125px] ${colorClasses[format]}`}
        >
            {isLoading ? (
                <>
                    <LoadingSpinner size="sm" />
                    <span>Generating...</span>
                </>
            ) : (
                <>
                    <DownloadIcon className="w-4 h-4"/>
                    <span className="hidden sm:inline">Export as</span> {format}
                </>
            )}
        </button>
    );
};