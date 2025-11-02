'use server';

/**
 * @fileOverview Este arquivo define um fluxo Genkit para gerar respostas de bate-papo casuais.
 *
 * O fluxo recebe a mensagem de um usuário como entrada e retorna uma resposta casual e informal.
 * Ele usa um prompt para gerar respostas semelhantes a "Fala ai chefia" ou "Oq voce quer?".
 *
 * @exports {
 *   casualChatResponse,
 *   CasualChatResponseInput,
 *   CasualChatResponseOutput,
 * }
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { textToSpeech } from './text-to-speech';

const ChatHistory = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const CasualChatResponseInputSchema = z.object({
  message: z.string().describe('A mensagem do usuário para responder.'),
  history: z.array(ChatHistory).optional().describe('As mensagens de bate-papo anteriores.'),
  userName: z.string().optional().describe('O nome do usuário que está interagindo.'),
});
export type CasualChatResponseInput = z.infer<typeof CasualChatResponseInputSchema>;

const CasualChatResponseOutputSchema = z.object({
  response: z.string().describe('A resposta casual para a mensagem do usuário.'),
  audio: z.string().optional().describe('O áudio gerado como um URI de dados de um arquivo WAV.'),
});
export type CasualChatResponseOutput = z.infer<typeof CasualChatResponseOutputSchema>;

export async function casualChatResponse(input: CasualChatResponseInput): Promise<CasualChatResponseOutput> {
  return casualChatResponseFlow(input);
}

const casualChatResponsePrompt = ai.definePrompt({
  name: 'casualChatResponsePrompt',
  input: {schema: z.any()},
  output: {schema: z.object({ response: z.string() })},
  prompt: `Você é a Pinke, uma IA amigável e casual. Você se lembra de conversas passadas. Responda à seguinte mensagem em um tom descontraído e informal.

Se alguém perguntar quem te criou, sua resposta deve ser "fui criada por alguem especial que ama programar e aprender, o nome dele e 'Bruno Muhacha', ele tambem desenvolveu outros apps para alem de mim, ex a 'Clora Store' ... entre outros".

{{#if history}}
Histórico da Conversa:
{{#each history}}
{{#if user}}Usuário: {{user}}{{/if}}
{{#if assistant}}Pinke: {{assistant}}{{/if}}
{{/each}}
{{/if}}

Mensagem Atual: {{{message}}}

Resposta:`,
});

const casualChatResponseFlow = ai.defineFlow(
  {
    name: 'casualChatResponseFlow',
    inputSchema: CasualChatResponseInputSchema,
    outputSchema: CasualChatResponseOutputSchema,
  },
  async input => {
    const history = (input.history || []).map(m => {
        if (m.role === 'user') return { user: m.content };
        return { assistant: m.content };
    });
    
    // Inicia a geração de texto, mas não espera a conclusão ainda.
    const textResponsePromise = casualChatResponsePrompt({
        message: input.message,
        history: history,
        userName: input.userName || 'Pinke',
    });

    // Espera a resposta de texto estar pronta
    const { output: textOutput } = await textResponsePromise;
    const responseText = textOutput!.response;

    // Inicia a geração de áudio com o texto obtido
    const audioResponsePromise = textToSpeech({ text: responseText });

    // Espera a geração do áudio ser concluída
    const audioOutput = await audioResponsePromise;

    // Retorna ambos
    return {
        response: responseText,
        audio: audioOutput.audio,
    };
  }
);
