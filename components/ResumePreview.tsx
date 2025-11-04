import React from 'react';
import { ResumeData, TemplateName, ReorderableSectionName } from '../types';
import { MailIcon, PhoneIcon, MapPinIcon, LinkedinIcon, GlobeIcon } from './icons';

interface ResumePreviewProps {
  resumeData: ResumeData;
  template: TemplateName;
  color: string;
  id: string;
  sectionOrder: ReorderableSectionName[];
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({ resumeData, template, color, id, sectionOrder }) => {
  const renderTemplate = () => {
    switch (template) {
      case 'modern':
        return <ModernTemplate data={resumeData} color={color} sectionOrder={sectionOrder} />;
      case 'creative':
        return <CreativeTemplate data={resumeData} color={color} sectionOrder={sectionOrder} />;
      case 'classic':
      default:
        return <ClassicTemplate data={resumeData} color={color} sectionOrder={sectionOrder} />;
    }
  };

  const templateFontClass = {
    classic: 'font-classic',
    modern: 'font-modern',
    creative: 'font-creative',
  }[template];


  return (
    <div id={id} className={`bg-white shadow-lg rounded-lg p-8 A4-ratio ${templateFontClass} text-slate-800 border border-slate-200`}>
      {renderTemplate()}
    </div>
  );
};

// --- Template Components ---

interface TemplateProps {
    data: ResumeData;
    color: string;
    sectionOrder: ReorderableSectionName[];
}

const ClassicTemplate: React.FC<TemplateProps> = ({ data, color, sectionOrder }) => {
    const sections: Record<ReorderableSectionName, React.ReactNode> = {
        summary: data.summary ? <ResumeSection title="Summary"><p className="text-sm whitespace-pre-wrap">{data.summary}</p></ResumeSection> : null,
        experience: data.experience.length > 0 ? <ResumeSection title="Experience">
            {data.experience.map(exp => (
                <div key={exp.id} className="mb-4">
                    <h3 className="text-lg font-bold">{exp.jobTitle}</h3>
                    <div className="flex justify-between text-sm italic">
                        <span>{exp.company} | {exp.location}</span>
                        <span>{exp.startDate} - {exp.endDate}</span>
                    </div>
                    <ul className="list-disc list-inside text-sm mt-1 space-y-1">
                        {exp.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                    </ul>
                </div>
            ))}
        </ResumeSection> : null,
        projects: data.projects.length > 0 ? <ResumeSection title="Projects">
            {data.projects.map(proj => (
                <div key={proj.id} className="mb-4">
                    <h3 className="text-lg font-bold">{proj.name}</h3>
                    {proj.technologies && <p className="text-sm italic text-slate-600">Technologies: {proj.technologies}</p>}
                    <ul className="list-disc list-inside text-sm mt-1 space-y-1">
                        {proj.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                    </ul>
                </div>
            ))}
        </ResumeSection> : null,
        education: data.education.length > 0 ? <ResumeSection title="Education">
            {data.education.map(edu => (
                <div key={edu.id} className="mb-2">
                    <h3 className="text-lg font-bold">{edu.institution}</h3>
                    <p className="text-sm">{edu.degree}, {edu.fieldOfStudy} ({edu.startDate} - {edu.endDate})</p>
                </div>
            ))}
        </ResumeSection> : null,
        skills: data.skills.length > 0 ? <ResumeSection title="Skills">
             <p className="text-sm">{data.skills.map(s => s.name).join(' | ')}</p>
        </ResumeSection> : null
    };

    return (
        <div>
            <header className="text-center mb-8">
                <h1 className="text-4xl font-bold tracking-wider">{data.personalInfo.fullName || "Your Name"}</h1>
                <p className="text-sm mt-2">
                    {data.personalInfo.address}
                    {data.personalInfo.phoneNumber && ` | ${data.personalInfo.phoneNumber}`}
                    {data.personalInfo.email && ` | ${data.personalInfo.email}`}
                </p>
                 <p className="text-sm">
                    {data.personalInfo.linkedin && <a href={data.personalInfo.linkedin} className={`${color} hover:underline`}>LinkedIn</a>}
                    {data.personalInfo.website && ` | `}
                    {data.personalInfo.website && <a href={data.personalInfo.website} className={`${color} hover:underline`}>Website</a>}
                </p>
            </header>

            {sectionOrder.map(sectionName => sections[sectionName] ? <div key={sectionName}>{sections[sectionName]}</div> : null)}
        </div>
    );
};

const ModernTemplate: React.FC<TemplateProps> = ({ data, color, sectionOrder }) => {
    const mainSections: Record<ReorderableSectionName, React.ReactNode> = {
        summary: data.summary ? <section>
                <h2 className={`text-lg font-bold uppercase tracking-wider border-b-2 pb-1 mb-2 ${color.replace('text-', 'border-')}`}>Summary</h2>
                <p className="text-sm whitespace-pre-wrap">{data.summary}</p>
            </section> : null,
        experience: data.experience.length > 0 ? <section>
                 <h2 className={`text-lg font-bold uppercase tracking-wider border-b-2 pb-1 mb-2 ${color.replace('text-', 'border-')}`}>Experience</h2>
                 {data.experience.map(exp => (
                    <div key={exp.id} className="mb-4">
                        <h3 className="text-lg font-bold">{exp.jobTitle}</h3>
                        <div className="flex justify-between text-sm italic text-slate-600 mb-1">
                            <span>{exp.company} | {exp.location}</span>
                            <span>{exp.startDate} - {exp.endDate}</span>
                        </div>
                        <ul className="list-disc list-inside text-sm mt-1 space-y-1">
                            {exp.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                        </ul>
                    </div>
                ))}
            </section> : null,
        projects: data.projects.length > 0 ? <section>
                 <h2 className={`text-lg font-bold uppercase tracking-wider border-b-2 pb-1 mb-2 ${color.replace('text-', 'border-')}`}>Projects</h2>
                 {data.projects.map(proj => (
                    <div key={proj.id} className="mb-4">
                        <h3 className="text-lg font-bold">{proj.name}</h3>
                        {proj.technologies && <p className="text-sm italic text-slate-600 mb-1">Technologies: {proj.technologies}</p>}
                        <ul className="list-disc list-inside text-sm mt-1 space-y-1">
                            {proj.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                        </ul>
                    </div>
                ))}
            </section> : null,
        education: null, // Not in main column
        skills: null, // Not in main column
    };

    const orderedMainSections = sectionOrder.filter(sec => mainSections[sec]);

    return (
        <div className="grid grid-cols-3 gap-x-8">
            <aside className="col-span-1 pr-8 border-r border-slate-200">
                <h1 className="text-3xl font-bold mb-6">{data.personalInfo.fullName || "Your Name"}</h1>
                <section className="space-y-3">
                    <h2 className={`text-sm font-semibold uppercase tracking-wider ${color}`}>Contact</h2>
                    {data.personalInfo.email && <ContactItem icon={<MailIcon className="w-4 h-4"/>} text={data.personalInfo.email} />}
                    {data.personalInfo.phoneNumber && <ContactItem icon={<PhoneIcon className="w-4 h-4"/>} text={data.personalInfo.phoneNumber} />}
                    {data.personalInfo.address && <ContactItem icon={<MapPinIcon className="w-4 h-4"/>} text={data.personalInfo.address} />}
                    {data.personalInfo.linkedin && <ContactItem icon={<LinkedinIcon className="w-4 h-4"/>} text="LinkedIn" href={data.personalInfo.linkedin} color={color}/>}
                    {data.personalInfo.website && <ContactItem icon={<GlobeIcon className="w-4 h-4"/>} text="Website" href={data.personalInfo.website} color={color}/>}
                </section>
                
                {data.education.length > 0 && <section className="mt-6">
                    <h2 className={`text-sm font-semibold uppercase tracking-wider mb-2 ${color}`}>Education</h2>
                    {data.education.map(edu => (
                        <div key={edu.id} className="mb-2 text-sm">
                            <h3 className="font-bold">{edu.institution}</h3>
                            <p>{edu.degree}</p>
                            <p className="text-xs text-slate-600">{edu.fieldOfStudy}</p>
                            <p className="text-xs text-slate-500">{edu.startDate} - {edu.endDate}</p>
                        </div>
                    ))}
                </section>}

                {data.skills.length > 0 && <section className="mt-6">
                     <h2 className={`text-sm font-semibold uppercase tracking-wider mb-2 ${color}`}>Skills</h2>
                     <div className="flex flex-wrap gap-2">
                        {data.skills.map(s => s.name && <span key={s.id} className="bg-slate-200 text-slate-700 text-xs font-medium px-2.5 py-1 rounded">{s.name}</span>)}
                    </div>
                </section>}
            </aside>

            <main className="col-span-2">
                 {orderedMainSections.map((sectionName, index) => (
                    <div key={sectionName} className={index > 0 ? 'mt-6' : ''}>
                        {mainSections[sectionName]}
                    </div>
                 ))}
            </main>
        </div>
    );
};


const CreativeTemplate: React.FC<TemplateProps> = ({ data, color, sectionOrder }) => {
    const mainSections: Record<ReorderableSectionName, React.ReactNode> = {
        summary: data.summary ? <p className="text-sm italic mb-6 border-l-4 pl-4 rounded-r-lg bg-slate-50 border-slate-400 whitespace-pre-wrap">{data.summary}</p> : null,
        experience: data.experience.length > 0 ? (
                <div className="mb-6">
                     <h2 className={`text-lg font-bold uppercase tracking-wider mb-4 pb-1 border-b-2 ${color.replace('text-', 'border-')} ${color}`}>Experience</h2>
                    {data.experience.map(exp => (
                        <div key={exp.id} className="mb-4 relative pl-5">
                            <div className={`absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full ${color.replace('text-', 'bg-')}`}></div>
                            <h3 className="text-md font-semibold">{exp.jobTitle}</h3>
                            <p className="text-xs text-slate-500 mb-1">{exp.company} | {exp.location} | {exp.startDate} - {exp.endDate}</p>
                            <ul className="list-disc list-inside text-sm space-y-1">
                                {exp.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            ) : null,
        projects: data.projects.length > 0 ? (
                <div>
                     <h2 className={`text-lg font-bold uppercase tracking-wider mb-4 pb-1 border-b-2 ${color.replace('text-', 'border-')} ${color}`}>Projects</h2>
                    {data.projects.map(proj => (
                        <div key={proj.id} className="mb-4 relative pl-5">
                            <div className={`absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full ${color.replace('text-', 'bg-')}`}></div>
                            <h3 className="text-md font-semibold">{proj.name}</h3>
                            {proj.technologies && <p className="text-xs text-slate-500 mb-1">{proj.technologies}</p>}
                            <ul className="list-disc list-inside text-sm space-y-1">
                                {proj.description.split('\n').map((line, i) => line && <li key={i}>{line.replace(/^- /, '')}</li>)}
                            </ul>
                        </div>
                    ))}
                </div>
            ) : null,
        education: null,
        skills: null,
    };
    
    const orderedMainSections = sectionOrder.filter(sec => mainSections[sec]);
    
    return (
        <div className="grid grid-cols-3 gap-8">
            <aside className="col-span-1 p-6 bg-slate-800 text-white rounded-lg -m-2">
                 <div className="mx-auto w-32 h-32 rounded-full bg-slate-200 mb-4 border-4 border-white shadow-lg overflow-hidden">
                    <img src={`https://i.pravatar.cc/150?u=${data.personalInfo.email}`} alt="avatar" className="w-full h-full object-cover" crossOrigin="anonymous" />
                 </div>
                 <div className="text-center">
                    <h1 className="text-2xl font-bold">{data.personalInfo.fullName || "Your Name"}</h1>
                 </div>
                 <div className="mt-6 space-y-3">
                    <h2 className={`text-sm font-bold uppercase tracking-wider border-b pb-1 border-slate-500`}>Contact</h2>
                     {data.personalInfo.email && <ContactItem icon={<MailIcon className="w-4 h-4"/>} text={data.personalInfo.email} lightText />}
                     {data.personalInfo.phoneNumber && <ContactItem icon={<PhoneIcon className="w-4 h-4"/>} text={data.personalInfo.phoneNumber} lightText />}
                     {data.personalInfo.address && <ContactItem icon={<MapPinIcon className="w-4 h-4"/>} text={data.personalInfo.address} lightText />}
                     {data.personalInfo.linkedin && <ContactItem icon={<LinkedinIcon className="w-4 h-4"/>} text="LinkedIn" href={data.personalInfo.linkedin} creativeColor />}
                     {data.personalInfo.website && <ContactItem icon={<GlobeIcon className="w-4 h-4"/>} text="Website" href={data.personalInfo.website} creativeColor />}
                 </div>
                 {data.education.length > 0 && <div className="mt-6">
                     <h2 className={`text-sm font-bold uppercase tracking-wider mb-2 border-b pb-1 border-slate-500`}>Education</h2>
                     {data.education.map(edu => (
                        <div key={edu.id} className="mb-2">
                            <h3 className="text-xs font-semibold">{edu.institution}</h3>
                            <p className="text-xs">{edu.degree}</p>
                            <p className="text-xs text-slate-300">{edu.startDate} - {edu.endDate}</p>
                        </div>
                    ))}
                 </div>}
                 {data.skills.length > 0 && <div className="mt-6">
                     <h2 className={`text-sm font-bold uppercase tracking-wider mb-2 border-b pb-1 border-slate-500`}>Skills</h2>
                     <div className="flex flex-wrap gap-2 mt-2">
                        {data.skills.map(s => s.name && <span key={s.id} className="bg-white/20 text-white text-xs font-medium px-2 py-1 rounded-full">{s.name}</span>)}
                     </div>
                 </div>}
            </aside>
            <main className="col-span-2 py-4">
                {orderedMainSections.map((sectionName) => mainSections[sectionName] ? <div key={sectionName}>{mainSections[sectionName]}</div> : null)}
            </main>
        </div>
    );
};

// --- Helper Components ---

const ContactItem: React.FC<{ icon: React.ReactNode; text: string; href?: string; color?: string; lightText?: boolean; creativeColor?: boolean; }> = ({ icon, text, href, color, lightText, creativeColor }) => (
    <div className={`flex items-center gap-2 text-sm ${lightText ? 'text-slate-200' : 'text-slate-600'}`}>
        <span className={lightText ? 'text-slate-300' : color}>{icon}</span>
        {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className={`hover:underline break-all ${creativeColor ? 'text-primary-300' : color}`}>
                {text}
            </a>
        ) : (
            <span className="break-all">{text}</span>
        )}
    </div>
);

const ResumeSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="mb-6">
        <h2 className="text-xl font-bold border-b-2 border-slate-300 pb-1 mb-2 uppercase tracking-widest">{title}</h2>
        {children}
    </section>
);