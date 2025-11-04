

export interface PersonalInfo {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  linkedin: string;
  website: string;
  industry: string;
}

export interface Experience {
  id: string;
  jobTitle: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
}

export interface Skill {
  id: string;
  name: string;
}

export interface Project {
    id: string;
    name: string;
    description: string;
    technologies: string;
}

export interface ResumeData {
  personalInfo: PersonalInfo;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: Skill[];
  projects: Project[];
}

export type TemplateName = 'classic' | 'modern' | 'creative';

export type ReorderableSectionName = 'summary' | 'experience' | 'projects' | 'education' | 'skills';

export interface Template {
  name: TemplateName;
  label: string;
  primaryColor: string;
}

export interface JobAnalysisResult {
  jobFitScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  improvements: string[];
  summary: string;
}

export interface AiEditExample {
  original: string;
  edit: string;
}

export interface JobRoleSuggestions {
  responsibilities: string[];
  skills: string[];
  actionVerbs: string[];
}

export interface AtsAnalysisResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}