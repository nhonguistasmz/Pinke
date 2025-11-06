
'use server';
/**
 * @fileOverview Define um fluxo Genkit para gerar conteúdo de documentos e convertê-lo para DOCX.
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
    format: z.enum(['docx']).describe('O formato do arquivo a ser gerado (apenas docx).'),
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
        if (format !== 'docx') {
            throw new Error('Formato de arquivo não suportado. Use "docx".');
        }
        
        // Convert Markdown to HTML string
        const htmlString = marked(content);

        const buffer = await html2docx(htmlString);
        const mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        const base64 = Buffer.from(buffer).toString('base64');
  
        return {
            fileDataUri: `data:${mimeType};base64,${base64}`,
        };
    }
);
