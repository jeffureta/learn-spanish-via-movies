import { describe, expect, it } from 'vitest';
import { detectSpanishDialect, formatFps } from './dialectDetector';

describe('dialectDetector', () => {
  it('detects Castilian Spain tags', () => {
    expect(detectSpanishDialect('Die.Hard.1988.BluRay.SPA.(Europeo).srt')).toBe('spain');
    expect(detectSpanishDialect('La.jungla.de.cristal.1988.srt')).toBe('spain');
    expect(detectSpanishDialect('Movie.es-ES.srt')).toBe('spain');
  });

  it('detects Latin American tags', () => {
    expect(detectSpanishDialect('Duro.de.matar.1988.Latino.srt')).toBe('latam');
    expect(detectSpanishDialect('Die.Hard.1988.es-LA.srt')).toBe('latam');
    expect(detectSpanishDialect('Movie.MX.srt')).toBe('latam');
  });

  it('returns unknown when no dialect indicator is found', () => {
    expect(detectSpanishDialect('Die.Hard.1988.spa.srt')).toBe('unknown');
  });

  it('formats fpsMilli cleanly', () => {
    expect(formatFps(23976)).toBe('23.976 fps');
    expect(formatFps(29970)).toBe('29.97 fps');
    expect(formatFps(undefined)).toBe('Unknown FPS');
  });
});
