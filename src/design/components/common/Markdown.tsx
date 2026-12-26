import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../../helpers";

export interface IMarkdownProps {
  children: string;
  className?: string;
}

/**
 * Shared safe Markdown renderer for AI responses and rich prose content.
 * Opens external links safely in a new tab with canonical Tailwind v4 styling.
 */
export const Markdown: React.FC<IMarkdownProps> = ({ children, className }) => {
  return (
    <div
      className={cn(
        "text-sm sm:text-base leading-relaxed text-base-content wrap-break-word space-y-2.5",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children: heading }) => (
            <h1 className="text-lg font-bold tracking-tight mt-3 first:mt-0">
              {heading}
            </h1>
          ),
          h2: ({ children: heading }) => (
            <h2 className="text-base font-bold tracking-tight mt-3 first:mt-0">
              {heading}
            </h2>
          ),
          h3: ({ children: heading }) => (
            <h3 className="text-sm sm:text-base font-semibold mt-2.5 first:mt-0">
              {heading}
            </h3>
          ),
          p: ({ children: paragraph }) => (
            <p className="leading-relaxed whitespace-pre-wrap">{paragraph}</p>
          ),
          ul: ({ children: list }) => (
            <ul className="list-disc pl-5 space-y-1">{list}</ul>
          ),
          ol: ({ children: list }) => (
            <ol className="list-decimal pl-5 space-y-1">{list}</ol>
          ),
          li: ({ children: item }) => <li className="leading-relaxed">{item}</li>,
          a: ({ href, children: label }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:opacity-80"
            >
              {label}
            </a>
          ),
          blockquote: ({ children: quote }) => (
            <blockquote className="border-l-2 border-primary/40 pl-3 py-0.5 text-base-content/80 italic">
              {quote}
            </blockquote>
          ),
          code: ({ className: codeClass, children: codeChildren }) => {
            const isBlock = Boolean(codeClass?.includes("language-"));
            if (isBlock) {
              return (
                <code className="block font-mono text-xs sm:text-sm leading-relaxed">
                  {codeChildren}
                </code>
              );
            }
            return (
              <code className="rounded bg-base-300/80 px-1.5 py-0.5 font-mono text-xs sm:text-sm text-base-content">
                {codeChildren}
              </code>
            );
          },
          pre: ({ children: preChildren }) => (
            <pre className="overflow-x-auto rounded-xl border border-glass-border bg-base-300/70 p-3 text-xs sm:text-sm">
              {preChildren}
            </pre>
          ),
          table: ({ children: tableChildren }) => (
            <div className="overflow-x-auto rounded-lg border border-glass-border">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                {tableChildren}
              </table>
            </div>
          ),
          thead: ({ children: theadChildren }) => (
            <thead className="bg-base-300/60">{theadChildren}</thead>
          ),
          th: ({ children: thChildren }) => (
            <th className="border-b border-glass-border px-3 py-2 font-semibold">
              {thChildren}
            </th>
          ),
          td: ({ children: tdChildren }) => (
            <td className="border-b border-glass-border/50 px-3 py-2 align-top">
              {tdChildren}
            </td>
          ),
          hr: () => <hr className="border-glass-border my-3" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
};

export default Markdown;
