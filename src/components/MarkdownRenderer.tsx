'use client';

import ReactMarkdown from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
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
  );
}

// We need to also add prose styles to globals.css and the tailwind config
// but I will do this in separate steps
