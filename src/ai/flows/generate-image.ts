'use server';
/**
 * @fileOverview Define um fluxo Genkit para gerar uma imagem a partir de um prompt de texto.
 *
 * Este arquivo exporta:
 * - generateImage: A função principal para chamar o fluxo de geração de imagem.
 * - GenerateImageInput: O esquema Zod para a entrada.
 * - GenerateImageOutput: O esquema Zod para a saída.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('A descrição textual da imagem a ser gerada.'),
});
export type GenerateImageInput = z.infer<typeof GenerateImageInputSchema>;

const GenerateImageOutputSchema = z.object({
  imageUrl: z.string().describe('O URL da imagem gerada como um data URI.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: GenerateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async ({ prompt }) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-1.5-flash-latest'),
      prompt: `Gere uma imagem de: ${prompt}`,
      config: {
        responseModalities: ['IMAGE'],
      }
    });

    const imageUrl = media?.url;

    if (!imageUrl) {
      throw new Error('Falha ao gerar imagem. Nenhum URL de mídia foi retornado.');
    }

    return {
      imageUrl: imageUrl,
    };
  }
);
