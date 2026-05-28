import OpenAI from 'openai';

// Initialize the OpenAI client (uses a dummy key at build time to prevent SDK errors)
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-dummy-key-for-build-time-check',
});

export interface StructuredAnalysis {
  summary: string;
  insights: string[];
  risks: string[];
  action_items: string[];
  tables: Array<{
    title: string;
    headers: string[];
    rows: string[][];
  }>;
  json_data: Record<string, string>;
  csv_data: string;
}

/**
 * Run structured analysis on a PDF's text using OpenAI GPT-4o strict schema
 */
export async function analyzeDocumentText(
  text: string,
  docType: 'invoice' | 'contract' | 'research' | 'resume' | 'general'
): Promise<StructuredAnalysis> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  // System instructions tailored to the document type
  let typePrompt = '';
  if (docType === 'invoice') {
    typePrompt = 'Focus on accounting data: vendors, line items, totals, tax rates, payment terms, bank details, and dates.';
  } else if (docType === 'contract') {
    typePrompt = 'Focus on legal risk analysis: obligations, liabilities, termination clauses, indemnities, key dates, jurisdictions, and potential red flags.';
  } else if (docType === 'research') {
    typePrompt = 'Focus on study notes: methodology, key findings, hypotheses, experiments, limitations, and future work.';
  } else if (docType === 'resume') {
    typePrompt = 'Focus on candidate scoring: skills, work experience, educational credentials, strengths, weaknesses, and potential role alignment score (out of 100).';
  } else {
    typePrompt = 'Focus on general information: key takeaways, summaries, structured tabular data, and main action items.';
  }

  const systemPrompt = `You are a document intelligence AI that analyzes text extracted from files and provides structured insights.
${typePrompt}

Examine the provided text carefully and extract the requested structure.
For "json_data", extract key-value pairs representing the most important metadata fields (e.g. for resumes: Name, Top Skills, Experience Years; for invoices: Invoice ID, Total Due, Vendor).
For "tables", if the text contains table-like data, structure it as headers and rows.
For "csv_data", output a clean CSV representation of the key tabular or structured data in the document.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Here is the document text to analyze:\n\n${text}` },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'document_analysis',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string', description: 'A high-level summary of the document contents.' },
              insights: {
                type: 'array',
                items: { type: 'string' },
                description: 'Key insights, facts, or findings.'
              },
              risks: {
                type: 'array',
                items: { type: 'string' },
                description: 'Potential risks, red flags, or missing information.'
              },
              action_items: {
                type: 'array',
                items: { type: 'string' },
                description: 'Action items, next steps, or follow-ups.'
              },
              tables: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    headers: { type: 'array', items: { type: 'string' } },
                    rows: {
                      type: 'array',
                      items: {
                        type: 'array',
                        items: { type: 'string' }
                      }
                    }
                  },
                  required: ['title', 'headers', 'rows'],
                  additionalProperties: false
                },
                description: 'Tabular data formatted with headers and string rows.'
              },
              json_data: {
                type: 'object',
                description: 'Key domain-specific metadata properties (e.g. InvoiceDate, TotalAmount, CandidateName).',
                additionalProperties: { type: 'string' }
              },
              csv_data: {
                type: 'string',
                description: 'A CSV formatted string containing the primary tabular or details grid.'
              }
            },
            required: ['summary', 'insights', 'risks', 'action_items', 'tables', 'json_data', 'csv_data'],
            additionalProperties: false
          }
        }
      }
    });

    const resultText = response.choices[0]?.message?.content;
    if (!resultText) {
      throw new Error('Empty response from OpenAI');
    }

    return JSON.parse(resultText) as StructuredAnalysis;
  } catch (error) {
    console.error('Error analyzing document text:', error);
    throw error;
  }
}
