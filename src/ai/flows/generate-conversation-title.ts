'use server';
/**
 * @fileOverview Define um fluxo Genkit para gerar um título conciso e relevante para uma nova conversa.
 *
 * Este arquivo exporta:
 * - generateConversationTitle: A função principal para chamar o fluxo de geração de título.
 * - GenerateConversationTitleInput: O esquema Zod para a entrada.
 * - GenerateConversationTitleOutput: O esquema Zod para a saída.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateConversationTitleInputSchema = z.object({
  message: z.string().describe('A primeira mensagem de uma nova conversa.'),
});
export type GenerateConversationTitleInput = z.infer<typeof GenerateConversationTitleInputSchema>;

const GenerateConversationTitleOutputSchema = z.object({
  title: z
    .string()
    .describe('Um título curto e descritivo para a conversa, entre 2 e 4 palavras.'),
});
export type GenerateConversationTitleOutput = z.infer<typeof GenerateConversationTitleOutputSchema>;

export async function generateConversationTitle(
  input: GenerateConversationTitleInput
): Promise<GenerateConversationTitleOutput> {
  return generateConversationTitleFlow(input);
}

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: GenerateConversationTitleInputSchema},
  output: {schema: GenerateConversationTitleOutputSchema},
  prompt: `Você é um especialista em resumir conversas. Com base na primeira mensagem de um novo bate-papo, gere um título curto e descritivo de 2 a 4 palavras.

Exemplo:
Mensagem: "oi, tudo bem? queria saber como o tempo estará amanhã"
Título: "Previsão do Tempo Amanhã"

Mensagem: "pode me ajudar a escrever um poema sobre a lua?"
Título: "Poema Sobre a Lua"

Mensagem: "olá"
Título: "Cumprimento Amigável"

Mensagem: {{{message}}}
`,
});

const generateConversationTitleFlow = ai.defineFlow(
  {
    name: 'generateConversationTitleFlow',
    inputSchema: GenerateConversationTitleInputSchema,
    outputSchema: GenerateConversationTitleOutputSchema,
  },
  async input => {
    const {output} = await generateTitlePrompt(input);
    return output!;
  }
);
