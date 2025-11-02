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

const ChatHistory = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const CasualChatResponseInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
  history: z.array(ChatHistory).optional().describe('The previous chat messages.'),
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
  prompt: `You are Pinke, a friendly and casual AI. You remember past conversations. Respond to the following message in a relaxed and informal tone.

{{#if history}}
Conversation History:
{{#each history}}
{{#if (eq role 'user')}}User: {{content}}{{/if}}
{{#if (eq role 'assistant')}}Pinke: {{content}}{{/if}}
{{/each}}
{{/if}}

Current Message: {{{message}}}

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
