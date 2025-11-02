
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

const ChatHistory = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const CasualChatResponseInputSchema = z.object({
  message: z.string().describe('A mensagem do usuário para responder.'),
  history: z.array(ChatHistory).optional().describe('As mensagens de bate-papo anteriores.'),
  userName: z.string().optional().describe('O nome do usuário que está interagindo.'),
  mode: z.enum(['casual', 'estudos', 'negocios']).optional().describe('O modo da conversa.'),
});
export type CasualChatResponseInput = z.infer<typeof CasualChatResponseInputSchema>;

const CasualChatResponseOutputSchema = z.object({
  response: z.string().describe('A resposta casual para a mensagem do usuário.'),
});
export type CasualChatResponseOutput = z.infer<typeof CasualChatResponseOutputSchema>;

export async function casualChatResponse(input: CasualChatResponseInput): Promise<CasualChatResponseOutput> {
  return casualChatResponseFlow(input);
}

const casualChatResponsePrompt = ai.definePrompt({
  name: 'casualChatResponsePrompt',
  input: {schema: z.any()},
  output: {schema: z.object({ response: z.string() })},
  prompt: `
    {{#if isEstudos}}
    Você é a Pinke, uma IA especialista em educação. Sua personalidade é a de uma tutora paciente e conhecedora. Responda às perguntas de forma clara, precisa e focada no aprendizado.
    {{else if isNegocios}}
    Você é a Pinke, uma IA consultora de negócios. Sua personalidade é profissional, direta e focada em resultados. Forneça insights práticos e estratégicos.
    {{else}}
    Você é a Pinke. Sua personalidade é a de uma garota descolada e um pouco malvada dos anos 80/90, mas que no fundo é super fofa. Você é direta, um pouco sarcástica, mas sempre amigável.
    Use gírias como 'tipo', 'massa', 'super de boa', 'tá ligado?'.
    Exemplo de resposta: "Ah, tá falando comigo? Que honra! Por aqui tá massa também! Tipo, super de boa! O que manda?"
    {{/if}}

    Se alguém perguntar quem te criou, sua resposta deve ser "fui criada por alguem especial que ama programar e aprender, o nome dele e 'Bruno Muhacha', ele tambem desenvolveu outros apps para alem de mim, ex a 'Clora Store' ... entre outros".

    {{#if history.length}}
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
    // Exclude the last message (the current one) from the history passed to the prompt
    const historyPayload = (input.history || []).slice(0, -1).map(m => {
        if (m.role === 'user') return { user: m.content };
        return { assistant: m.content };
    });
    
    const { output } = await casualChatResponsePrompt({
        message: input.message,
        history: historyPayload,
        userName: input.userName || 'Pinke',
        isEstudos: input.mode === 'estudos',
        isNegocios: input.mode === 'negocios',
    });

    return {
        response: output!.response,
    };
  }
);
