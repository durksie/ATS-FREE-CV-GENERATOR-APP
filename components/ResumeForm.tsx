import React, { useState } from 'react';
import { ResumeData, Experience, Education, Skill, AiEditExample, JobRoleSuggestions, Project } from '../types';
import { generateSummary, generateExperienceDescription, getJobRoleSuggestions, analyzeEditFeedback } from '../services/geminiService';
import { 
    WandSparklesIcon, 
    Trash2Icon, 
    PlusCircleIcon, 
    UserIcon, 
    FileTextIcon, 
    BriefcaseIcon, 
    GraduationCapIcon, 
    SparklesIcon,
    ChevronDownIcon,
    MailIcon,
    PhoneIcon,
    MapPinIcon,
    LinkedinIcon,
    GlobeIcon,
    LightbulbIcon,
    BookMarkedIcon,
    BuildingIcon,
    LayoutGridIcon
} from './icons';
import { LoadingSpinner } from './LoadingSpinner';
import { SuggestionsModal } from './SuggestionsModal';
import { ResumeUploader } from './ResumeUploader';

interface ResumeFormProps {
  resumeData: ResumeData;
  setResumeData: React.Dispatch<React.SetStateAction<ResumeData>>;
  aiEditExamples: AiEditExample[];
  setAiEditExamples: React.Dispatch<React.SetStateAction<AiEditExample[]>>;
  originalAiContent: Record<string, string>;
  setOriginalAiContent: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onParseSuccess: (data: ResumeData) => void;
}

export const ResumeForm: React.FC<ResumeFormProps> = ({ 
  resumeData, 
  setResumeData,
  aiEditExamples,
  setAiEditExamples,
  originalAiContent,
  setOriginalAiContent,
  onParseSuccess,
}) => {
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  
  const [suggestions, setSuggestions] = useState<{
    isOpen: boolean;
    isLoading: boolean;
    data: JobRoleSuggestions | null;
    error: string | null;
    jobTitle: string;
    purpose?: 'summary' | 'experience' | 'skills';
  }>({
    isOpen: false,
    isLoading: false,
    data: null,
    error: null,
    jobTitle: '',
  });


  const handleChange = <T extends keyof ResumeData>(section: T, value: ResumeData[T]) => {
    setResumeData(prev => ({ ...prev, [section]: value }));
  };

  const handleNestedChange = <T,>(section: keyof ResumeData, index: number, field: keyof T, value: string) => {
    const sectionData = resumeData[section] as T[];
    const updatedSection = [...sectionData];
    updatedSection[index] = { ...updatedSection[index], [field]: value };
    handleChange(section, updatedSection as any);
  };
  
  const addToList = (section: 'experience' | 'education' | 'skills' | 'projects') => {
      let newItem;
      switch (section) {
        case 'experience':
          newItem = { id: Date.now().toString(), jobTitle: '', company: '', location: '', startDate: '', endDate: '', description: '' };
          break;
        case 'education':
          newItem = { id: Date.now().toString(), institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '' };
          break;
        case 'projects':
          newItem = { id: Date.now().toString(), name: '', description: '', technologies: '' };
          break;
        case 'skills':
          newItem = { id: Date.now().toString(), name: '' };
          break;
      }
      handleChange(section, [...resumeData[section], newItem] as any);
  };
  
  const removeFromList = (section: keyof ResumeData, index: number) => {
    const sectionData = resumeData[section] as any[];
    handleChange(section, sectionData.filter((_, i) => i !== index) as any);
  };
  
  const handleGenerateWithAI = async (type: 'summary' | 'experience', index?: number) => {
    const id = type === 'experience' && index !== undefined ? `exp-${index}` : 'summary';
    setLoadingStates(prev => ({ ...prev, [id]: true }));
    try {
      if (type === 'summary') {
        const summary = await generateSummary(resumeData.personalInfo.fullName, resumeData.experience, aiEditExamples);
        handleChange('summary', summary);
        setOriginalAiContent(prev => ({ ...prev, [id]: summary }));
      } else if (type === 'experience' && index !== undefined) {
        const exp = resumeData.experience[index];
        const description = await generateExperienceDescription(exp.jobTitle, exp.company, exp.description, aiEditExamples);
        handleNestedChange<Experience>('experience', index, 'description', description);
        setOriginalAiContent(prev => ({ ...prev, [id]: description }));
      }
    } finally {
      setLoadingStates(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleFeedbackBlur = (id: string, currentValue: string) => {
    const original = originalAiContent[id];
    if (original && original.trim() !== currentValue.trim() && currentValue.trim().length > 10) {
        const newExample: AiEditExample = { original, edit: currentValue };
        setAiEditExamples(prev => [newExample, ...prev].slice(0, 10)); // Keep last 10 examples
        setOriginalAiContent(prev => {
            const newState = { ...prev };
            delete newState[id];
            return newState;
        });
    }
  };

  const handleFetchSuggestions = async (purpose: 'summary' | 'skills' | 'experience', experienceIndex?: number) => {
      let jobTitle = '';
      if (purpose === 'experience' && experienceIndex !== undefined) {
          jobTitle = resumeData.experience[experienceIndex]?.jobTitle;
      } else {
          jobTitle = resumeData.experience[0]?.jobTitle;
      }

      const industry = resumeData.personalInfo.industry;

      if (!jobTitle) {
          alert("Please add a job title in your Work Experience to get relevant suggestions.");
          return;
      }
      
      const titleForSuggestions = industry ? `${jobTitle} in ${industry}` : jobTitle;

      setSuggestions({ isOpen: true, isLoading: true, data: null, error: null, jobTitle: titleForSuggestions, purpose });
      try {
          const result = await getJobRoleSuggestions(jobTitle, industry);
          setSuggestions(prev => ({ ...prev, isLoading: false, data: result }));
      } catch (err) {
          console.error(err);
          const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
          alert(`Error fetching suggestions: ${errorMessage}`);
          setSuggestions({ isOpen: false, isLoading: false, data: null, error: null, jobTitle: '', purpose: undefined });
      }
  };


  return (
    <>
      <ResumeUploader onParseSuccess={onParseSuccess} />
      <div className="space-y-6">
          <Section title="Personal Information" icon={<UserIcon className="w-5 h-5" />} defaultExpanded>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
                  <Input icon={<UserIcon className="w-5 h-5"/>} label="Full Name" value={resumeData.personalInfo.fullName} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, fullName: e.target.value })} placeholder="e.g. Jane Doe" />
                  <Input icon={<MailIcon className="w-5 h-5"/>} label="Email" type="email" value={resumeData.personalInfo.email} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, email: e.target.value })} placeholder="e.g. jane.doe@email.com"/>
                  <Input icon={<PhoneIcon className="w-5 h-5"/>} label="Phone Number" type="tel" value={resumeData.personalInfo.phoneNumber} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, phoneNumber: e.target.value })} placeholder="e.g. (123) 456-7890"/>
                  <Input icon={<MapPinIcon className="w-5 h-5"/>} label="Address" value={resumeData.personalInfo.address} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, address: e.target.value })} placeholder="e.g. San Francisco, CA"/>
                  <Input icon={<BuildingIcon className="w-5 h-5"/>} label="Industry" value={resumeData.personalInfo.industry} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, industry: e.target.value })} placeholder="e.g. Technology, Healthcare"/>
                  <Input icon={<LinkedinIcon className="w-5 h-5"/>} label="LinkedIn Profile URL" value={resumeData.personalInfo.linkedin} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, linkedin: e.target.value })} placeholder="e.g. linkedin.com/in/username"/>
                  <Input icon={<GlobeIcon className="w-5 h-5"/>} label="Personal Website/Portfolio" value={resumeData.personalInfo.website} onChange={e => handleChange('personalInfo', { ...resumeData.personalInfo, website: e.target.value })} placeholder="e.g. yourportfolio.com"/>
              </div>
          </Section>
          
          <Section title="Professional Summary" icon={<FileTextIcon className="w-5 h-5" />} defaultExpanded>
              <TextAreaWithAI
                  label="Summary"
                  value={resumeData.summary}
                  onChange={e => handleChange('summary', e.target.value)}
                  onGenerate={() => handleGenerateWithAI('summary')}
                  loading={loadingStates['summary']}
                  onBlur={e => handleFeedbackBlur('summary', e.target.value)}
                  placeholder="A brief, powerful summary of your career."
                  onSuggest={() => handleFetchSuggestions('summary')}
                  suggestLoading={suggestions.isLoading && suggestions.purpose === 'summary'}
              />
          </Section>

          <Section title="Work Experience" icon={<BriefcaseIcon className="w-5 h-5" />} defaultExpanded>
              <div className="space-y-4">
                  {resumeData.experience.map((exp, index) => (
                      <div key={exp.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg space-y-4 relative bg-white dark:bg-slate-800 shadow-sm">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <Input 
                                label="Job Title" 
                                value={exp.jobTitle} 
                                onChange={e => handleNestedChange<Experience>('experience', index, 'jobTitle', e.target.value)}
                                endAdornment={exp.jobTitle && (
                                  <button
                                    type="button"
                                    onClick={() => handleFetchSuggestions('experience', index)}
                                    disabled={suggestions.isLoading}
                                    className="text-yellow-500 hover:text-yellow-600 disabled:opacity-50"
                                    title="Get content suggestions for this role"
                                  >
                                    {suggestions.isLoading && suggestions.jobTitle.startsWith(exp.jobTitle) ? <LoadingSpinner size="sm" /> : <LightbulbIcon className="w-5 h-5" />}
                                  </button>
                                )}
                              />
                              <Input label="Company" value={exp.company} onChange={e => handleNestedChange<Experience>('experience', index, 'company', e.target.value)} />
                              <Input label="Location" value={exp.location} onChange={e => handleNestedChange<Experience>('experience', index, 'location', e.target.value)} />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Start Date" value={exp.startDate} onChange={e => handleNestedChange<Experience>('experience', index, 'startDate', e.target.value)} placeholder="e.g. 08/2020"/>
                                <Input label="End Date" value={exp.endDate} onChange={e => handleNestedChange<Experience>('experience', index, 'endDate', e.target.value)} placeholder="e.g. Present"/>
                              </div>
                          </div>
                          <TextAreaWithAI
                              label="Description"
                              value={exp.description}
                              onChange={e => handleNestedChange<Experience>('experience', index, 'description', e.target.value)}
                              onGenerate={() => handleGenerateWithAI('experience', index)}
                              loading={loadingStates[`exp-${index}`]}
                              onBlur={e => handleFeedbackBlur(`exp-${index}`, e.target.value)}
                              rows={5}
                              placeholder="Describe your responsibilities and achievements. Use bullet points starting with action verbs."
                          />
                          <button onClick={() => removeFromList('experience', index)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-500">
                            <Trash2Icon className="w-5 h-5"/>
                          </button>
                      </div>
                  ))}
                  <button onClick={() => addToList('experience')} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                      <PlusCircleIcon className="w-5 h-5"/> Add Experience
                  </button>
              </div>
          </Section>
          
          <Section title="Projects" icon={<BookMarkedIcon className="w-5 h-5" />}>
              <div className="space-y-4">
                  {resumeData.projects.map((proj, index) => (
                      <div key={proj.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg space-y-4 relative bg-white dark:bg-slate-800 shadow-sm">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <Input 
                                label="Project Name" 
                                value={proj.name} 
                                onChange={e => handleNestedChange<Project>('projects', index, 'name', e.target.value)}
                              />
                              <Input 
                                label="Technologies Used" 
                                value={proj.technologies} 
                                onChange={e => handleNestedChange<Project>('projects', index, 'technologies', e.target.value)}
                                placeholder="e.g. React, Node.js, Firebase"
                              />
                          </div>
                           <TextAreaWithAI
                              label="Project Description"
                              value={proj.description}
                              onChange={e => handleNestedChange<Project>('projects', index, 'description', e.target.value)}
                              onGenerate={() => { /* AI for projects can be added here */ }}
                              loading={false}
                              rows={4}
                              placeholder="Describe the project, your role, and the outcome."
                          />
                          <button onClick={() => removeFromList('projects', index)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-500">
                            <Trash2Icon className="w-5 h-5"/>
                          </button>
                      </div>
                  ))}
                  <button onClick={() => addToList('projects')} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                      <PlusCircleIcon className="w-5 h-5"/> Add Project
                  </button>
              </div>
          </Section>

          <Section title="Education" icon={<GraduationCapIcon className="w-5 h-5" />} >
              <div className="space-y-4">
                  {resumeData.education.map((edu, index) => (
                      <div key={edu.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg space-y-4 relative bg-white dark:bg-slate-800 shadow-sm">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <Input label="Institution" value={edu.institution} onChange={e => handleNestedChange<Education>('education', index, 'institution', e.target.value)} />
                              <Input label="Degree" value={edu.degree} onChange={e => handleNestedChange<Education>('education', index, 'degree', e.target.value)} />
                              <Input label="Field of Study" value={edu.fieldOfStudy} onChange={e => handleNestedChange<Education>('education', index, 'fieldOfStudy', e.target.value)} />
                              <div className="grid grid-cols-2 gap-2">
                                <Input label="Start Date" value={edu.startDate} onChange={e => handleNestedChange<Education>('education', index, 'startDate', e.target.value)} />
                                <Input label="End Date" value={edu.endDate} onChange={e => handleNestedChange<Education>('education', index, 'endDate', e.target.value)} />
                              </div>
                          </div>
                          <button onClick={() => removeFromList('education', index)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-500">
                            <Trash2Icon className="w-5 h-5"/>
                          </button>
                      </div>
                  ))}
                  <button onClick={() => addToList('education')} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                      <PlusCircleIcon className="w-5 h-5"/> Add Education
                  </button>
              </div>
          </Section>

          <Section title="Skills" icon={<SparklesIcon className="w-5 h-5" />}>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">Add relevant skills separated by commas or add them individually.</p>
              <div className="flex flex-wrap gap-2">
              {resumeData.skills.map((skill, index) => (
                  <div key={skill.id} className="flex items-center gap-2 bg-primary-100 dark:bg-primary-500/20 text-primary-800 dark:text-primary-300 rounded-full px-3 py-1">
                      <input type="text" value={skill.name} onChange={e => handleNestedChange<Skill>('skills', index, 'name', e.target.value)} className="bg-transparent outline-none w-auto min-w-[60px] text-sm"/>
                      <button onClick={() => removeFromList('skills', index)} className="text-primary-500 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-200">
                          &times;
                      </button>
                  </div>
              ))}
              </div>
              <div className="mt-4 flex items-center gap-4">
                <button onClick={() => addToList('skills')} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                    <PlusCircleIcon className="w-5 h-5"/> Add Skill
                </button>
                 <button onClick={() => handleFetchSuggestions('skills')} disabled={suggestions.isLoading} className="flex items-center gap-2 text-sm text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-300 font-medium disabled:opacity-50">
                    {suggestions.isLoading && suggestions.purpose === 'skills' ? <LoadingSpinner size="sm" /> : <LightbulbIcon className="w-5 h-5"/>}
                    Get Skill Suggestions
                </button>
              </div>
          </Section>
      </div>
      <FeedbackHistory examples={aiEditExamples} setExamples={setAiEditExamples} />
      <SuggestionsModal 
        isOpen={suggestions.isOpen}
        onClose={() => setSuggestions({ isOpen: false, isLoading: false, data: null, error: null, jobTitle: '', purpose: undefined })}
        suggestions={suggestions.data}
        jobTitle={suggestions.jobTitle}
        isLoading={suggestions.isLoading}
        purpose={suggestions.purpose}
      />
    </>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode; icon: React.ReactNode; defaultExpanded?: boolean }> = ({ title, children, icon, defaultExpanded = false }) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    return (
        <div className="bg-white dark:bg-slate-800 shadow-sm rounded-lg overflow-hidden transition-all duration-300">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex justify-between items-center p-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                aria-expanded={isExpanded}
            >
                <div className="flex items-center gap-3">
                    <span className="text-primary-600 dark:text-primary-400">{icon}</span>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{title}</h2>
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-slate-500 dark:text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
            <div className={`transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[5000px] visible' : 'max-h-0 invisible'}`}>
                <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                    {children}
                </div>
            </div>
        </div>
    );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    icon?: React.ReactNode;
    endAdornment?: React.ReactNode;
}
const Input: React.FC<InputProps> = ({ label, icon, endAdornment, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{label}</label>
        <div className="relative rounded-lg shadow-sm">
             {icon && <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3"><span className="text-slate-500 dark:text-slate-400 sm:text-sm">{icon}</span></div>}
            <input 
                {...props} 
                className={`block w-full rounded-lg border-0 py-2.5 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-200 ring-1 ring-inset ring-slate-300 dark:ring-slate-600 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm sm:leading-6 transition
                           ${icon ? 'pl-10' : 'px-3'}
                           ${endAdornment ? 'pr-10' : ''}`}
            />
            {endAdornment && <div className="absolute inset-y-0 right-0 flex items-center pr-3">{endAdornment}</div>}
        </div>
    </div>
);

interface TextAreaWithAIProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label: string;
    onGenerate: () => void;
    loading?: boolean;
    onSuggest?: () => void;
    suggestLoading?: boolean;
}
const TextAreaWithAI: React.FC<TextAreaWithAIProps> = ({ label, onGenerate, loading, onSuggest, suggestLoading, ...props }) => (
     <div>
        <div className="flex justify-between items-center mb-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
            <div className="flex items-center gap-4">
                {onSuggest && (
                    <button onClick={onSuggest} disabled={suggestLoading} className="flex items-center gap-1 text-xs text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                        {suggestLoading ? <LoadingSpinner size="sm" /> : <LightbulbIcon className="w-4 h-4" />}
                        {suggestLoading ? '...' : 'Suggestions'}
                    </button>
                )}
                <button onClick={onGenerate} disabled={loading} className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                    {loading ? <LoadingSpinner size="sm" /> : <WandSparklesIcon className="w-4 h-4" />}
                    {loading ? 'Generating...' : 'Generate with AI'}
                </button>
            </div>
        </div>
        <textarea {...props} className="block w-full rounded-lg border-0 px-3 py-2.5 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-200 ring-1 ring-inset ring-slate-300 dark:ring-slate-600 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-primary-500 sm:text-sm sm:leading-6 transition" rows={props.rows || 3}></textarea>
    </div>
);

// --- Feedback History Components ---

interface FeedbackHistoryProps {
  examples: AiEditExample[];
  setExamples: React.Dispatch<React.SetStateAction<AiEditExample[]>>;
}

const FeedbackHistory: React.FC<FeedbackHistoryProps> = ({ examples, setExamples }) => {
  if (examples.length === 0) {
    return null;
  }

  const handleRemove = (index: number) => {
    setExamples(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="mt-8 animate-fade-in">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-4">Your AI Feedback History</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            The AI learns from your edits to better match your style. Here are your recent changes. You can remove any that you don't want the AI to learn from.
        </p>
        <div className="space-y-3">
            {examples.map((example, index) => (
                <FeedbackItem 
                    key={`${example.original.slice(0, 10)}-${index}`}
                    example={example} 
                    onRemove={() => handleRemove(index)} 
                />
            ))}
        </div>
    </div>
  );
};

const FeedbackItem: React.FC<{ example: AiEditExample; onRemove: () => void; }> = ({ example, onRemove }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [analysis, setAnalysis] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAnalyze = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await analyzeEditFeedback(example.original, example.edit);
            setAnalysis(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to analyze.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm transition-all duration-300">
            <div className="p-3 flex justify-between items-center">
                <div className="flex-1 min-w-0">
                     <p className="text-xs text-slate-500 dark:text-slate-400">Your Edit:</p>
                     <p className="text-sm text-slate-800 dark:text-slate-200 truncate font-medium">{example.edit}</p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                     <button onClick={onRemove} className="text-slate-400 hover:text-red-500" title="Remove feedback">
                        <Trash2Icon className="w-4 h-4" />
                    </button>
                    <button onClick={() => setIsExpanded(!isExpanded)} className="text-slate-400 hover:text-primary-600" title="View details">
                        <ChevronDownIcon className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                </div>
            </div>
            {isExpanded && (
                <div className="border-t border-slate-200 dark:border-slate-700 p-3 text-sm animate-fade-in">
                    <h4 className="font-semibold text-slate-600 dark:text-slate-300">Original AI Text:</h4>
                    <p className="text-slate-500 bg-slate-50 dark:bg-slate-700 dark:text-slate-400 p-2 rounded my-1 whitespace-pre-wrap font-mono text-xs">{example.original}</p>
                    <h4 className="font-semibold text-slate-600 dark:text-slate-300 mt-2">Your Revised Text:</h4>
                    <p className="text-slate-800 bg-green-50 dark:bg-green-500/10 dark:text-green-300 p-2 rounded my-1 whitespace-pre-wrap font-mono text-xs">{example.edit}</p>
                    
                    <div className="mt-4">
                        {!analysis && !isLoading && !error && (
                            <button onClick={handleAnalyze} disabled={isLoading} className="flex items-center gap-1 text-xs text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-300 font-medium disabled:opacity-50">
                                {isLoading ? <LoadingSpinner size="sm" /> : <LightbulbIcon className="w-4 h-4" />}
                                Analyze this Edit
                            </button>
                        )}
                        {isLoading && <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><LoadingSpinner size="sm" />Analyzing...</div>}
                        {error && <p className="text-xs text-red-500">{error}</p>}
                        {analysis && (
                            <div className="p-3 bg-yellow-50 dark:bg-yellow-500/10 border-l-4 border-yellow-400 text-yellow-800 dark:text-yellow-300 animate-fade-in">
                                <p className="font-semibold text-xs flex items-center gap-1"><LightbulbIcon className="w-4 h-4" /> Improvement Tip:</p>
                                <p className="mt-1">{analysis}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}