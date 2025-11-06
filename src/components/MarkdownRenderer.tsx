'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { generateDocument } from '@/ai/flows/generate-document';
import { useToast } from '@/hooks/use-toast';

interface MarkdownRendererProps {
  content: string;
  isDocument?: boolean;
}

// This component renders Markdown and provides download buttons for Word and PDF.
export function MarkdownRenderer({ content, isDocument = false }: MarkdownRendererProps) {
  const { toast } = useToast();
  const [isGeneratingDoc, setIsGeneratingDoc] = useState(false);
  const [generatingFormat, setGeneratingFormat] = useState<'docx' | 'pdf' | null>(null);

  const handleDownload = async (format: 'docx' | 'pdf') => {
    setIsGeneratingDoc(true);
    setGeneratingFormat(format);
    try {
      const { fileDataUri } = await generateDocument({ content, format });
      
      const link = document.createElement('a');
      link.href = fileDataUri;
      link.download = `documento-pinke.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (error) {
      console.error(`Error generating ${format} document:`, error);
      toast({
        variant: 'destructive',
        title: `Erro ao gerar ${format}`,
        description: 'Não foi possível gerar o documento. Tente novamente.',
      });
    } finally {
      setIsGeneratingDoc(false);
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
          <Button variant="outline" size="sm" onClick={() => handleDownload('docx')} disabled={isGeneratingDoc}>
            <Download className="mr-2 h-4 w-4" />
            {isGeneratingDoc && generatingFormat === 'docx' ? 'Gerando...' : 'Baixar .docx'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleDownload('pdf')} disabled={isGeneratingDoc}>
            <Download className="mr-2 h-4 w-4" />
            {isGeneratingDoc && generatingFormat === 'pdf' ? 'Gerando...' : 'Baixar .pdf'}
          </Button>
        </div>
      )}
    </div>
  );
}
