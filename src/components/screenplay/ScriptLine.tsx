import React, { useRef, useEffect, useCallback } from 'react';
import { ElementType, ELEMENT_LABELS, detectElementType, getNextElement, cycleElementForward, cycleElementBackward } from '@/types/screenplay';
import { useScreenplayStore } from '@/store/screenplayStore';

interface ScriptLineProps {
  id: string;
  type: ElementType;
  content: string;
  isActive: boolean;
  isSelected: boolean;
}

const ScriptLine: React.FC<ScriptLineProps> = ({ id, type, content, isActive, isSelected }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isComposing = useRef(false);
  const { updateLine, setLineType, insertLineAfter, deleteLine, setActiveLine, pushHistory, selectLine, deleteSelectedLines, clearSelection } = useScreenplayStore();

  // Sync content from store to DOM only when it changes externally
  useEffect(() => {
    if (ref.current && ref.current.textContent !== content) {
      ref.current.textContent = content;
    }
  }, [content]);

  useEffect(() => {
    if (isActive && ref.current) {
      ref.current.focus();
      const sel = window.getSelection();
      if (sel && ref.current.childNodes.length > 0) {
        const range = document.createRange();
        range.selectNodeContents(ref.current);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } else if (sel) {
        const range = document.createRange();
        range.setStart(ref.current, 0);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, [isActive, id]);

  const handleInput = useCallback(() => {
    if (!ref.current || isComposing.current) return;
    const text = ref.current.textContent || '';
    updateLine(id, text);

    const detected = detectElementType(text, type);
    if (detected && detected !== type) {
      setLineType(id, detected);
    }
  }, [id, type, updateLine, setLineType]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    const text = ref.current?.textContent || '';
    const state = useScreenplayStore.getState();
    const hasSelection = state.selectedLineIds.size > 1;

    // Delete selected lines on Backspace/Delete
    if (hasSelection && (e.key === 'Backspace' || e.key === 'Delete')) {
      e.preventDefault();
      deleteSelectedLines();
      return;
    }

    // Typing over selection: delete selected, keep active, let char go through
    if (hasSelection && e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      // Delete all selected except active, then clear selection
      const selectedIds = Array.from(state.selectedLineIds).filter(sid => sid !== id);
      if (selectedIds.length > 0) {
        pushHistory();
        const lines = state.document.lines.filter(l => !selectedIds.includes(l.id));
        const doc = { ...state.document, lines };
        // Update via store internals
        useScreenplayStore.setState({ document: doc, selectedLineIds: new Set<string>() });
      } else {
        clearSelection();
      }
      // Let the character be typed normally
      return;
    }

    // Shift+ArrowDown / Shift+ArrowUp for line selection
    if (e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const lines = state.document.lines;
      const currentIdx = lines.findIndex(l => l.id === id);
      const targetIdx = e.key === 'ArrowDown' ? currentIdx + 1 : currentIdx - 1;
      if (targetIdx >= 0 && targetIdx < lines.length) {
        selectLine(lines[targetIdx].id, true);
      }
      return;
    }

    // ArrowUp/Down without shift: move active line and clear selection
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const lines = state.document.lines;
      const currentIdx = lines.findIndex(l => l.id === id);
      const targetIdx = e.key === 'ArrowDown' ? currentIdx + 1 : currentIdx - 1;
      if (targetIdx >= 0 && targetIdx < lines.length) {
        e.preventDefault();
        setActiveLine(lines[targetIdx].id);
      }
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      pushHistory();
      const nextType = getNextElement(type);
      const newId = insertLineAfter(id, nextType);
      setTimeout(() => setActiveLine(newId), 0);
      return;
    }

    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const nextType = cycleElementForward(type);
      setLineType(id, nextType);
      return;
    }

    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const prevType = cycleElementBackward(type);
      setLineType(id, prevType);
      return;
    }

    if (e.key === 'Backspace' && text === '') {
      e.preventDefault();
      const newActive = deleteLine(id);
      if (newActive) {
        setTimeout(() => setActiveLine(newActive), 0);
      }
      return;
    }

    // Undo/Redo
    if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      useScreenplayStore.getState().undo();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      useScreenplayStore.getState().redo();
      return;
    }
  }, [id, type, insertLineAfter, deleteLine, setActiveLine, setLineType, pushHistory, selectLine, deleteSelectedLines, clearSelection]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (e.shiftKey) {
      e.preventDefault();
      selectLine(id, true);
    } else {
      setActiveLine(id);
    }
  }, [id, setActiveLine, selectLine]);

  return (
    <div
      className={`group relative flex items-start ${isSelected ? 'bg-[hsl(var(--script-highlight)/0.15)]' : ''}`}
      onClick={handleClick}
    >
      {isActive && !isSelected && (
        <span className="element-indicator absolute -left-20 top-0.5 w-16 text-right select-none opacity-0 group-hover:opacity-100 transition-opacity">
          {ELEMENT_LABELS[type]}
        </span>
      )}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        dir="ltr"
        className={`script-line screenplay-font w-full px-0 py-[1px] ${type}`}
        onCompositionStart={() => { isComposing.current = true; }}
        onCompositionEnd={() => { isComposing.current = false; handleInput(); }}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (!useScreenplayStore.getState().selectedLineIds.size) {
            setActiveLine(id);
          }
        }}
        data-placeholder={isActive && !isSelected ? `${ELEMENT_LABELS[type]}...` : ''}
        style={{ minHeight: '1.2em', direction: 'ltr', textAlign: 'left', unicodeBidi: 'plaintext' }}
      />
    </div>
  );
};

export default React.memo(ScriptLine);
