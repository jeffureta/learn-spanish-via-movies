import { describe, expect, it } from 'vitest';
import { formatSrtTimestamp, formatTimestamp, parseSrt, shiftCues } from './srtParser';

describe('srtParser', () => {
  it('parses standard SRT blocks with UTF-8 Spanish accents and strips HTML tags', () => {
    const raw = `1
00:00:01,250 --> 00:00:03,500
<i>¿Verdad?</i>
Quítese de en medio.

2
00:00:04,000 --> 00:00:06,125
No hay problema, señor.
`;
    const cues = parseSrt(raw);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toEqual({
      index: 1,
      startMs: 1250,
      endMs: 3500,
      text: '¿Verdad? Quítese de en medio.',
    });
    expect(cues[1]).toEqual({
      index: 2,
      startMs: 4000,
      endMs: 6125,
      text: 'No hay problema, señor.',
    });
  });

  it('handles CRLF line endings and UTF-8 BOM', () => {
    const raw = '\uFEFF1\r\n00:01:02,000 --> 00:01:05,500\r\nHola mundo\r\n\r\n';
    const cues = parseSrt(raw);
    expect(cues).toEqual([
      { index: 1, startMs: 62000, endMs: 65500, text: 'Hola mundo' },
    ]);
  });

  it('formats milliseconds to HH:MM:SS and SRT format', () => {
    expect(formatTimestamp(3661000)).toBe('01:01:01');
    expect(formatTimestamp(0)).toBe('00:00:00');
    expect(formatSrtTimestamp(3661250)).toBe('01:01:01,250');
  });

  it('shifts cues by an offset without going below zero', () => {
    const shifted = shiftCues(
      [{ index: 1, startMs: 500, endMs: 2000, text: 'Test' }],
      -1000
    );
    expect(shifted[0].startMs).toBe(0);
    expect(shifted[0].endMs).toBe(1000);
  });
});
