'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { generateDocument } from '@/ai/flows/generate-document';
import { useToast } from '@/hooks/use-toast';
import { marked } from 'marked';

interface MarkdownRendererProps {
  content: string;
  isDocument?: boolean;
}

// This component renders Markdown and provides download buttons for Word and PDF.
export function MarkdownRenderer({ content, isDocument = false }: MarkdownRendererProps) {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingFormat, setGeneratingFormat] = useState<'docx' | 'pdf' | null>(null);

  const handleDownloadDocx = async () => {
    setIsGenerating(true);
    setGeneratingFormat('docx');
    try {
        toast({
            variant: 'destructive',
            title: `Funcionalidade desativada`,
            description: 'A geração de arquivos .docx está temporariamente desativada.',
        });
      // const { fileDataUri } = await generateDocument({ content, format: 'docx' });
      
      // const link = document.createElement('a');
      // link.href = fileDataUri;
      // link.download = `documento-pinke.docx`;
      // document.body.appendChild(link);
      // link.click();
      // document.body.removeChild(link);

    } catch (error) {
      console.error(`Error generating docx document:`, error);
      toast({
        variant: 'destructive',
        title: `Erro ao gerar .docx`,
        description: 'Não foi possível gerar o documento. Tente novamente.',
      });
    } finally {
      setIsGenerating(false);
      setGeneratingFormat(null);
    }
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    setGeneratingFormat('pdf');
    try {
        const { default: jsPDF } = await import('jspdf');
        const doc = new jsPDF({
          orientation: 'p',
          unit: 'pt',
          format: 'a4'
        });
        
        const htmlString = marked(content);
        
        const wrappedHtml = `
          <html>
            <head>
              <style>
                body { font-family: 'Helvetica', 'sans-serif'; line-height: 1.5; font-size: 12pt; }
                h1, h2, h3, h4, h5, h6 { margin-top: 1em; margin-bottom: 0.5em; font-weight: bold; }
                h1 { font-size: 24pt; }
                h2 { font-size: 18pt; }
                h3 { font-size: 14pt; }
                p { margin-bottom: 0.5em; }
                ul, ol { padding-left: 20px; }
                li { margin-bottom: 0.25em; }
                code { font-family: 'Courier New', monospace; background-color: #f0f0f0; padding: 2px 4px; border-radius: 3px; }
              </style>
            </head>
            <body>${htmlString}</body>
          </html>
        `;

        await doc.html(wrappedHtml, {
            margin: [40, 40, 40, 40],
            autoPaging: 'text',
            width: 515, // A4 width in points (595) - margins (40*2)
            windowWidth: 515, // Important for content wrapping
        });

        doc.save('documento-pinke.pdf');

    } catch (error) {
      console.error(`Error generating pdf document:`, error);
      toast({
        variant: 'destructive',
        title: `Erro ao gerar .pdf`,
        description: 'Não foi possível gerar o documento. Tente novamente.',
      });
    } finally {
      setIsGenerating(false);
      setGeneratingFormat(null);
    }
  };

  return (
    <div>
      <div className="prose dark:prose-invert prose-sm max-w-none">
        <ReactMarkdown
          components={{
            p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
            strong: ({ node, ...props }) => <strong className="font-bold" {...props} />,
            ul: ({ node, ...props }) => <ul className="list-disc list-inside" {...props} />,
            ol: ({ node, ...props }) => <ol className="list-decimal list-inside" {...props} />,
            li: ({ node, ...props }) => <li className="mb-1" {...props} />,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
      {isDocument && (
        <div className="mt-4 flex flex-wrap gap-2">
          {/* <Button variant="outline" size="sm" onClick={handleDownloadDocx} disabled={isGenerating}>
            <Download className="mr-2 h-4 w-4" />
            {isGenerating && generatingFormat === 'docx' ? 'Gerando...' : 'Baixar .docx'}
          </Button> */}
          <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={isGenerating}>
            <Download className="mr-2 h-4 w-4" />
            {isGenerating && generatingFormat === 'pdf' ? 'Gerando...' : 'Baixar .pdf'}
          </Button>
        </div>
      )}
    </div>
  );
}
