'use server';
/**
 * @fileOverview Defines a Genkit flow for generating a concise and relevant title for a new conversation.
 *
 * This file exports:
 * - generateConversationTitle: The main function to call the title generation flow.
 * - GenerateConversationTitleInput: The Zod schema for the input.
 * - GenerateConversationTitleOutput: The Zod schema for the output.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateConversationTitleInputSchema = z.object({
  message: z.string().describe('The first message of a new conversation.'),
});
export type GenerateConversationTitleInput = z.infer<typeof GenerateConversationTitleInputSchema>;

const GenerateConversationTitleOutputSchema = z.object({
  title: z
    .string()
    .describe('A short, descriptive title for the conversation, between 2 and 4 words.'),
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
  prompt: `You are an expert in summarizing conversations. Based on the first message of a new chat, generate a short, descriptive title of 2 to 4 words.

Example:
Message: "oi, tudo bem? queria saber como o tempo estará amanhã"
Title: "Previsão do Tempo Amanhã"

Message: "pode me ajudar a escrever um poema sobre a lua?"
Title: "Poema Sobre a Lua"

Message: "olá"
Title: "Cumprimento Amigável"

Message: {{{message}}}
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
