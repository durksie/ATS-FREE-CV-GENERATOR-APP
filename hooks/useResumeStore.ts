
import { useState, useEffect, useCallback } from 'react';
import { ResumeData } from '../types';
import { getFromLocalStorage, setInLocalStorage } from '../services/localStorageService';
import { INITIAL_RESUME_DATA } from '../constants';

const RESUME_STORAGE_KEY = 'ai-resume-builder-data';

export const useResumeStore = () => {
  const [resumeData, setResumeData] = useState<ResumeData>(() =>
    getFromLocalStorage<ResumeData>(RESUME_STORAGE_KEY, INITIAL_RESUME_DATA)
  );
  
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (!isInitialized) {
        setResumeData(getFromLocalStorage<ResumeData>(RESUME_STORAGE_KEY, INITIAL_RESUME_DATA));
        setIsInitialized(true);
    }
  }, [isInitialized]);

  useEffect(() => {
    if (isInitialized) {
      setInLocalStorage(RESUME_STORAGE_KEY, resumeData);
    }
  }, [resumeData, isInitialized]);

  const updateResumeData = useCallback((updates: Partial<ResumeData>) => {
    setResumeData((prevData) => ({ ...prevData, ...updates }));
  }, []);

  const resetResumeData = useCallback(() => {
    setResumeData(INITIAL_RESUME_DATA);
    window.localStorage.removeItem(RESUME_STORAGE_KEY);
  }, []);

  return {
    resumeData,
    setResumeData,
    updateResumeData,
    resetResumeData,
  };
};
