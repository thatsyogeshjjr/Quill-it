import React from 'react';
import { useScreenplayStore } from '@/store/screenplayStore';
import { ELEMENT_LABELS } from '@/types/screenplay';

const StatusBar: React.FC = () => {
  const { wordCount, pageCount, document, activeLineId, zoom } = useScreenplayStore();

  const activeLine = document.lines.find((l) => l.id === activeLineId);
  const lineIndex = document.lines.findIndex((l) => l.id === activeLineId);

  return (
    <div className="flex items-center h-7 bg-[hsl(var(--status-bg))] border-t border-[hsl(var(--toolbar-border))] px-4 text-[10px] text-muted-foreground select-none gap-6">
      <span>
        {activeLine ? ELEMENT_LABELS[activeLine.type] : '—'}
      </span>
      <span>Line {lineIndex + 1} of {document.lines.length}</span>
      <span>{wordCount()} words</span>
      <span>~{pageCount()} {pageCount() === 1 ? 'page' : 'pages'}</span>
      <span className="ml-auto">{zoom}%</span>
    </div>
  );
};

export default StatusBar;
