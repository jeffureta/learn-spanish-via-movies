import { describe, expect, it } from 'vitest';
import {
  addWordChunk,
  deleteWordChunk,
  exportProjectJson,
  importProjectJson,
  updateSceneMastery,
} from './projectStore';
import type { MovieProject } from './types';

const makeProject = (): MovieProject => ({
  id: 'p1',
  imdbId: 'tt0095016',
  title: 'Die Hard',
  fpsMilli: 23976,
  dialect: 'latam',
  gapThresholdMs: 10000,
  scenes: [
    { id: 's1', title: 'Scene 1', startMs: 0, endMs: 5000, lines: [], masteryStage: 0 },
  ],
  phrasebook: [],
  updatedAt: '2026-12-22T00:00:00.000Z',
});

describe('projectStore', () => {
  it('adds and deletes a word chunk immutably', () => {
    const p1 = makeProject();
    const p2 = addWordChunk(p1, {
      spanish: 'no hay problema',
      english: 'no problem',
      sceneId: 's1',
      sceneTitle: 'Scene 1',
      timestampMs: 1200,
    });
    expect(p2.phrasebook).toHaveLength(1);
    expect(p1.phrasebook).toHaveLength(0);

    const p3 = deleteWordChunk(p2, p2.phrasebook[0].id);
    expect(p3.phrasebook).toHaveLength(0);
  });

  it('updates mastery stage for a scene', () => {
    const p1 = makeProject();
    const p2 = updateSceneMastery(p1, 's1', 2);
    expect(p2.scenes[0].masteryStage).toBe(2);
  });

  it('exports and imports valid project JSON', () => {
    const p1 = makeProject();
    const json = exportProjectJson(p1);
    const restored = importProjectJson(json);
    expect(restored.imdbId).toBe('tt0095016');
    expect(restored.title).toBe('Die Hard');
  });
});
