
'use server';
/**
 * @fileOverview Define um fluxo Genkit para gerar conteúdo de documentos com base em um prompt.
 *
 * Este arquivo exporta:
 * - generateDocument: A função principal para chamar o fluxo de geração de documentos.
 * - GenerateDocumentInput: O esquema Zod para a entrada.
 * - GenerateDocumentOutput: O esquema Zod para a saída.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const GenerateDocumentInputSchema = z.object({
  prompt: z.string().describe('O prompt ou tópico para o documento a ser gerado.'),
});
export type GenerateDocumentInput = z.infer<typeof GenerateDocumentInputSchema>;

const GenerateDocumentOutputSchema = z.object({
  document: z.string().describe('O conteúdo do documento gerado em formato Markdown.'),
});
export type GenerateDocumentOutput = z.infer<typeof GenerateDocumentOutputSchema>;

export async function generateDocument(input: GenerateDocumentInput): Promise<GenerateDocumentOutput> {
  return generateDocumentFlow(input);
}

const generateDocumentPrompt = ai.definePrompt({
  name: 'generateDocumentPrompt',
  input: { schema: GenerateDocumentInputSchema },
  output: { schema: GenerateDocumentOutputSchema },
  prompt: `Você é um assistente especialista em redação. Sua tarefa é gerar um documento bem estruturado e detalhado com base no prompt fornecido.
Use a formatação Markdown (negrito, itálico, listas, etc.) para tornar o documento claro e legível.

Prompt do Usuário:
{{{prompt}}}

---

Documento Gerado:
`,
});

const generateDocumentFlow = ai.defineFlow(
  {
    name: 'generateDocumentFlow',
    inputSchema: GenerateDocumentInputSchema,
    outputSchema: GenerateDocumentOutputSchema,
  },
  async (input) => {
    const { output } = await generateDocumentPrompt(input);
    return { document: output!.document };
  }
);
