import React, { useState } from 'react';
import { useScreenplayStore } from '@/store/screenplayStore';
import { exportToPdf } from '@/utils/pdfExport';
import { exportFountain, importFountain } from '@/utils/fountain';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const MenuBar: React.FC = () => {
  const store = useScreenplayStore();
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);

  const handleNew = () => {
    if (confirm('Create a new screenplay? Unsaved changes will be lost.')) {
      store.newDocument();
    }
  };

  const handleSave = () => {
    const data = JSON.stringify(store.document);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${store.fileName}.trelby`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpen = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.trelby,.json,.fountain';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      if (file.name.endsWith('.fountain')) {
        const doc = importFountain(text);
        store.loadDocument(doc);
        store.setFileName(file.name.replace('.fountain', ''));
      } else {
        const doc = JSON.parse(text);
        store.loadDocument(doc);
        store.setFileName(file.name.replace(/\.(trelby|json)$/, ''));
      }
    };
    input.click();
  };

  const handleExportPdf = () => {
    exportToPdf(store.document, store.showTitlePage);
  };

  const handleExportFountain = () => {
    const text = exportFountain(store.document);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${store.fileName}.fountain`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex items-center h-9 bg-[hsl(var(--toolbar-bg))] border-b border-[hsl(var(--toolbar-border))] px-2">
        <Menubar className="border-0 bg-transparent h-8 p-0 space-x-0">
          <MenubarMenu>
            <MenubarTrigger className="text-xs font-medium px-3 py-1 rounded-sm data-[state=open]:bg-accent">File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={handleNew}>New <MenubarShortcut>⌘N</MenubarShortcut></MenubarItem>
              <MenubarItem onClick={handleOpen}>Open... <MenubarShortcut>⌘O</MenubarShortcut></MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={handleSave}>Save <MenubarShortcut>⌘S</MenubarShortcut></MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={handleExportPdf}>Export PDF</MenubarItem>
              <MenubarItem onClick={handleExportFountain}>Export Fountain</MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger className="text-xs font-medium px-3 py-1 rounded-sm data-[state=open]:bg-accent">Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => store.undo()}>Undo <MenubarShortcut>⌘Z</MenubarShortcut></MenubarItem>
              <MenubarItem onClick={() => store.redo()}>Redo <MenubarShortcut>⇧⌘Z</MenubarShortcut></MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger className="text-xs font-medium px-3 py-1 rounded-sm data-[state=open]:bg-accent">View</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => store.toggleDarkMode()}>
                {store.isDarkMode ? 'Light Mode' : 'Dark Mode'}
              </MenubarItem>
              <MenubarItem onClick={() => store.toggleRuler()}>
                {store.showRuler ? 'Hide Ruler' : 'Show Ruler'}
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={() => store.setZoom(store.zoom + 10)}>Zoom In</MenubarItem>
              <MenubarItem onClick={() => store.setZoom(store.zoom - 10)}>Zoom Out</MenubarItem>
              <MenubarItem onClick={() => store.setZoom(100)}>Reset Zoom</MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger className="text-xs font-medium px-3 py-1 rounded-sm data-[state=open]:bg-accent">Script</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => store.toggleTitlePage()}>
                {store.showTitlePage ? 'Hide Title Page' : 'Edit Title Page'}
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger className="text-xs font-medium px-3 py-1 rounded-sm data-[state=open]:bg-accent">Help</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => setShowShortcuts(true)}>Keyboard Shortcuts</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>

        <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
          <span>{store.fileName}</span>
        </div>
      </div>

      <Dialog open={showShortcuts} onOpenChange={setShowShortcuts}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Keyboard Shortcuts</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            {[
              ['Enter', 'Next element (auto-detect)'],
              ['Tab', 'Cycle element type forward'],
              ['Shift + Tab', 'Cycle element type backward'],
              ['⌘/Ctrl + Z', 'Undo'],
              ['⌘/Ctrl + Shift + Z', 'Redo'],
              ['Backspace (empty line)', 'Delete line'],
            ].map(([key, desc]) => (
              <div key={key} className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">{desc}</span>
                <kbd className="px-2 py-0.5 bg-muted rounded text-xs font-mono">{key}</kbd>
              </div>
            ))}
            <div className="pt-2 text-muted-foreground text-xs">
              <p>Type "INT." or "EXT." to auto-detect Scene Heading.</p>
              <p>ALL CAPS text in Action auto-detects as Character.</p>
              <p>After Character → auto-switches to Dialogue.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MenuBar;
