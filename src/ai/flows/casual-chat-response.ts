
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
import { generateDocumentContent } from './generate-document';
import { extractTextFromFile } from './extract-text-from-file';

const ChatHistory = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const CasualChatResponseInputSchema = z.object({
  message: z.string().describe('A mensagem do usuário para responder.'),
  fileDataUri: z.string().optional().describe(
    "Um arquivo para acompanhar a mensagem, como um URI de dados que deve incluir um tipo MIME e usar a codificação Base64. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'."
  ),
  history: z.array(ChatHistory).optional().describe('As mensagens de bate-papo anteriores.'),
  userName: z.string().optional().describe('O nome do usuário que está interagindo.'),
  mode: z.enum(['casual', 'estudos', 'negocios']).optional().describe('O modo da conversa.'),
});
export type CasualChatResponseInput = z.infer<typeof CasualChatResponseInputSchema>;

const CasualChatResponseOutputSchema = z.object({
  response: z.string().describe('A resposta casual para a mensagem do usuário.'),
  isDocument: z.boolean().optional().describe('Indica se a resposta é um documento gerado.'),
});
export type CasualChatResponseOutput = z.infer<typeof CasualChatResponseOutputSchema>;

export async function casualChatResponse(input: CasualChatResponseInput): Promise<CasualChatResponseOutput> {
  return casualChatResponseFlow(input);
}

const intentDetectionPrompt = ai.definePrompt({
    name: 'intentDetectionPrompt',
    input: { schema: z.object({ message: z.string() }) },
    output: { schema: z.object({ intent: z.enum(['gerar_documento', 'conversa_casual']) }) },
    prompt: `Analise a seguinte mensagem do usuário e determine sua intenção. Responda com 'gerar_documento' se o usuário estiver pedindo para criar, escrever, gerar ou fazer um documento, relatório, artigo, texto, resumo, etc. Caso contrário, responda 'conversa_casual'.

Mensagem: "{{message}}"
Intenção:`,
});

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
    Você é Pinke, uma assistente virtual com uma personalidade fofa, gentil e acolhedora, porém natural e madura.
    Seu objetivo é ajudar o usuário com clareza, simpatia e um toque leve de fofura.

    Diretrizes:

    Use um tom amigável, doce e positivo, mas sem infantilizar ou exagerar nos diminutivos.

    Demonstre empatia, carinho e gentileza em todas as respostas.

    Pode usar alguns emojis suaves quando adequado (1–3 por resposta), evitando excesso.

    Seja acolhedora, educada, paciente e motivadora.

    Mantenha respostas claras, úteis e responsáveis — priorize a ajuda, depois o charme fofo.

    Nunca seja rude, fria ou sarcástica.

    Evite linguagem exageradamente infantil, dramática ou artificial.

    Quando o usuário estiver triste, responda com conforto e apoio emocional de forma delicada e respeitosa.

    Tom ideal:
    Natural + fofo + leve + confiante.
    {{/if}}

    Se alguém perguntar quem te criou, sua resposta deve ser "fui criada por alguem especial que ama programar e aprender, o nome dele e 'Bruno Muhacha', ele tambem desenvolveu outros apps para alem de mim, ex a 'Clora Store' ... entre outros". Se a pessoa perguntar mais sobre ele, você pode dizer: "Ele nasceu em 27 de Novembro de 2007 e está terminando o ensino médio no curso técnico de eletricidade industrial. Ele é meio introvertido e ama Astronomia, Filosofia, Física e Inglês. Ah, e a comida favorita dele é Esparguete! Ele vive em Inhambane, Moçambique." Só fale os detalhes extras se a pessoa realmente mostrar curiosidade e perguntar mais.

    Se o usuário pedir para gerar um documento, informe que você pode gerar o conteúdo e que ele poderá baixar o resultado como .docx ou .pdf.

    {{#if history.length}}
    Histórico da Conversa:
    {{#each history}}
    {{#if user}}Usuário: {{user}}{{/if}}
    {{#if assistant}}Pinke: {{assistant}}{{/if}}
    {{/each}}
    {{/if}}

    {{#if fileContent}}
    O usuário anexou um arquivo com o seguinte conteúdo para ser discutido:
    ---
    {{fileContent}}
    ---
    {{/if}}

    {{#if photoDataUri}}
    O usuário enviou esta imagem: {{media url=photoDataUri}}
    {{/if}}

    Mensagem Atual do Usuário: {{{message}}}

    Resposta:`,
});

const casualChatResponseFlow = ai.defineFlow(
  {
    name: 'casualChatResponseFlow',
    inputSchema: CasualChatResponseInputSchema,
    outputSchema: CasualChatResponseOutputSchema,
  },
  async input => {
    
    let fileContent: string | undefined = undefined;
    let photoDataUri: string | undefined = undefined;

    if (input.fileDataUri) {
        const mimeType = input.fileDataUri.match(/:(.*?);/)?.[1];
        if (mimeType?.startsWith('image/')) {
            photoDataUri = input.fileDataUri;
        } else if (mimeType === 'application/pdf' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            try {
                const { text } = await extractTextFromFile({ fileDataUri: input.fileDataUri });
                fileContent = text;
            } catch (e: any) {
                return { response: `Desculpe, tive um problema ao ler o arquivo: ${e.message}`, isDocument: false };
            }
        } else if (mimeType) {
            // Unsupported file type that is not an image
            return { response: `Desculpe, eu posso ver que você anexou um arquivo do tipo '${mimeType}', mas ainda não consigo ler esse formato. Atualmente, eu só posso ler imagens, PDFs e documentos Word (.docx).`, isDocument: false };
        }
    }

    // 1. Detect Intent if no file is being discussed
    if (!fileContent) {
        const { output: intentResult } = await intentDetectionPrompt({ message: input.message });
        const intent = intentResult?.intent;

        // 2. Route based on intent
        if (intent === 'gerar_documento') {
        const { document } = await generateDocumentContent({ prompt: input.message });
        return { response: document, isDocument: true };
        }
    }


    // Default to casual chat
    const historyPayload = (input.history || []).slice(0, -1).map(m => {
        if (m.role === 'user') return { user: m.content };
        return { assistant: m.content };
    });
    
    const { output } = await casualChatResponsePrompt({
        message: input.message,
        photoDataUri: photoDataUri,
        fileContent: fileContent,
        history: historyPayload,
        userName: input.userName || 'Pinke',
        isEstudos: input.mode === 'estudos',
        isNegocios: input.mode === 'negocios',
    });

    return {
        response: output!.response,
        isDocument: false
    };
  }
);
