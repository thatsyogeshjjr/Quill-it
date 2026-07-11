import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useScreenplayStore } from '@/store/screenplayStore';
import ScriptLine from './ScriptLine';
import TitlePageEditor from './TitlePageEditor';
import MenuBar from './MenuBar';
import StatusBar from './StatusBar';

const VIRTUAL_LINE_HEIGHT = 22;
const VIRTUAL_THRESHOLD = 240;
const OVERSCAN = 20;

interface ScreenplayEditorProps {
  embedded?: boolean;
}

function ScriptPreview() {
  const { document } = useScreenplayStore();
  let sceneNumber = 0;

  return (
    <div className="h-full overflow-y-auto bg-muted/35 p-6 script-editor-scroll">
      <div className="script-page screenplay-font mx-auto max-w-full shadow-sm">
        {document.lines.map((line) => {
          if (line.type === 'scene-heading') sceneNumber += 1;
          return (
            <p key={line.id} className={`script-line ${line.type}`}>
              {line.type === 'scene-heading' ? `${sceneNumber}. ${line.content}` : line.content || ' '}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function ScriptCanvas() {
  const { document, activeLineId, selectedLineIds, showTitlePage, zoom, typewriterMode } = useScreenplayStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(760);
  const useVirtualization = document.lines.length > VIRTUAL_THRESHOLD;

  useEffect(() => {
    if (!typewriterMode || !activeLineId || !scrollRef.current) return;
    const index = document.lines.findIndex((line) => line.id === activeLineId);
    if (index < 0) return;
    scrollRef.current.scrollTo({
      top: Math.max(0, index * VIRTUAL_LINE_HEIGHT - viewportHeight * 0.42),
      behavior: 'smooth',
    });
  }, [activeLineId, document.lines, typewriterMode, viewportHeight]);

  const windowedLines = useMemo(() => {
    if (!useVirtualization) return { start: 0, lines: document.lines };
    const start = Math.max(0, Math.floor(scrollTop / VIRTUAL_LINE_HEIGHT) - OVERSCAN);
    const count = Math.ceil(viewportHeight / VIRTUAL_LINE_HEIGHT) + OVERSCAN * 2;
    return { start, lines: document.lines.slice(start, start + count) };
  }, [document.lines, scrollTop, useVirtualization, viewportHeight]);

  const renderLine = (line: typeof document.lines[number]) => (
    <ScriptLine
      key={line.id}
      id={line.id}
      type={line.type}
      content={line.content}
      isActive={line.id === activeLineId}
      isSelected={selectedLineIds.has(line.id)}
    />
  );

  return (
    <div
      ref={scrollRef}
      className="script-editor-scroll h-full overflow-y-auto scroll-smooth bg-[hsl(var(--script-gutter))]"
      onScroll={(event) => {
        setScrollTop(event.currentTarget.scrollTop);
        setViewportHeight(event.currentTarget.clientHeight);
      }}
    >
      <div className="mx-auto py-8 transition-transform duration-200" style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}>
        {showTitlePage && <TitlePageEditor />}
        <div className="script-page screenplay-font mx-auto">
          {useVirtualization ? (
            <div className="relative" style={{ height: document.lines.length * VIRTUAL_LINE_HEIGHT }}>
              <div className="absolute inset-x-0" style={{ transform: `translateY(${windowedLines.start * VIRTUAL_LINE_HEIGHT}px)` }}>
                {windowedLines.lines.map(renderLine)}
              </div>
            </div>
          ) : (
            windowedLines.lines.map(renderLine)
          )}
        </div>
      </div>
    </div>
  );
}

const ScreenplayEditor: React.FC<ScreenplayEditorProps> = ({ embedded = false }) => {
  const { isDarkMode, editorLayoutMode } = useScreenplayStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const content = editorLayoutMode === 'preview'
    ? <ScriptPreview />
    : editorLayoutMode === 'split'
      ? <div className="grid h-full min-h-0 grid-cols-1 xl:grid-cols-2"><ScriptCanvas /><ScriptPreview /></div>
      : <ScriptCanvas />;

  if (embedded) return <div className="h-full min-h-0">{content}</div>;

  return (
    <div className="flex h-screen flex-col bg-background">
      <MenuBar />
      <div className="min-h-0 flex-1">{content}</div>
      <StatusBar />
    </div>
  );
};

export default ScreenplayEditor;
