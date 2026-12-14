import { Injectable } from '@angular/core';

import { slugifyHeading } from '../../document/models/document-view.models';
import type { ArtifactAnalysis, FilterSelection, Invariant, Section, TaskItem } from '../models/workspace.models';

const RE_HEAD = /^(#{1,6})\s+(.+?)\s*$/;
const RE_TASK = /^\s*(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s*(.*)$/;
const RE_INVARIANT_START = /<!--\s*INVARIANT\b/g;

interface InvariantStart {
  offset: number;
  line: number;
  match: string;
}

/**
 * Deriva el índice H1–H6 del texto Markdown (US1.1, AC1.1.2). Ignora líneas
 * dentro de bloques de código y citas; genera ids estables y deduplicados que
 * coinciden con los que emite `renderMarkdown`.
 */
@Injectable({ providedIn: 'root' })
export class ArtifactAnalyzerService {
  headings(markdown: string): Section[] {
    const lines = String(markdown ?? '')
      .replace(/\r\n/g, '\n')
      .split('\n');
    const ids = new Map<string, number>();
    const sections: Section[] = [];
    let inFence = false;

    lines.forEach((line, index) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      if (/^\s*>/.test(line)) return;
      const match = line.match(RE_HEAD);
      if (!match) return;
      const title = match[2];
      const slug = slugifyHeading(title);
      const seen = ids.get(slug) ?? 0;
      ids.set(slug, seen + 1);
      const id = seen === 0 ? slug : `${slug}-${seen}`;
      sections.push({ id, title, level: match[1].length, line: index + 1 });
    });

    return sections;
  }

  analyze(markdown: string, contentRevision: string): ArtifactAnalysis {
    const normalized = String(markdown ?? '').replace(/\r\n/g, '\n');
    const lines = normalized.split('\n');
    const lineOffsets: number[] = [];
    let offset = 0;
    lines.forEach((line) => {
      lineOffsets.push(offset);
      offset += line.length + 1;
    });

    const candidates: InvariantStart[] = [];
    const startsPerLine = new Map<number, number>();
    const tasks: TaskItem[] = [];
    let inFence = false;

    lines.forEach((line, lineIndex) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;

      const task = line.match(RE_TASK);
      if (task) {
        tasks.push({
          id: `${contentRevision}:${lineIndex + 1}:task`,
          text: task[2],
          checked: task[1].toLowerCase() === 'x',
          line: lineIndex + 1,
        });
      }

      RE_INVARIANT_START.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = RE_INVARIANT_START.exec(line)) !== null) {
        const lineNumber = lineIndex + 1;
        startsPerLine.set(lineNumber, (startsPerLine.get(lineNumber) ?? 0) + 1);
        candidates.push({
          offset: lineOffsets[lineIndex] + match.index,
          line: lineNumber,
          match: match[0],
        });
      }
    });

    const invariants: Invariant[] = candidates.map((candidate, index) => {
      const next = candidates[index + 1];
      const nextOffset = next?.offset ?? Number.POSITIVE_INFINITY;
      const closeOffset = normalized.indexOf('-->', candidate.offset + candidate.match.length);
      const hasCloseBeforeNext = closeOffset >= 0 && closeOffset < nextOffset;
      const candidateEnd = hasCloseBeforeNext
        ? closeOffset + 3
        : Number.isFinite(nextOffset)
          ? nextOffset
          : normalized.length;
      const finalContentOffset = hasCloseBeforeNext ? closeOffset : Math.max(candidate.offset, candidateEnd - 1);
      const endLine = Math.max(candidate.line, this.lineForOffset(lineOffsets, finalContentOffset));
      const segment = normalized.slice(candidate.offset, candidateEnd);
      const afterMarker = segment.slice(candidate.match.length);
      const colonOffset = afterMarker.indexOf(':');
      const text =
        colonOffset >= 0
          ? afterMarker
              .slice(colonOffset + 1)
              .replace(/-->\s*$/, '')
              .trim()
          : '';
      const sourceLine = lines[candidate.line - 1] ?? '';
      const isSingleCompleteMarker = /^\s*<!--\s*INVARIANT\s*:\s*(.*?)\s*-->\s*$/.test(sourceLine);
      let reason: string | null = null;

      if (colonOffset < 0) reason = "Falta ':' después de INVARIANT.";
      else if (text.length === 0) reason = 'texto vacío';
      else if (!hasCloseBeforeNext) {
        reason = next ? 'Falta cierre --> antes de la siguiente marca.' : 'Falta el cierre -->.';
      } else if (endLine !== candidate.line) reason = 'La marca es multilínea y debe ocupar una sola línea.';
      else if ((startsPerLine.get(candidate.line) ?? 0) > 1) reason = 'Hay varias marcas INVARIANT en la misma línea.';
      else if (!isSingleCompleteMarker) reason = 'La marca debe ocupar toda la línea.';

      return {
        id: `${contentRevision}:${candidate.line}:${index + 1}`,
        text,
        line: candidate.line,
        endLine,
        valid: reason === null,
        reason,
      };
    });

    return {
      contentRevision,
      sections: this.headings(normalized),
      invariants,
      invariantCount: invariants.length,
      tasks,
    };
  }

  filterLines(analysis: ArtifactAnalysis, selection: FilterSelection): number[] {
    if (!selection.pendingTasks && !selection.invariants) return [];
    const taskLines = new Set(analysis.tasks.filter((task) => !task.checked).map((task) => task.line));
    const invariantLines = new Set(analysis.invariants.map((invariant) => invariant.line));
    let lines: number[];
    if (selection.pendingTasks && selection.invariants) {
      lines = [...taskLines].filter((line) => invariantLines.has(line));
    } else {
      lines = [...(selection.pendingTasks ? taskLines : invariantLines)];
    }
    return lines.sort((left, right) => left - right);
  }

  private lineForOffset(lineOffsets: number[], offset: number): number {
    let low = 0;
    let high = lineOffsets.length - 1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      if (lineOffsets[middle] <= offset) low = middle + 1;
      else high = middle - 1;
    }
    return Math.max(1, high + 1);
  }
}
