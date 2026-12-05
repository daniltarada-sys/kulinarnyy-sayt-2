import React from 'react';

/**
 * Минимальный рендер markdown-подобного текста.
 * Нужен потому, что LLM отвечает в markdown (**жирный**, списки), а раньше
 * этот текст выводился как есть — пользователь видел звёздочки.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

  return parts.filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={key} className="font-semibold text-ink-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export const RichText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];

  let listBuffer: string[] = [];
  let listOrdered = false;

  const flushList = () => {
    if (listBuffer.length === 0) return;
    const items = listBuffer;
    const Tag = listOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`list-${blocks.length}`}
        className={
          listOrdered
            ? 'ml-5 list-decimal space-y-1.5 marker:font-semibold marker:text-brand-500'
            : 'ml-5 list-disc space-y-1.5 marker:text-brand-400'
        }
      >
        {items.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${blocks.length}-${i}`)}</li>
        ))}
      </Tag>,
    );
    listBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    // Заголовки #, ##, ###
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      flushList();
      const level = heading[1].length;
      const content = renderInline(heading[2], `h-${index}`);
      if (level === 1) {
        blocks.push(
          <h4 key={`h-${index}`} className="mt-4 font-display text-lg font-bold text-ink-900">
            {content}
          </h4>,
        );
      } else {
        blocks.push(
          <h5 key={`h-${index}`} className="mt-4 font-semibold text-ink-900">
            {content}
          </h5>,
        );
      }
      return;
    }

    // Маркированный список
    const bullet = line.match(/^[-•*]\s+(.*)$/);
    if (bullet) {
      if (listBuffer.length > 0 && listOrdered) flushList();
      listOrdered = false;
      listBuffer.push(bullet[1]);
      return;
    }

    // Нумерованный список
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (numbered) {
      if (listBuffer.length > 0 && !listOrdered) flushList();
      listOrdered = true;
      listBuffer.push(numbered[1]);
      return;
    }

    flushList();
    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed">
        {renderInline(line, `p-${index}`)}
      </p>,
    );
  });

  flushList();

  return <div className={`space-y-2.5 ${className}`}>{blocks}</div>;
};
