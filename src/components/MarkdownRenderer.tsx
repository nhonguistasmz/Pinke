'use client';

import React, { useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import html2docx from 'html-to-docx';
import jsPDF from 'jspdf';
import { Button } from './ui/button';
import { Download } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  isDocument?: boolean;
}

export function MarkdownRenderer({ content, isDocument = false }: MarkdownRendererProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const handleDownloadWord = async () => {
    if (!contentRef.current) return;
    const htmlString = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Document</title>
      </head>
      <body>
        ${contentRef.current.innerHTML}
      </body>
      </html>
    `;
    const fileBuffer = await html2docx(htmlString);

    const blob = new Blob([fileBuffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'documento-pinke.docx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  const handleDownloadPdf = () => {
    if (!contentRef.current) return;
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'pt',
      format: 'a4'
    });

    doc.html(contentRef.current, {
      async callback(doc) {
        doc.save('documento-pinke.pdf');
      },
      margin: [40, 40, 40, 40],
      autoPaging: 'text',
      width: 515, // A4 width in points (595) - margins (40*2)
      windowWidth: contentRef.current.scrollWidth
    });
  };

  return (
    <div>
      <div ref={contentRef}>
        <ReactMarkdown
          className="prose dark:prose-invert prose-sm"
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
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadWord}>
            <Download className="mr-2 h-4 w-4" />
            Baixar .docx
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
            <Download className="mr-2 h-4 w-4" />
            Baixar .pdf
          </Button>
        </div>
      )}
    </div>
  );
}
