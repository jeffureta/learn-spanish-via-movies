import type { SubtitleCue } from './types';

const TIMESTAMP_RE =
  /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})/;

function toMs(h: string, m: string, s: string, ms: string): number {
  return (
    Number(h) * 3_600_000 +
    Number(m) * 60_000 +
    Number(s) * 1_000 +
    Number(ms)
  );
}

function stripTags(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/\{\\[^}]+\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseSrt(raw: string): SubtitleCue[] {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 2) continue;

    let timeLineIdx = 0;
    if (!TIMESTAMP_RE.test(lines[0]) && TIMESTAMP_RE.test(lines[1] ?? '')) {
      timeLineIdx = 1;
    }

    const match = TIMESTAMP_RE.exec(lines[timeLineIdx]);
    if (!match) continue;

    const indexCandidate = timeLineIdx === 1 ? Number(lines[0].trim()) : cues.length + 1;
    const index = Number.isFinite(indexCandidate) && indexCandidate > 0 ? indexCandidate : cues.length + 1;
    const startMs = toMs(match[1], match[2], match[3], match[4]);
    const endMs = toMs(match[5], match[6], match[7], match[8]);
    const text = stripTags(lines.slice(timeLineIdx + 1).join(' '));

    if (!text) continue;

    cues.push({ index, startMs, endMs, text });
  }

  return cues;
}

export function formatTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(clamped / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatSrtTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const millis = clamped % 1000;
  return `${formatTimestamp(clamped)},${String(millis).padStart(3, '0')}`;
}

export function shiftCues(cues: SubtitleCue[], offsetMs: number): SubtitleCue[] {
  return cues.map((cue) => ({
    ...cue,
    startMs: Math.max(0, cue.startMs + offsetMs),
    endMs: Math.max(0, cue.endMs + offsetMs),
  }));
}
