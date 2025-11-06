
'use server';
/**
 * @fileOverview Define um fluxo Genkit para gerar conteúdo de documentos e convertê-lo para DOCX ou PDF.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import html2docx from 'html-to-docx';
import { marked } from 'marked';


// Input for document content generation
const GenerateDocumentContentInputSchema = z.object({
  prompt: z.string().describe('O prompt ou tópico para o conteúdo do documento a ser gerado.'),
});
export type GenerateDocumentContentInput = z.infer<typeof GenerateDocumentContentInputSchema>;

// Output for document content generation
const GenerateDocumentContentOutputSchema = z.object({
  document: z.string().describe('O conteúdo do documento gerado em formato Markdown.'),
});
export type GenerateDocumentContentOutput = z.infer<typeof GenerateDocumentContentOutputSchema>;


// Input for file generation
const GenerateDocumentInputSchema = z.object({
    content: z.string().describe('O conteúdo em Markdown para ser convertido.'),
    format: z.enum(['docx', 'pdf']).describe('O formato do arquivo a ser gerado.'),
});
export type GenerateDocumentInput = z.infer<typeof GenerateDocumentInputSchema>;
  
// Output for file generation
const GenerateDocumentOutputSchema = z.object({
    fileDataUri: z.string().describe('O arquivo gerado como um data URI.'),
});
export type GenerateDocumentOutput = z.infer<typeof GenerateDocumentOutputSchema>;


export async function generateDocumentContent(input: GenerateDocumentContentInput): Promise<GenerateDocumentContentOutput> {
  return generateDocumentContentFlow(input);
}

export async function generateDocument(input: GenerateDocumentInput): Promise<GenerateDocumentOutput> {
    return generateDocumentFlow(input);
}


const generateDocumentPrompt = ai.definePrompt({
  name: 'generateDocumentPrompt',
  input: { schema: GenerateDocumentContentInputSchema },
  output: { schema: GenerateDocumentContentOutputSchema },
  prompt: `Você é um assistente especialista em redação. Sua tarefa é gerar um documento bem estruturado e detalhado com base no prompt fornecido.
Use a formatação Markdown (negrito, itálico, listas, etc.) para tornar o documento claro e legível.

Prompt do Usuário:
{{{prompt}}}

---

Documento Gerado:
`,
});

const generateDocumentContentFlow = ai.defineFlow(
  {
    name: 'generateDocumentContentFlow',
    inputSchema: GenerateDocumentContentInputSchema,
    outputSchema: GenerateDocumentContentOutputSchema,
  },
  async (input) => {
    const { output } = await generateDocumentPrompt(input);
    return { document: output!.document };
  }
);


const generateDocumentFlow = ai.defineFlow(
    {
      name: 'generateDocumentFlow',
      inputSchema: GenerateDocumentInputSchema,
      outputSchema: GenerateDocumentOutputSchema,
    },
    async ({ content, format }) => {
        // 1. Convert Markdown to HTML string
        const htmlString = marked(content);

        let buffer;
        let mimeType: string;
        
        if (format === 'docx') {
            buffer = await html2docx(htmlString);
            mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        } else { // pdf
            // Dynamically import jspdf only when needed for PDF generation
            const { default: jsPDF } = await import('jspdf');
            const doc = new jsPDF({
              orientation: 'p',
              unit: 'pt',
              format: 'a4'
            });
            
            // Wrap the HTML in a basic structure for jspdf to parse correctly
            const wrappedHtml = `
              <html>
                <head>
                  <style>
                    body { font-family: 'Helvetica', 'sans-serif'; line-height: 1.5; }
                    h1, h2, h3, h4, h5, h6 { margin-top: 1em; margin-bottom: 0.5em; }
                    p { margin-bottom: 0.5em; }
                    ul, ol { padding-left: 20px; }
                    li { margin-bottom: 0.25em; }
                    code { font-family: 'Courier New', monospace; background-color: #f0f0f0; padding: 2px 4px; border-radius: 3px; }
                  </style>
                </head>
                <body>${htmlString}</body>
              </html>
            `;
            
            await doc.html(wrappedHtml, {
              margin: [40, 40, 40, 40],
              autoPaging: 'text',
              width: 515, // A4 width in points (595) - margins (40*2)
            });
            buffer = doc.output('arraybuffer');
            mimeType = 'application/pdf';
        }

        const base64 = Buffer.from(buffer).toString('base64');
  
        return {
            fileDataUri: `data:${mimeType};base64,${base64}`,
        };
    }
);
