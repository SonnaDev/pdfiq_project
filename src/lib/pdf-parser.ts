interface PDFParseResult {
  text: string;
  numPages: number;
  info?: any;
}

export async function extractTextFromPDF(buffer: Buffer): Promise<PDFParseResult> {
  try {
    // Dynamic require is used to bypass ESM/CommonJS import resolution conflicts in Next.js/Turbopack
    const pdf = require('pdf-parse');
    const data = await pdf(buffer);
    return {
      text: data.text || '',
      numPages: data.numpages || 0,
      info: data.info || {},
    };
  } catch (error) {
    console.error('Error parsing PDF with pdf-parse:', error);
    throw new Error('Failed to extract text from PDF document');
  }
}
