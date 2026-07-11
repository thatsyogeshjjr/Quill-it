import jsPDF from 'jspdf';
import { ScreenplayDocument, ElementType } from '@/types/screenplay';

const PAGE_WIDTH = 8.5; // inches
const PAGE_HEIGHT = 11;
const MARGIN_TOP = 1.0;
const MARGIN_BOTTOM = 1.0;
const MARGIN_LEFT = 1.5;
const MARGIN_RIGHT = 1.0;
const LINE_HEIGHT = 12; // points (12pt font)
const FONT_SIZE = 12;

// Convert inches to points (1 inch = 72 points)
const inToPt = (inches: number) => inches * 72;

const USABLE_WIDTH = inToPt(PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT);
const USABLE_HEIGHT = inToPt(PAGE_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM);
const LINES_PER_PAGE = Math.floor(USABLE_HEIGHT / LINE_HEIGHT);

function getLeftMargin(type: ElementType): number {
  switch (type) {
    case 'scene-heading': return inToPt(MARGIN_LEFT);
    case 'action': return inToPt(MARGIN_LEFT);
    case 'character': return inToPt(3.7);
    case 'parenthetical': return inToPt(3.1);
    case 'dialogue': return inToPt(2.5);
    case 'transition': return inToPt(MARGIN_LEFT);
    case 'centered': return inToPt(PAGE_WIDTH / 2);
    default: return inToPt(MARGIN_LEFT);
  }
}

function getMaxWidth(type: ElementType): number {
  switch (type) {
    case 'dialogue': return inToPt(3.5);
    case 'parenthetical': return inToPt(2.5);
    default: return USABLE_WIDTH;
  }
}

export function exportToPdf(doc: ScreenplayDocument, includeTitlePage: boolean) {
  const pdf = new jsPDF({
    unit: 'pt',
    format: 'letter',
  });

  pdf.setFont('Courier', 'normal');
  pdf.setFontSize(FONT_SIZE);

  let pageNum = 0;

  // Title page
  if (includeTitlePage) {
    const tp = doc.titlePage;
    const centerX = inToPt(PAGE_WIDTH / 2);

    pdf.setFontSize(24);
    pdf.text(tp.title || 'UNTITLED', centerX, inToPt(3.5), { align: 'center' });

    pdf.setFontSize(12);
    pdf.text('Written by', centerX, inToPt(4.2), { align: 'center' });
    pdf.text(tp.writtenBy || '', centerX, inToPt(4.6), { align: 'center' });

    if (tp.basedOn) {
      pdf.text(`Based on ${tp.basedOn}`, centerX, inToPt(5.0), { align: 'center' });
    }

    // Contact info bottom left
    if (tp.contactInfo) {
      const lines = tp.contactInfo.split('\n');
      lines.forEach((line, i) => {
        pdf.text(line, inToPt(MARGIN_LEFT), inToPt(9.5) + i * LINE_HEIGHT);
      });
    }

    // Draft date bottom right
    if (tp.draftDate) {
      pdf.text(tp.draftDate, inToPt(PAGE_WIDTH - MARGIN_RIGHT), inToPt(9.5), { align: 'right' });
    }

    pdf.addPage();
    pageNum = 1;
  }

  // Script pages
  let currentY = inToPt(MARGIN_TOP);
  let currentPage = pageNum + 1;

  const addPageNumber = () => {
    if (currentPage > 1 || !includeTitlePage) {
      pdf.setFontSize(10);
      pdf.text(`${currentPage}.`, inToPt(PAGE_WIDTH - MARGIN_RIGHT), inToPt(0.5), { align: 'right' });
      pdf.setFontSize(FONT_SIZE);
    }
  };

  addPageNumber();

  doc.lines.forEach((line) => {
    const text = line.content;
    if (!text.trim() && line.type === 'action') {
      currentY += LINE_HEIGHT;
      return;
    }

    const leftMargin = getLeftMargin(line.type);
    const maxWidth = getMaxWidth(line.type);

    const displayText = (line.type === 'scene-heading' || line.type === 'character' || line.type === 'transition')
      ? text.toUpperCase()
      : text;

    const wrappedLines = pdf.splitTextToSize(displayText, maxWidth);

    // Check if we need a new page
    if (currentY + wrappedLines.length * LINE_HEIGHT > inToPt(PAGE_HEIGHT - MARGIN_BOTTOM)) {
      // Handle dialogue continuation
      if (line.type === 'dialogue') {
        pdf.text('(MORE)', inToPt(3.7), currentY);
      }

      pdf.addPage();
      currentPage++;
      currentY = inToPt(MARGIN_TOP);
      addPageNumber();

      if (line.type === 'dialogue') {
        // Find the character name
        const lineIdx = doc.lines.findIndex(l => l.id === line.id);
        for (let i = lineIdx - 1; i >= 0; i--) {
          if (doc.lines[i].type === 'character') {
            pdf.text(`${doc.lines[i].content.toUpperCase()} (CONT'D)`, inToPt(3.7), currentY);
            currentY += LINE_HEIGHT;
            break;
          }
        }
      }
    }

    if (line.type === 'transition') {
      wrappedLines.forEach((wl: string) => {
        pdf.text(wl, inToPt(PAGE_WIDTH - MARGIN_RIGHT), currentY, { align: 'right' });
        currentY += LINE_HEIGHT;
      });
    } else if (line.type === 'centered') {
      wrappedLines.forEach((wl: string) => {
        pdf.text(wl, inToPt(PAGE_WIDTH / 2), currentY, { align: 'center' });
        currentY += LINE_HEIGHT;
      });
    } else {
      wrappedLines.forEach((wl: string) => {
        pdf.text(wl, leftMargin, currentY);
        currentY += LINE_HEIGHT;
      });
    }

    // Add spacing after scene headings
    if (line.type === 'scene-heading') {
      currentY += LINE_HEIGHT * 0.5;
    }
  });

  pdf.save(`${doc.titlePage.title || 'screenplay'}.pdf`);
}
