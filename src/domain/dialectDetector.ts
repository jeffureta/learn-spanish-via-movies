import type { SpanishDialect } from './types';

const SPAIN_PATTERNS = [
  /\(europeo\)/i,
  /\beuropeo\b/i,
  /\bcastellano\b/i,
  /\bes[-_.]?es\b/i,
  /la[\s._-]+jungla[\s._-]+de[\s._-]+cristal/i,
  /\bspain\b/i,
];

const LATAM_PATTERNS = [
  /\blatino\b/i,
  /\blatam\b/i,
  /\bes[-_.]?la\b/i,
  /\bmx\b/i,
  /duro[\s._-]+de[\s._-]+matar/i,
  /\blatin\b/i,
];

export function detectSpanishDialect(fileName: string): SpanishDialect {
  if (SPAIN_PATTERNS.some((re) => re.test(fileName))) return 'spain';
  if (LATAM_PATTERNS.some((re) => re.test(fileName))) return 'latam';
  return 'unknown';
}

export function formatFps(fpsMilli?: number): string {
  if (!fpsMilli || !Number.isFinite(fpsMilli)) return 'Unknown FPS';
  const fps = fpsMilli / 1000;
  return `${Number(fps.toFixed(3))} fps`;
}

export function dialectLabel(dialect: SpanishDialect): string {
  switch (dialect) {
    case 'spain':
      return 'Spain (Castilian)';
    case 'latam':
      return 'Latin America';
    default:
      return 'Unknown dialect';
  }
}
