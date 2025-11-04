import { GoogleGenAI, Type } from "@google/genai";
import { Experience, ResumeData, JobAnalysisResult, AiEditExample, JobRoleSuggestions, AtsAnalysisResult, Project } from '../types';

if (!process.env.API_KEY) {
    console.error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const buildPromptWithFeedback = (request: string, examples: AiEditExample[]): string => {
    if (examples.length === 0) {
        return request;
    }

    const examplesText = examples.map((ex, i) => 
        `Example ${i + 1}:
[AI TEXT]
${ex.original}
[USER REVISED TEXT]
${ex.edit}`
    ).join('\n\n');

    return `You are an expert resume writer. A user has made the following edits to your previous suggestions. Learn from their style.

**User Edits Examples:**
${examplesText}

---

Based on these examples, follow the user's preferred style to complete the following request.

**Request:**
${request}`;
};


export const generateSummary = async (fullName: string, experience: Experience[], examples: AiEditExample[]): Promise<string> => {
    const basePrompt = `Generate a professional summary for a resume. The candidate's name is ${fullName} and their recent roles include: ${experience.slice(0, 2).map(exp => `${exp.jobTitle} at ${exp.company}`).join(', ')}. The summary must be very concise, around 2 to 3 lines total. It should be a powerful, high-level overview of the candidate's professional profile, highlighting key skills and career focus.`;
    
    const finalPrompt = buildPromptWithFeedback(basePrompt, examples);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: finalPrompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating summary:", error);
        return "Failed to generate summary. Please check your API key and network connection.";
    }
};

export const generateExperienceDescription = async (jobTitle: string, company: string, existingDescription: string, examples: AiEditExample[]): Promise<string> => {
    const basePrompt = `Generate 3-5 professional, action-oriented bullet points for a resume's experience section.
    Role: ${jobTitle} at ${company}.
    ${existingDescription ? `Refine and expand upon the following points: ${existingDescription}` : 'Focus on achievements and quantifiable results.'}
    Start each bullet point with an action verb. Do not use periods at the end of bullet points. Format each point on a new line starting with a hyphen.
    Example:
    - Led a team of 5 engineers to deliver a new product feature ahead of schedule, increasing user engagement by 15%`;

    const finalPrompt = buildPromptWithFeedback(basePrompt, examples);

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: finalPrompt,
        });
        return response.text.replace(/•/g, '-');
    } catch (error) {
        console.error("Error generating experience description:", error);
        return "Failed to generate description.";
    }
};


export const analyzeJobDescription = async (resumeData: ResumeData, jobDescription: string): Promise<JobAnalysisResult> => {
    const resumeText = `
        Summary: ${resumeData.summary}
        Experience: ${resumeData.experience.map(e => `${e.jobTitle} at ${e.company}: ${e.description}`).join('\n')}
        Skills: ${resumeData.skills.map(s => s.name).join(', ')}
        Education: ${resumeData.education.map(e => `${e.degree} in ${e.fieldOfStudy}`).join(', ')}
    `;

    const prompt = `
    Analyze the following resume against the provided job description. Evaluate the alignment and provide a detailed report as a JSON object.

    **Resume Details:**
    ${resumeText}

    **Job Description:**
    ${jobDescription}

    **Analysis Instructions:**
    1.  **jobFitScore:** Calculate a score from 0 to 100 representing how well the resume matches the job requirements. Consider keyword overlap, required qualifications, experience level, and overall skill alignment.
    2.  **matchingSkills:** Identify and create an array of key skills, technologies, and qualifications present in the resume that directly match requirements in the job description.
    3.  **missingSkills:** Identify and create an array of critical skills, tools, or certifications mentioned in the job description that are missing from the resume.
    4.  **improvements:** Provide an array of 3-5 specific, actionable suggestions for improving the resume. These could include adding specific keywords, rephrasing achievements to better align with the job's focus, or highlighting relevant projects.
    5.  **summary:** Write a concise, one-paragraph summary of the candidate's fit for the role, summarizing key strengths and areas for improvement.

    Return ONLY the valid JSON object based on the provided schema. Do not include any other text or markdown formatting.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        jobFitScore: { type: Type.INTEGER, description: "A score from 0 to 100 representing the job fit." },
                        matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of skills and keywords from the resume that match the job description." },
                        missingSkills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of critical skills and keywords from the job description missing in the resume." },
                        improvements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Actionable suggestions to improve the resume for this job." },
                        summary: { type: Type.STRING, description: "A brief summary of the analysis." }
                    },
                    required: ["jobFitScore", "matchingSkills", "missingSkills", "improvements", "summary"]
                }
            }
        });
        
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Error analyzing job description:", error);
        throw new Error("Failed to analyze job description. The AI model might be temporarily unavailable or there was an issue with the response format.");
    }
};

export const getJobRoleSuggestions = async (jobTitle: string, industry?: string): Promise<JobRoleSuggestions> => {
    const industryContext = industry ? ` within the "${industry}" industry` : '';
    const prompt = `
    Based on the job title "${jobTitle}"${industryContext}, provide a JSON object containing lists of common responsibilities, relevant technical and soft skills, and powerful action verbs suitable for a professional resume.

    **Instructions:**
    1.  **responsibilities**: Create an array of 5-7 concise bullet points describing key duties and achievements. Start each with an action verb. These can be used as inspiration for a professional summary or experience description.
    2.  **skills**: Create an array of 8-10 relevant hard and soft skills.
    3.  **actionVerbs**: Create an array of 8-10 powerful action verbs that are commonly used for this role.

    Return ONLY the valid JSON object.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        responsibilities: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of common responsibilities and achievements." },
                        skills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of relevant technical and soft skills." },
                        actionVerbs: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of powerful action verbs." }
                    },
                    required: ["responsibilities", "skills", "actionVerbs"]
                }
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Error getting job role suggestions:", error);
        throw new Error("Failed to get suggestions. The AI model might be temporarily unavailable.");
    }
};

export const checkAtsCompatibility = async (resumeData: ResumeData): Promise<AtsAnalysisResult> => {
    const resumeText = `
        Contact: ${resumeData.personalInfo.fullName}, ${resumeData.personalInfo.email}, ${resumeData.personalInfo.phoneNumber}, ${resumeData.personalInfo.address}
        
        Summary: 
        ${resumeData.summary}
        
        Experience: 
        ${resumeData.experience.map(e => `Title: ${e.jobTitle}\nCompany: ${e.company}\nDescription: ${e.description}`).join('\n\n')}
        
        Education: 
        ${resumeData.education.map(e => `Institution: ${e.institution}\nDegree: ${e.degree}, ${e.fieldOfStudy}`).join('\n\n')}
        
        Skills: 
        ${resumeData.skills.map(s => s.name).join(', ')}
    `;

    const prompt = `
    You are an expert ATS (Applicant Tracking System) resume analyzer. Analyze the following resume text for its compatibility with modern ATS software. Focus on parsability, keyword optimization, and standard formatting conventions. Do not evaluate visual design, as this is a text-only analysis.

    **Resume Text:**
    ${resumeText}

    **Analysis Instructions:**
    Provide your analysis as a valid JSON object only.
    1.  **score**: An integer from 0 to 100, where 100 is perfectly optimized.
    2.  **strengths**: An array of 3-5 strings detailing what the resume does well for ATS (e.g., "Uses standard section headers", "Includes quantifiable achievements").
    3.  **weaknesses**: An array of 3-5 strings identifying potential issues (e.g., "Uses passive language", "Lacks specific keywords for a target role", "Unclear date formatting").
    4.  **suggestions**: An array of 3-5 actionable strings for improvement (e.g., "Replace 'Responsible for' with action verbs like 'Managed' or 'Led'", "Add metrics to achievements, like 'Increased sales by 15%'").
    
    Return ONLY the valid JSON object based on the schema.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.INTEGER, description: "A score from 0 to 100 for ATS compatibility." },
                        strengths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of positive points for ATS." },
                        weaknesses: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of potential issues for ATS." },
                        suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Actionable suggestions to improve ATS score." }
                    },
                    required: ["score", "strengths", "weaknesses", "suggestions"]
                }
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Error checking ATS compatibility:", error);
        throw new Error("Failed to check ATS compatibility. The AI model might be temporarily unavailable.");
    }
};

export const improveResumeForAts = async (resumeData: ResumeData, atsResult: AtsAnalysisResult): Promise<ResumeData> => {
    const resumeJson = JSON.stringify(resumeData, null, 2);
    const feedbackText = `Weaknesses: ${atsResult.weaknesses.join('; ')}. Suggestions: ${atsResult.suggestions.join('; ')}.`;

    const prompt = `
    You are an expert resume editor specializing in ATS optimization.
    A user's resume has been analyzed and requires improvements based on the provided feedback.
    Your task is to revise the resume content to address these specific weaknesses and suggestions.

    **Original Resume (JSON format):**
    ${resumeJson}

    **ATS Analysis Feedback:**
    ${feedbackText}

    **Instructions:**
    1.  Carefully review the weaknesses and suggestions from the ATS analysis.
    2.  Rewrite the 'summary', 'experience' descriptions, and other relevant text fields in the original resume to incorporate the feedback.
    3.  Focus on using stronger action verbs, adding quantifiable metrics where appropriate, ensuring keyword alignment, and improving clarity as suggested.
    4.  Do NOT change the structural data like names, companies, dates, or IDs. Only modify the descriptive text content.
    5.  Return the *entire, updated resume* as a single, valid JSON object that conforms to the provided schema. Do not add any extra text, explanations, or markdown formatting.

    Your final output must be only the JSON object.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        personalInfo: {
                            type: Type.OBJECT,
                            properties: {
                                fullName: { type: Type.STRING },
                                email: { type: Type.STRING },
                                phoneNumber: { type: Type.STRING },
                                address: { type: Type.STRING },
                                linkedin: { type: Type.STRING },
                                website: { type: Type.STRING },
                                industry: { type: Type.STRING },
                            },
                        },
                        summary: { type: Type.STRING },
                        experience: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    jobTitle: { type: Type.STRING },
                                    company: { type: Type.STRING },
                                    location: { type: Type.STRING },
                                    startDate: { type: Type.STRING },
                                    endDate: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                },
                                required: ["id", "jobTitle", "company", "description"]
                            }
                        },
                        education: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    institution: { type: Type.STRING },
                                    degree: { type: Type.STRING },
                                    fieldOfStudy: { type: Type.STRING },
                                    startDate: { type: Type.STRING },
                                    endDate: { type: Type.STRING },
                                },
                                required: ["id", "institution", "degree"]
                            }
                        },
                        skills: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    name: { type: Type.STRING }
                                },
                                required: ["id", "name"]
                            }
                        },
                        projects: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.STRING },
                                    name: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                    technologies: { type: Type.STRING }
                                },
                                required: ["id", "name", "description"]
                            }
                        }
                    },
                    required: ["personalInfo", "summary", "experience", "education", "skills", "projects"]
                }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);
    } catch (error) {
        console.error("Error improving resume for ATS:", error);
        throw new Error("Failed to improve resume with AI. The model may be unavailable or there was an issue with the response format.");
    }
};

export const parseResumeFromFileContent = async (resumeText: string): Promise<Partial<ResumeData>> => {
    const prompt = `
    You are an expert resume parser. Your task is to meticulously analyze the raw text from a resume and extract all available information into a structured JSON object.
    The goal is to populate a form, so accuracy and completeness are critical. If a field is not found, omit it or use an empty string/array, but do your best to find all data.

    **Resume Text:**
    ${resumeText}

    **JSON Output Instructions:**
    - Extract all sections: personalInfo (including fullName, email, phoneNumber, address, linkedin, website, and industry), summary, experience, education, skills, and projects.
    - For 'experience', 'education', and 'projects', create an array of objects for each entry found. Be thorough.
    - For 'skills', create an array of objects, each with a 'name' property for a single skill.
    - For all descriptions (summary, experience, projects), combine bullet points into a single string, separating each point with a newline character (\\n).
    - Extract dates as precise strings as they appear (e.g., "08/2020 - Present", "May 2019").

    Return ONLY the valid JSON object based on the schema provided. Do not omit any sections if they can be found in the text.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        personalInfo: {
                            type: Type.OBJECT,
                            properties: {
                                fullName: { type: Type.STRING },
                                email: { type: Type.STRING },
                                phoneNumber: { type: Type.STRING },
                                address: { type: Type.STRING },
                                linkedin: { type: Type.STRING },
                                website: { type: Type.STRING },
                                industry: { type: Type.STRING, description: "The candidate's industry, if mentioned (e.g., Technology, Healthcare)." }
                            },
                        },
                        summary: { type: Type.STRING },
                        experience: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    jobTitle: { type: Type.STRING },
                                    company: { type: Type.STRING },
                                    location: { type: Type.STRING },
                                    startDate: { type: Type.STRING },
                                    endDate: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                },
                                required: ["jobTitle", "company", "description"]
                            }
                        },
                        education: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    institution: { type: Type.STRING },
                                    degree: { type: Type.STRING },
                                    fieldOfStudy: { type: Type.STRING },
                                    startDate: { type: Type.STRING },
                                    endDate: { type: Type.STRING },
                                },
                                required: ["institution", "degree"]
                            }
                        },
                        skills: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING }
                                }
                            }
                        },
                        projects: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                    technologies: { type: Type.STRING, description: "A comma-separated string of technologies used." }
                                },
                                required: ["name", "description"]
                            }
                        }
                    }
                }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);
    } catch (error) {
        console.error("Error parsing resume text:", error);
        throw new Error("Failed to parse resume with AI. The model may be unavailable or the resume content is not in a parsable format.");
    }
};

export const analyzeEditFeedback = async (original: string, edit: string): Promise<string> => {
    const prompt = `
    As an expert resume writing coach, analyze the user's edit to an AI-generated text.
    Your goal is to provide a concise, encouraging, and educational tip (1-2 sentences) that explains *why* the user's version is an improvement.
    Focus on core resume principles like using strong action verbs, quantifying achievements, improving clarity, or adopting a more professional tone.
    Do not simply state that the edit is "better". Explain the principle behind the improvement.

    **Original AI Text:**
    "${original}"

    **User's Revised Text:**
    "${edit}"

    **Your Analysis (1-2 sentences):**
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error analyzing edit feedback:", error);
        throw new Error("Failed to analyze edit. The AI model may be unavailable.");
    }
};