import type { AlignedLine, SubtitleCue } from './types';

function overlapMs(a: SubtitleCue, b: SubtitleCue, toleranceMs: number): number {
  const start = Math.max(a.startMs - toleranceMs, b.startMs);
  const end = Math.min(a.endMs + toleranceMs, b.endMs);
  return Math.max(0, end - start);
}

export function alignSubtitles(
  enCues: SubtitleCue[],
  esCues: SubtitleCue[],
  toleranceMs = 350
): AlignedLine[] {
  const usedEs = new Set<number>();
  const lines: AlignedLine[] = [];

  enCues.forEach((en, enIdx) => {
    const matchedEs: SubtitleCue[] = [];

    esCues.forEach((es, esIdx) => {
      if (usedEs.has(esIdx)) return;
      if (overlapMs(en, es, toleranceMs) > 0) {
        matchedEs.push(es);
        usedEs.add(esIdx);
      }
    });

    lines.push({
      id: `line-en-${enIdx}-${en.startMs}`,
      startMs: en.startMs,
      endMs: en.endMs,
      enText: en.text,
      esText: matchedEs.map((c) => c.text).join(' '),
    });
  });

  esCues.forEach((es, esIdx) => {
    if (usedEs.has(esIdx)) return;
    lines.push({
      id: `line-es-${esIdx}-${es.startMs}`,
      startMs: es.startMs,
      endMs: es.endMs,
      enText: '',
      esText: es.text,
    });
  });

  return lines.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
}
