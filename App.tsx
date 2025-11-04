import React, { useState, useEffect } from 'react';
import { ResumeForm } from './components/ResumeForm';
import { ResumePreview } from './components/ResumePreview';
import { JobMatcher } from './components/JobMatcher';
import { AtsChecker } from './components/AtsChecker';
import { Controls } from './components/Controls';
import { useResumeStore } from './hooks/useResumeStore';
import { TemplateName, AiEditExample, ResumeData, ReorderableSectionName } from './types';
import { TEMPLATES, INITIAL_RESUME_DATA } from './constants';
import { getFromLocalStorage, setInLocalStorage } from './services/localStorageService';
import { exportAsPDF, exportAsDOCX, exportAsHTML } from './services/exportService';
import { RefreshCwIcon, SunIcon, MoonIcon, PaletteIcon } from './components/icons';
import { SectionReorder } from './components/SectionReorder';

type ActiveTab = 'editor' | 'layout' | 'matcher' | 'ats' | 'preview';
type ThemeMode = 'light' | 'dark';

const FEEDBACK_STORAGE_KEY = 'ai-feedback-examples';
const SECTION_ORDER_KEY = 'resume-section-order';
const THEME_MODE_KEY = 'ai-resume-theme-mode';
const THEME_COLOR_KEY = 'ai-resume-theme-color';
const DEFAULT_THEME_COLOR = '#0ea5e9'; // sky-500

// --- Theme Color Utilities ---
const hexToHsl = (hex: string): { h: number, s: number, l: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return null;

    let r = parseInt(result[1], 16) / 255;
    let g = parseInt(result[2], 16) / 255;
    let b = parseInt(result[3], 16) / 255;

    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    return { h: h * 360, s: s * 100, l: l * 100 };
};

const updateCssThemeVariables = (hex: string) => {
    const hsl = hexToHsl(hex);
    if (!hsl) return;

    const shades: Record<string, number> = {
        '50': 95.8, '100': 91.2, '200': 82.1, '300': 72.2,
        '400': 61.4, '500': 54.1, '600': 45.1, '700': 37.9,
        '800': 32.1, '900': 27.2
    };

    const root = document.documentElement;
    for (const [shade, lightness] of Object.entries(shades)) {
        const saturation = shade === '50' ? hsl.s - 5 : shade === '900' ? hsl.s + 5 : hsl.s;
        root.style.setProperty(`--color-primary-${shade}`, `${hsl.h.toFixed(1)} ${Math.max(0, Math.min(100, saturation)).toFixed(1)}% ${lightness.toFixed(1)}%`);
    }
};


function App() {
  const { resumeData, setResumeData, resetResumeData } = useResumeStore();
  const [activeTemplate, setActiveTemplate] = useState<TemplateName>('modern');
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingHtml, setIsExportingHtml] = useState(false);
  
  // Theme state
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getFromLocalStorage(THEME_MODE_KEY, 'light'));
  const [primaryColor, setPrimaryColor] = useState<string>(() => getFromLocalStorage(THEME_COLOR_KEY, DEFAULT_THEME_COLOR));

  const [sectionOrder, setSectionOrder] = useState<ReorderableSectionName[]>(() => 
    getFromLocalStorage<ReorderableSectionName[]>(SECTION_ORDER_KEY, ['summary', 'experience', 'projects', 'education', 'skills'])
  );

  // State for the AI feedback loop
  const [originalAiContent, setOriginalAiContent] = useState<Record<string, string>>({});
  const [aiEditExamples, setAiEditExamples] = useState<AiEditExample[]>(() =>
    getFromLocalStorage(FEEDBACK_STORAGE_KEY, [])
  );

  useEffect(() => {
    setInLocalStorage(FEEDBACK_STORAGE_KEY, aiEditExamples);
  }, [aiEditExamples]);
  
  useEffect(() => {
    setInLocalStorage(SECTION_ORDER_KEY, sectionOrder);
  }, [sectionOrder]);
  
  useEffect(() => {
    setInLocalStorage(THEME_MODE_KEY, themeMode);
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(themeMode);
  }, [themeMode]);

  useEffect(() => {
    setInLocalStorage(THEME_COLOR_KEY, primaryColor);
    updateCssThemeVariables(primaryColor);
  }, [primaryColor]);


  const handleClearForm = () => {
    if (window.confirm('Are you sure you want to clear all fields in the editor? This will reset your current resume progress.')) {
      resetResumeData();
    }
  };

  const handleParseSuccess = (parsedData: Partial<ResumeData>) => {
      const fullParsedData = { ...INITIAL_RESUME_DATA, ...parsedData };
      
      const dataWithIds: ResumeData = {
        ...fullParsedData,
        experience: fullParsedData.experience?.map(e => ({ ...e, id: `${Date.now()}-${Math.random()}` })) || [],
        education: fullParsedData.education?.map(e => ({ ...e, id: `${Date.now()}-${Math.random()}` })) || [],
        skills: fullParsedData.skills?.map(s => ({ ...s, name: s.name || '', id: `${Date.now()}-${Math.random()}` })) || [],
        projects: fullParsedData.projects?.map(p => ({ ...p, id: `${Date.now()}-${Math.random()}` })) || [],
      };
      
      setResumeData(dataWithIds);
  };
  
  const handleAtsImprovement = (improvedData: ResumeData) => {
    if (improvedData && improvedData.personalInfo && Array.isArray(improvedData.experience)) {
      setResumeData(improvedData);
    } else {
        console.error("Received malformed data from ATS improvement AI.", improvedData);
        alert("The AI returned an invalid data structure. The resume could not be updated.");
    }
  };


  const getFileName = () => `Resume_${resumeData.personalInfo.fullName.replace(/\s+/g, '_') || 'export'}_${activeTemplate}`;

  const handlePdfExport = async () => {
    setIsExportingPdf(true);
    try {
      await exportAsPDF(getFileName());
    } catch (error) {
      console.error("PDF export failed:", error);
      alert(error instanceof Error ? error.message : 'PDF generation failed. Please check your browser console for more details.');
    } finally {
      setIsExportingPdf(false);
    }
  };
  
  const handleDocxExport = async () => {
    setIsExportingDocx(true);
    try {
      // NOTE: The DOCX export uses a fixed color map and won't reflect the custom theme color.
      // This is a limitation of the current DOCX generation logic.
      const docxColor = TEMPLATES[activeTemplate]?.primaryColor || 'text-slate-800';
      await exportAsDOCX(resumeData, getFileName(), activeTemplate, docxColor);
    } catch (error) {
      console.error("DOCX export failed:", error);
      alert('DOCX generation failed. Please try again.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleHtmlExport = () => {
    setIsExportingHtml(true);
    try {
      exportAsHTML(getFileName());
    } catch (error) {
       console.error("HTML export failed:", error);
       alert(error instanceof Error ? error.message : 'HTML generation failed. Please try again.');
    } finally {
      setIsExportingHtml(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 flex flex-col transition-colors duration-300">
      <Header
        onSelectTemplate={() => setIsTemplateModalOpen(true)}
        onClearForm={handleClearForm}
        themeMode={themeMode}
        setThemeMode={setThemeMode}
        primaryColor={primaryColor}
        setPrimaryColor={setPrimaryColor}
      />
      <main className="flex-grow container mx-auto p-4 lg:p-8 w-full overflow-hidden">
        <div className="flex flex-col lg:flex-row gap-8 h-full">
          
          <div className="lg:w-2/5 xl:w-1/3 flex flex-col">
            <TabButtons activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="flex-grow overflow-y-auto pr-2 -mr-2 pb-24 lg:pb-8">
              <div className={activeTab === 'editor' ? 'block' : 'hidden'}>
                <ResumeForm 
                  resumeData={resumeData} 
                  setResumeData={setResumeData}
                  aiEditExamples={aiEditExamples}
                  setAiEditExamples={setAiEditExamples}
                  originalAiContent={originalAiContent}
                  setOriginalAiContent={setOriginalAiContent}
                  onParseSuccess={handleParseSuccess}
                />
              </div>
              <div className={activeTab === 'layout' ? 'block' : 'hidden'}>
                <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm">
                    <h2 className="text-xl font-semibold mb-4 text-slate-700 dark:text-slate-200">Section Layout</h2>
                    <SectionReorder order={sectionOrder} setOrder={setSectionOrder} />
                </div>
              </div>
              <div className={activeTab === 'matcher' ? 'block' : 'hidden'}>
                <JobMatcher resumeData={resumeData} />
              </div>
              <div className={activeTab === 'ats' ? 'block' : 'hidden'}>
                <AtsChecker resumeData={resumeData} onImprovementSuccess={handleAtsImprovement} />
              </div>
               <div className={`lg:hidden ${activeTab === 'preview' ? 'block' : 'hidden'}`}>
                <ResumePreview 
                  id="resume-preview-mobile"
                  resumeData={resumeData} 
                  template={activeTemplate} 
                  color="text-primary-700" // Preview color is now driven by theme
                  sectionOrder={sectionOrder}
                />
              </div>
            </div>
          </div>

          <div className="hidden lg:block lg:w-3/5 xl:w-2/3">
            <div className="sticky top-8">
              <ResumePreview 
                id="resume-preview-main"
                resumeData={resumeData} 
                template={activeTemplate} 
                color="text-primary-700" // Preview color is now driven by theme
                sectionOrder={sectionOrder}
              />
            </div>
          </div>
          
        </div>
      </main>

      <Controls 
        onExportPdf={handlePdfExport}
        onExportDocx={handleDocxExport}
        onExportHtml={handleHtmlExport}
        isExportingPdf={isExportingPdf}
        isExportingDocx={isExportingDocx}
        isExportingHtml={isExportingHtml}
      />

      <TemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        activeTemplate={activeTemplate}
        setActiveTemplate={setActiveTemplate}
      />
    </div>
  );
}

// --- Sub-components for UI structure ---

interface HeaderProps {
  onSelectTemplate: () => void;
  onClearForm: () => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  primaryColor: string;
  setPrimaryColor: (color: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onSelectTemplate, onClearForm, themeMode, setThemeMode, primaryColor, setPrimaryColor }) => (
  <header className="bg-white dark:bg-slate-800 shadow-sm sticky top-0 z-50 transition-colors duration-300">
    <div className="container mx-auto px-4 lg:px-8 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <svg xmlns="http://www.w.org/2000/svg" className="h-8 w-8 text-primary-600" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h.5a1.5 1.5 0 011.5 1.5v1.25a1 1 0 001 1h.25a1.5 1.5 0 010 3h-.25a1 1 0 00-1 1v1.25a1.5 1.5 0 01-1.5 1.5h-.5a1 1 0 00-1 1v.5a1.5 1.5 0 01-3 0v-.5a1 1 0 00-1-1h-.5a1.5 1.5 0 01-1.5-1.5v-1.25a1 1 0 00-1-1h-.25a1.5 1.5 0 010-3h.25a1 1 0 001-1V6.5A1.5 1.5 0 015.5 5h.5a1 1 0 001-1v-.5z" />
        </svg>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">AI Resume Builder</h1>
      </div>
      <div className="flex items-center gap-4">
        <ThemeSwitcher 
            themeMode={themeMode} 
            setThemeMode={setThemeMode} 
            primaryColor={primaryColor}
            setPrimaryColor={setPrimaryColor}
        />
        <button onClick={onSelectTemplate} className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Templates</button>
        <button onClick={onClearForm} title="Clear All Fields" className="text-slate-500 hover:text-red-600 dark:hover:text-red-500 transition-colors"><RefreshCwIcon className="w-5 h-5"/></button>
      </div>
    </div>
  </header>
);

const ThemeSwitcher: React.FC<Omit<HeaderProps, 'onSelectTemplate' | 'onClearForm'>> = ({ themeMode, setThemeMode, primaryColor, setPrimaryColor }) => {
    return (
        <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-700 p-1 rounded-full">
            <button
                onClick={() => setThemeMode(themeMode === 'light' ? 'dark' : 'light')}
                className="p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                title={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} mode`}
            >
                {themeMode === 'light' ? <MoonIcon className="w-5 h-5" /> : <SunIcon className="w-5 h-5" />}
            </button>
            <div className="relative">
                <label htmlFor="theme-color-picker" className="p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors cursor-pointer block" title="Choose theme color">
                    <PaletteIcon className="w-5 h-5" style={{ color: primaryColor }} />
                </label>
                <input 
                    id="theme-color-picker"
                    type="color" 
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                />
            </div>
        </div>
    );
};


const TemplateModal: React.FC<{ isOpen: boolean; onClose: () => void; activeTemplate: TemplateName; setActiveTemplate: (t: TemplateName) => void; }> = ({ isOpen, onClose, activeTemplate, setActiveTemplate }) => {
    if (!isOpen) return null;

    const handleSelect = (template: TemplateName) => {
        setActiveTemplate(template);
        onClose();
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl p-6" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-center mb-6 text-slate-800 dark:text-slate-200">Choose a Template</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {Object.values(TEMPLATES).map(template => (
                        <TemplateThumbnail
                            key={template.name}
                            name={template.name}
                            label={template.label}
                            isActive={activeTemplate === template.name}
                            onClick={() => handleSelect(template.name)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

const TemplateThumbnail: React.FC<{ name: TemplateName, label: string, isActive: boolean, onClick: () => void }> = ({ name, label, isActive, onClick }) => {
    const activeClasses = 'border-primary-500 ring-2 ring-primary-500';
    const inactiveClasses = 'border-slate-300 dark:border-slate-600 hover:border-primary-400';
    return (
        <button onClick={onClick} className="text-center group">
            <div className={`w-full h-40 rounded-lg border-2 p-1 transition-all ${isActive ? activeClasses : inactiveClasses}`}>
                 <div className={`w-full h-full bg-white border border-slate-200 rounded-sm p-2 flex gap-2 ${name === 'classic' ? 'flex-col' : ''}`}>
                    {name === 'classic' && <><div className="h-4 w-1/2 mx-auto bg-slate-300 rounded-sm" /><div className="h-2 w-full bg-slate-200 rounded-sm" /><div className="h-10 w-full bg-slate-200 rounded-sm" /></>}
                    {name === 'modern' && <><div className="w-1/3 h-full bg-slate-200 rounded-sm" /><div className="w-2/3 h-full bg-slate-300 rounded-sm" /></>}
                    {name === 'creative' && <><div className="w-1/3 h-full bg-slate-400 rounded-sm flex justify-center items-start pt-3"><div className="w-8 h-8 rounded-full bg-white" /></div><div className="w-2/3 h-full bg-slate-200 rounded-sm" /></>}
                 </div>
            </div>
            <p className={`mt-2 text-sm font-semibold ${isActive ? 'text-primary-600' : 'text-slate-600 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400'}`}>{label}</p>
        </button>
    )
};

const TabButtons: React.FC<{activeTab: ActiveTab, setActiveTab: (tab: ActiveTab) => void}> = ({ activeTab, setActiveTab}) => (
    <div className="flex border-b border-slate-200 dark:border-slate-700 mb-4 shrink-0 overflow-x-auto">
        <TabButton title="Editor" isActive={activeTab === 'editor'} onClick={() => setActiveTab('editor')} />
        <TabButton title="Layout" isActive={activeTab === 'layout'} onClick={() => setActiveTab('layout')} />
        <TabButton title="Job Matcher" isActive={activeTab === 'matcher'} onClick={() => setActiveTab('matcher')} />
        <TabButton title="ATS Check" isActive={activeTab === 'ats'} onClick={() => setActiveTab('ats')} />
        <TabButton title="Preview" isActive={activeTab === 'preview'} onClick={() => setActiveTab('preview')} className="lg:hidden" />
    </div>
);

const TabButton: React.FC<{title: string, isActive: boolean, onClick:() => void, className?: string}> = ({ title, isActive, onClick, className = '' }) => (
    <button 
        onClick={onClick}
        className={`px-4 py-3 text-sm font-semibold border-b-2 text-center transition-colors duration-200 whitespace-nowrap ${isActive ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'} ${className}`}
    >
        {title}
    </button>
);

export default App;