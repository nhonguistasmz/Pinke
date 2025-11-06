
'use server';
/**
 * @fileOverview Define um fluxo Genkit para extrair texto de arquivos (.docx, .pdf).
 */
import { ai } from '@/ai/genkit';
import { z } from 'zod';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';

// Input for text extraction
const ExtractTextFromFileInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      "O arquivo como um data URI, que deve incluir um tipo MIME e usar a codificação Base64. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractTextFromFileInput = z.infer<typeof ExtractTextFromFileInputSchema>;

// Output for text extraction
const ExtractTextFromFileOutputSchema = z.object({
  text: z.string().describe('O conteúdo de texto extraído do arquivo.'),
});
export type ExtractTextFromFileOutput = z.infer<typeof ExtractTextFromFileOutputSchema>;


export async function extractTextFromFile(input: ExtractTextFromFileInput): Promise<ExtractTextFromFileOutput> {
  return extractTextFromFileFlow(input);
}


const extractTextFromFileFlow = ai.defineFlow(
  {
    name: 'extractTextFromFileFlow',
    inputSchema: ExtractTextFromFileInputSchema,
    outputSchema: ExtractTextFromFileOutputSchema,
  },
  async ({ fileDataUri }) => {
    const [header, base64Data] = fileDataUri.split(',');
    if (!header || !base64Data) {
        throw new Error('Data URI inválido.');
    }

    const mimeType = header.match(/:(.*?);/)?.[1];
    if (!mimeType) {
        throw new Error('Não foi possível determinar o tipo MIME do data URI.');
    }

    const buffer = Buffer.from(base64Data, 'base64');
    let extractedText = '';

    if (mimeType === 'application/pdf') {
      const data = await pdf(buffer);
      extractedText = data.text;
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const { value } = await mammoth.extractRawText({ buffer });
      extractedText = value;
    } else {
      throw new Error(`Tipo de arquivo não suportado: ${mimeType}. Apenas .pdf e .docx são aceitos.`);
    }

    if (!extractedText.trim()) {
        return { text: "O documento parece estar vazio ou não contém texto legível." };
    }

    return { text: extractedText };
  }
);
