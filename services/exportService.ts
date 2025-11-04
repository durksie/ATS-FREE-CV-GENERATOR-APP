import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableCell, TableRow, WidthType, BorderStyle, ShadingType } from 'docx';
import { ResumeData, TemplateName, Experience, Project, Education, Skill } from '../types';

// --- High-Fidelity PDF Generation via Screen Capture ---
export const exportAsPDF = async (fileName: string): Promise<void> => {
  try {
    const mainPreview = document.getElementById('resume-preview-main');
    const mobilePreview = document.getElementById('resume-preview-mobile');

    // Determine which element to capture. The visible one will have a non-null offsetParent.
    const resumeElement = (mainPreview && mainPreview.offsetParent !== null)
      ? mainPreview
      : (mobilePreview && mobilePreview.offsetParent !== null)
        ? mobilePreview
        : null;

    if (!resumeElement) {
      throw new Error("Resume preview is not visible. On smaller screens, please switch to the 'Preview' tab before exporting.");
    }

    const canvas = await html2canvas(resumeElement, {
      scale: 2, // Increase resolution for better quality
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // This attempts to mitigate issues with the external avatar image by hiding it during capture
        const avatar = clonedDoc.querySelector('img[src*="pravatar"]');
        if (avatar) {
          (avatar as HTMLElement).style.visibility = 'hidden';
        }
      }
    });
    
    const imgData = canvas.toDataURL('image/png');
    
    if (canvas.width === 0 || canvas.height === 0) {
        throw new Error("Canvas generation failed, resulting in a 0-sized image.");
    }
    
    // A4 dimensions in points: 595.28 x 841.89
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const canvasAspectRatio = canvasWidth / canvasHeight;

    let finalWidth, finalHeight;

    // Fit image to page width
    finalWidth = pdfWidth;
    finalHeight = finalWidth / canvasAspectRatio;

    if (finalHeight > pdfHeight) {
        finalHeight = pdfHeight;
        finalWidth = finalHeight * canvasAspectRatio;
    }
    
    const x = (pdfWidth - finalWidth) / 2;
    const y = (pdfHeight - finalHeight) / 2;
    
    // Final check for valid numbers before passing to jsPDF
    if (isNaN(x) || isNaN(y) || isNaN(finalWidth) || isNaN(finalHeight) || finalWidth <= 0 || finalHeight <= 0) {
         console.error('Invalid dimensions calculated for PDF:', { x, y, finalWidth, finalHeight });
         throw new Error("Calculation for PDF dimensions failed, resulting in invalid numbers.");
    }

    pdf.addImage(imgData, 'PNG', x, y, finalWidth, finalHeight);
    pdf.save(`${fileName}.pdf`);

  } catch (error) {
    console.error("PDF generation failed:", error);
    // Pass the specific error up to the UI handler to be shown in an alert
    if (error instanceof Error) {
        throw error;
    }
    throw new Error("An unexpected error occurred during PDF generation. Please check the console for details.");
  }
};


// --- High-Fidelity DOCX Generation ---

const tailwindColorToHex = (colorName: string): string => {
    const colorMap: Record<string, string> = {
        'text-slate-800': '334155',
        'text-primary-700': '0284c7', // Mapped from 0369a1
        'text-purple-700': '7e22ce', // Mapped from 6b21a8
        'text-green-700': '16a34a', // Mapped from 15803d
        'text-red-700': 'dc2626',   // Mapped from b91c1c
    };
    return colorMap[colorName.replace('-800', '-700')] || '000000';
};

const FONT_FAMILIES: Record<TemplateName, string> = {
    classic: 'Merriweather',
    modern: 'Poppins',
    creative: 'Montserrat',
};

const createSectionHeading = (text: string, font: string, color: string) => new Paragraph({
    children: [new TextRun({ text: text.toUpperCase(), font, color, bold: true, size: 24 })], // 12pt
    // FIX: Replaced invalid 'value' property with 'style' and used the BorderStyle enum.
    border: { bottom: { color: "auto", space: 1, style: BorderStyle.SINGLE, size: 6 } },
    spacing: { before: 240, after: 120 },
});

const createExperienceItem = (exp: Experience, font: string) => [
    new Paragraph({
        children: [new TextRun({ text: exp.jobTitle, font, bold: true, size: 22 })], // 11pt
    }),
    new Paragraph({
        children: [
            new TextRun({ text: `${exp.company} | ${exp.location}`, font, italics: true, size: 20 }), // 10pt
            new TextRun({ text: `\t${exp.startDate} - ${exp.endDate}`, font, italics: true, size: 20 }),
        ],
    }),
    ...exp.description.split('\n').filter(Boolean).map(line => new Paragraph({
        children: [new TextRun({ text: line.replace(/^- /, ''), font, size: 20 })],
        bullet: { level: 0 },
        indent: { left: 720 }, // 0.5 inch
    })),
    new Paragraph({ text: "" }), // Spacing
];

const createProjectItem = (proj: Project, font: string) => [
    new Paragraph({
        children: [new TextRun({ text: proj.name, font, bold: true, size: 22 })], // 11pt
    }),
    ...(proj.technologies ? [new Paragraph({
        children: [new TextRun({ text: `Technologies: ${proj.technologies}`, font, italics: true, size: 20 })],
    })] : []),
    ...proj.description.split('\n').filter(Boolean).map(line => new Paragraph({
        children: [new TextRun({ text: line.replace(/^- /, ''), font, size: 20 })],
        bullet: { level: 0 },
        indent: { left: 720 },
    })),
    new Paragraph({ text: "" }), // Spacing
];

const createEducationItem = (edu: Education, font: string, isSidebar = false) => [
    new Paragraph({
        children: [new TextRun({ text: edu.institution, font, bold: true, size: isSidebar ? 18 : 22 })],
    }),
    new Paragraph({
        children: [new TextRun({ text: `${edu.degree}, ${edu.fieldOfStudy}`, font, size: isSidebar ? 18 : 20 })],
    }),
    new Paragraph({
        children: [new TextRun({ text: `${edu.startDate} - ${edu.endDate}`, font, size: isSidebar ? 16 : 20, color: '808080' })],
    }),
    new Paragraph({ text: "" }), // Spacing
];

const createSidebarSection = (title: string, children: Paragraph[], font: string, color: string, textColor: string) => [
    new Paragraph({
        children: [new TextRun({ text: title.toUpperCase(), font, bold: true, size: 18, color, allCaps: true })],
        spacing: { after: 60 }
    }),
    ...children
];

export const exportAsDOCX = async (resumeData: ResumeData, fileName: string, template: TemplateName, color: string): Promise<void> => {
    const { personalInfo, summary, experience, education, skills, projects } = resumeData;
    const font = FONT_FAMILIES[template];
    const hexColor = tailwindColorToHex(color);
    
    let sections: (Paragraph | Table)[] = [];

    if (template === 'classic') {
        sections = [
            new Paragraph({ text: personalInfo.fullName, heading: HeadingLevel.HEADING_1, alignment: 'center' as any, run: { font, size: 48, bold: true } }),
            new Paragraph({
                text: [personalInfo.address, personalInfo.phoneNumber, personalInfo.email].filter(Boolean).join(' | '),
                alignment: 'center' as any,
                run: { font, size: 20 }
            }),
             new Paragraph({ text: "" }),
            ...(summary ? [createSectionHeading("Summary", font, hexColor), new Paragraph({ text: summary, run: { font, size: 20 } })] : []),
            ...(experience.length > 0 ? [createSectionHeading("Experience", font, hexColor), ...experience.flatMap(exp => createExperienceItem(exp, font))] : []),
            ...(projects.length > 0 ? [createSectionHeading("Projects", font, hexColor), ...projects.flatMap(proj => createProjectItem(proj, font))] : []),
            ...(education.length > 0 ? [createSectionHeading("Education", font, hexColor), ...education.flatMap(edu => createEducationItem(edu, font))] : []),
            ...(skills.length > 0 ? [createSectionHeading("Skills", font, hexColor), new Paragraph({ text: skills.map(s => s.name).join(' | '), run: { font, size: 20 } })] : []),
        ];
    } else { // Modern & Creative templates use a two-column layout
        const sidebarTextColor = template === 'creative' ? 'FFFFFF' : '334155';
        const sidebarBgColor = template === 'creative' ? '334155' : 'FFFFFF';

        const sidebarContent = [
            ...(template === 'modern' ? [new Paragraph({ text: personalInfo.fullName, run: { font, bold: true, size: 36 } }), new Paragraph({ text: "" })] : []),
            ...createSidebarSection("Contact", [
                new Paragraph({ text: personalInfo.email, run: { font, size: 18, color: sidebarTextColor } }),
                new Paragraph({ text: personalInfo.phoneNumber, run: { font, size: 18, color: sidebarTextColor } }),
                new Paragraph({ text: personalInfo.address, run: { font, size: 18, color: sidebarTextColor } }),
                new Paragraph({ text: personalInfo.linkedin, run: { font, size: 18, color: sidebarTextColor } }),
                new Paragraph({ text: personalInfo.website, run: { font, size: 18, color: sidebarTextColor } }),
                new Paragraph({ text: "" }),
            ], font, hexColor, sidebarTextColor),
            ...(education.length > 0 ? createSidebarSection("Education", education.flatMap(edu => createEducationItem(edu, font, true)), font, hexColor, sidebarTextColor) : []),
            ...(skills.length > 0 ? createSidebarSection("Skills", [new Paragraph({ children: skills.map(s => new TextRun({ text: `${s.name}  `, font, size: 18, color: sidebarTextColor })) })], font, hexColor, sidebarTextColor) : []),
        ];

        const mainContent = [
             ...(template === 'creative' ? [new Paragraph({ text: personalInfo.fullName, run: { font, bold: true, size: 48 } }), new Paragraph({ text: "" })] : []),
             ...(summary ? [createSectionHeading("Summary", font, hexColor), new Paragraph({ text: summary, run: { font, size: 20 } })] : []),
             ...(experience.length > 0 ? [createSectionHeading("Experience", font, hexColor), ...experience.flatMap(exp => createExperienceItem(exp, font))] : []),
             ...(projects.length > 0 ? [createSectionHeading("Projects", font, hexColor), ...projects.flatMap(proj => createProjectItem(proj, font))] : []),
        ];
        
        const table = new Table({
            columnWidths: [3500, 6000],
            rows: [
                new TableRow({
                    children: [
                        new TableCell({
                            children: sidebarContent,
                            shading: { type: ShadingType.CLEAR, fill: sidebarBgColor },
                            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' } }
                        }),
                        new TableCell({
                            children: mainContent,
                            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } }
                        }),
                    ],
                }),
            ],
            width: { size: 9500, type: WidthType.DXA },
        });
        sections.push(table);
    }
    
    const doc = new Document({
        styles: {
            default: {
                heading1: { run: { font, size: 48, bold: true } },
            }
        },
        sections: [{ children: sections }],
    });

    const blob = await Packer.toBlob(doc);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${fileName}.docx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const exportAsHTML = (fileName: string) => {
    const mainPreview = document.getElementById('resume-preview-main');
    const mobilePreview = document.getElementById('resume-preview-mobile');

    const element = (mainPreview && mainPreview.offsetParent !== null)
      ? mainPreview
      : (mobilePreview && mobilePreview.offsetParent !== null)
        ? mobilePreview
        : null;

    if (!element) {
        throw new Error("Resume preview is not visible. On smaller screens, please switch to the 'Preview' tab before exporting.");
    }

    const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${fileName}</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;700&family=Poppins:wght@400;600&display=swap" rel="stylesheet">
            <script src="https://cdn.tailwindcss.com"></script>
            <script>
              tailwind.config = {
                theme: {
                  extend: {
                    fontFamily: {
                      'classic': ['Merriweather', 'serif'],
                      'modern': ['Poppins', 'sans-serif'],
                      'creative': ['Montserrat', 'sans-serif'],
                    },
                  }
                }
              }
            </script>
            <style>
                body { font-family: sans-serif; }
                @media print {
                  body { -webkit-print-color-adjust: exact; }
                }
            </style>
        </head>
        <body class="bg-white">
            ${element.outerHTML}
        </body>
        </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${fileName}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
