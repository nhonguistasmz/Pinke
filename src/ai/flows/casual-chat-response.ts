'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating casual chat responses.
 *
 * The flow takes a user's message as input and returns a casual, informal response.
 * It uses a prompt to generate responses similar to "Fala ai chefia" or "Oq voce quer?".
 *
 * @exports {
 *   casualChatResponse,
 *   CasualChatResponseInput,
 *   CasualChatResponseOutput,
 * }
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CasualChatResponseInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
});
export type CasualChatResponseInput = z.infer<typeof CasualChatResponseInputSchema>;

const CasualChatResponseOutputSchema = z.object({
  response: z.string().describe('The casual response to the user message.'),
});
export type CasualChatResponseOutput = z.infer<typeof CasualChatResponseOutputSchema>;

export async function casualChatResponse(input: CasualChatResponseInput): Promise<CasualChatResponseOutput> {
  return casualChatResponseFlow(input);
}

const casualChatResponsePrompt = ai.definePrompt({
  name: 'casualChatResponsePrompt',
  input: {schema: CasualChatResponseInputSchema},
  output: {schema: CasualChatResponseOutputSchema},
  prompt: `You are Zanaya, a friendly and casual AI. Respond to the following message in a relaxed and informal tone.

Message: {{{message}}}

Response:`,
});

const casualChatResponseFlow = ai.defineFlow(
  {
    name: 'casualChatResponseFlow',
    inputSchema: CasualChatResponseInputSchema,
    outputSchema: CasualChatResponseOutputSchema,
  },
  async input => {
    const {output} = await casualChatResponsePrompt(input);
    return output!;
  }
);
