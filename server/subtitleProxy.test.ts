import { describe, expect, it, vi } from 'vitest';
import {
  decodeSubtitleBytes,
  downloadSubtitle,
  searchSubtitles,
} from './subtitleProxy';

describe('subtitleProxy', () => {
  it('filters Stremio response to English and Spanish tracks with dialect metadata', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        subtitles: [
          {
            id: '1',
            lang: 'eng',
            subtitleFileName: 'Die.Hard.1988.BluRay.eng.srt',
            fpsMilli: 23976,
            url: 'https://example.com/en.srt',
          },
          {
            id: '2',
            lang: 'spa',
            subtitleFileName: 'La.jungla.de.cristal.1988.(Europeo).srt',
            fpsMilli: 23976,
            url: 'https://example.com/es-eu.srt',
          },
          {
            id: '3',
            lang: 'fra',
            subtitleFileName: 'Die.Hard.1988.fra.srt',
            url: 'https://example.com/fr.srt',
          },
        ],
      }),
    });

    const result = await searchSubtitles(
      { imdbId: 'tt0095016', provider: 'stremio' },
      mockFetch as unknown as typeof fetch
    );

    expect(result.eng).toHaveLength(1);
    expect(result.spa).toHaveLength(1);
    expect(result.spa[0].dialect).toBe('spain');
    expect(result.spa[0].fpsMilli).toBe(23976);
  });

  it('decodes valid UTF-8 subtitle bytes accurately', () => {
    const bytes = new TextEncoder().encode('¿Verdad? Quítese, señor.');
    expect(decodeSubtitleBytes(bytes.buffer)).toBe('¿Verdad? Quítese, señor.');
  });

  it('falls back to windows-1252 when bytes are not valid UTF-8', () => {
    // 0xBF = ¿, 0xF1 = ñ in Windows-1252
    const bytes = new Uint8Array([0xbf, 0x6e, 0x69, 0xf1, 0x6f, 0x3f]);
    expect(decodeSubtitleBytes(bytes.buffer)).toBe('¿niño?');
  });

  it('sends a custom User-Agent when downloading subtitles', async () => {
    const sample = new TextEncoder().encode('1\n00:00:01,000 --> 00:00:02,000\nHola');
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => sample.buffer,
    });

    const text = await downloadSubtitle(
      'https://example.com/es.srt',
      mockFetch as unknown as typeof fetch
    );

    expect(text).toContain('Hola');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://example.com/es.srt',
      expect.objectContaining({
        headers: expect.objectContaining({
          'User-Agent': expect.stringContaining('LearnSpanishViaMovies'),
        }),
      })
    );
  });
});
