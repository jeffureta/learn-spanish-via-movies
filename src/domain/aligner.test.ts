import { describe, expect, it } from 'vitest';
import { alignSubtitles } from './aligner';

describe('alignSubtitles', () => {
  it('pairs overlapping English and Spanish cues and merges split Spanish cues', () => {
    const en = [
      { index: 1, startMs: 1000, endMs: 4000, text: 'Yippee-ki-yay!' },
    ];
    const es = [
      { index: 1, startMs: 1000, endMs: 2400, text: '¡Yippee-ki-yay,' },
      { index: 2, startMs: 2500, endMs: 3900, text: 'hijo de puta!' },
    ];

    const aligned = alignSubtitles(en, es);
    expect(aligned).toHaveLength(1);
    expect(aligned[0].enText).toBe('Yippee-ki-yay!');
    expect(aligned[0].esText).toBe('¡Yippee-ki-yay, hijo de puta!');
    expect(aligned[0].startMs).toBe(1000);
    expect(aligned[0].endMs).toBe(4000);
  });

  it('preserves unmatched English and Spanish cues sorted chronologically', () => {
    const en = [{ index: 1, startMs: 1000, endMs: 2000, text: 'Hello' }];
    const es = [{ index: 1, startMs: 8000, endMs: 9000, text: 'Adiós' }];

    const aligned = alignSubtitles(en, es);
    expect(aligned).toHaveLength(2);
    expect(aligned[0].enText).toBe('Hello');
    expect(aligned[0].esText).toBe('');
    expect(aligned[1].enText).toBe('');
    expect(aligned[1].esText).toBe('Adiós');
  });
});
