import React from 'react';

// Safe Markdown renderer using React elements only (no raw HTML injection).
export const MarkdownBlock: React.FC<{ content: string }> = ({ content }) => {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-200">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return (
            <div key={idx} className="rounded-xl border border-slate-800 bg-[#06080E] overflow-hidden">
              {lang && (
                <div className="px-3.5 py-1.5 border-b border-slate-800/80 text-xs font-mono text-slate-400">
                  {lang}
                </div>
              )}
              <pre className="p-4 overflow-x-auto text-xs font-mono text-cyan-200 leading-relaxed">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lIdx} className="text-sm font-semibold text-white pt-2">
                    {renderInline(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lIdx} className="text-base font-semibold text-white pt-2">
                    {renderInline(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <div key={lIdx} className="flex gap-2 pl-2">
                    <span className="text-violet-400 shrink-0">•</span>
                    <span className="text-slate-300">{renderInline(trimmed.slice(2))}</span>
                  </div>
                );
              }
              return (
                <p key={lIdx} className="text-slate-300">
                  {renderInline(trimmed)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-slate-800/90 text-cyan-300 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
