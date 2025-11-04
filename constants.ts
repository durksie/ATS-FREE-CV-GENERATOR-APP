
import { ResumeData, Template, TemplateName } from './types';

export const TEMPLATES: Record<TemplateName, Template> = {
  classic: {
    name: 'classic',
    label: 'Classic',
    primaryColor: 'text-slate-800',
  },
  modern: {
    name: 'modern',
    label: 'Modern',
    primaryColor: 'text-primary-700',
  },
  creative: {
    name: 'creative',
    label: 'Creative',
    primaryColor: 'text-purple-700',
  },
};

export const INITIAL_RESUME_DATA: ResumeData = {
  personalInfo: {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    linkedin: '',
    website: '',
    industry: '',
  },
  summary: '',
  experience: [],
  education: [],
  skills: [],
  projects: [],
};