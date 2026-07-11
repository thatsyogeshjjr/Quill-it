import { ScreenplayDocument, ScriptLine, createLine, createDefaultDocument } from '@/types/screenplay';

export function exportFountain(doc: ScreenplayDocument): string {
  const lines: string[] = [];

  // Title page
  lines.push(`Title: ${doc.titlePage.title}`);
  lines.push(`Credit: Written by`);
  lines.push(`Author: ${doc.titlePage.writtenBy}`);
  if (doc.titlePage.basedOn) lines.push(`Source: ${doc.titlePage.basedOn}`);
  lines.push(`Draft date: ${doc.titlePage.draftDate}`);
  if (doc.titlePage.contactInfo) lines.push(`Contact: ${doc.titlePage.contactInfo}`);
  lines.push('');
  lines.push('===');
  lines.push('');

  doc.lines.forEach((line) => {
    switch (line.type) {
      case 'scene-heading':
        lines.push(line.content.toUpperCase());
        lines.push('');
        break;
      case 'action':
        lines.push(line.content);
        lines.push('');
        break;
      case 'character':
        lines.push(line.content.toUpperCase());
        break;
      case 'parenthetical': {
        const pContent = line.content.startsWith('(') ? line.content : `(${line.content})`;
        lines.push(pContent);
        break;
      }
      case 'dialogue':
        lines.push(line.content);
        lines.push('');
        break;
      case 'transition':
        lines.push(`> ${line.content.toUpperCase()}`);
        lines.push('');
        break;
      case 'centered':
        lines.push(`> ${line.content} <`);
        lines.push('');
        break;
    }
  });

  return lines.join('\n');
}

export function importFountain(text: string): ScreenplayDocument {
  const doc = createDefaultDocument();
  doc.lines = [];

  const rawLines = text.split('\n');
  let inTitlePage = true;
  let i = 0;

  // Parse title page
  while (i < rawLines.length) {
    const line = rawLines[i].trim();
    if (line === '===') {
      inTitlePage = false;
      i++;
      break;
    }
    if (line === '') {
      i++;
      continue;
    }

    const match = line.match(/^(Title|Credit|Author|Source|Draft date|Contact):\s*(.*)$/i);
    if (match) {
      const key = match[1].toLowerCase();
      const val = match[2];
      if (key === 'title') doc.titlePage.title = val;
      else if (key === 'author') doc.titlePage.writtenBy = val;
      else if (key === 'source') doc.titlePage.basedOn = val;
      else if (key === 'draft date') doc.titlePage.draftDate = val;
      else if (key === 'contact') doc.titlePage.contactInfo = val;
    }
    i++;
  }

  // Parse script body
  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    // Scene heading
    if (/^(INT\.|EXT\.|INT\.\/EXT\.|I\/E\.)/.test(trimmed.toUpperCase())) {
      doc.lines.push(createLine('scene-heading', trimmed));
      i++;
      continue;
    }

    // Transition
    if (trimmed.startsWith('>') && !trimmed.endsWith('<')) {
      doc.lines.push(createLine('transition', trimmed.slice(1).trim()));
      i++;
      continue;
    }

    // Centered
    if (trimmed.startsWith('>') && trimmed.endsWith('<')) {
      doc.lines.push(createLine('centered', trimmed.slice(1, -1).trim()));
      i++;
      continue;
    }

    // Character (all caps, followed by dialogue)
    if (trimmed === trimmed.toUpperCase() && /^[A-Z]/.test(trimmed) && trimmed.length > 1) {
      doc.lines.push(createLine('character', trimmed));
      i++;
      // Check for parenthetical and dialogue
      while (i < rawLines.length) {
        const next = rawLines[i].trim();
        if (next === '') break;
        if (next.startsWith('(') && next.endsWith(')')) {
          doc.lines.push(createLine('parenthetical', next));
        } else {
          doc.lines.push(createLine('dialogue', next));
        }
        i++;
      }
      continue;
    }

    // Default: action
    doc.lines.push(createLine('action', trimmed));
    i++;
  }

  if (doc.lines.length === 0) {
    doc.lines.push(createLine('scene-heading', ''));
  }

  return doc;
}
