
import * as pdfjsLib from 'pdfjs-dist';
import * as mammoth from 'mammoth';

// Set worker source for pdf.js
// @ts-ignore
pdfjsLib.GlobalWorkerOptions.workerSrc = window.pdfjsWorker;

// Declare Tesseract global from the script tag in index.html
declare const Tesseract: any;


export const extractTextFromFile = async (file: File, onProgress?: (progress: number) => void): Promise<string> => {
  const fileType = file.type;
  const fileName = file.name.toLowerCase();

  const supportedImageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp', 'image/tiff'];

  if (fileName.endsWith('.txt') || fileType === 'text/plain') {
    return readTextFile(file);
  } else if (fileName.endsWith('.pdf') || fileType === 'application/pdf') {
    return readPdfFile(file);
  } else if (fileName.endsWith('.docx') || fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return readDocxFile(file);
  } else if (fileName.endsWith('.doc')) {
     return readDocxFile(file); // Attempt to parse .doc as .docx, with specific error handling
  } else if (supportedImageTypes.includes(fileType)) {
    return readImageFile(file, onProgress || (() => {}));
  } else {
    throw new Error('Unsupported file type. Please upload a PDF, DOCX, TXT, or a standard image file.');
  }
};

const readTextFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      resolve(event.target?.result as string);
    };
    reader.onerror = (error) => {
      reject('Error reading text file.');
    };
    reader.readAsText(file);
  });
};

const readPdfFile = async (file: File): Promise<string> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        let fullText = '';
      
        // First pass: try to extract text directly
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str).join(' ');
          fullText += pageText + '\n';
        }

        // If text is minimal, assume it's a scanned/image-based PDF and use OCR
        if (fullText.trim().length < 100) {
            console.log("PDF text content is minimal, attempting OCR fallback.");
            fullText = ''; // Reset text to fill with OCR content
            
            const worker = await Tesseract.createWorker('eng');
            
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR quality
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                if (!context) {
                    console.warn(`Could not get 2D context for canvas on page ${i}`);
                    continue;
                }
                
                const renderContext = {
                    canvasContext: context,
                    viewport: viewport
                };
                
                await page.render(renderContext).promise;
                const { data: { text } } = await worker.recognize(canvas);
                fullText += text + '\n';
            }
            await worker.terminate();
        }
      
        return fullText;

    } catch (error: any) {
        if (error.name === 'PasswordException') {
            throw new Error('This PDF is password-protected and cannot be parsed.');
        }
        console.error("PDF Parsing Error:", error);
        throw new Error('Failed to parse the PDF file. It might be corrupted or in an unsupported format.');
    }
};

const readDocxFile = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } catch (error) {
      console.error("DOCX Parsing Error:", error);
      if (file.name.toLowerCase().endsWith('.doc')) {
          throw new Error('Failed to parse .doc file. Please save it as a .docx file and try again.');
      }
      throw new Error('Failed to parse the DOCX file. It might be corrupted.');
  }
};

const readImageFile = async (file: File, onProgress: (progress: number) => void): Promise<string> => {
    try {
        const worker = await Tesseract.createWorker('eng', 1, {
            logger: (m: { status: string; progress?: number }) => {
                if (m.status === 'recognizing text' && typeof m.progress === 'number') {
                    onProgress(Math.floor(m.progress * 100));
                }
            },
        });
        const { data: { text } } = await worker.recognize(file);
        onProgress(100); // Ensure it completes at 100%
        await worker.terminate();
        return text;
    } catch (error) {
        console.error("OCR Error:", error);
        throw new Error("Failed to read text from the image using OCR. The image might be blurry, complex, or in an unsupported format.");
    }
};