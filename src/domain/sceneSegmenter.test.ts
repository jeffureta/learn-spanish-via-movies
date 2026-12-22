import { describe, expect, it } from 'vitest';
import { mergeScenes, renameScene, segmentIntoScenes, splitScene } from './sceneSegmenter';

const makeLine = (id: string, startMs: number, endMs: number, en = 'Hi', es = 'Hola') => ({
  id,
  startMs,
  endMs,
  enText: en,
  esText: es,
});

describe('sceneSegmenter', () => {
  it('groups lines into scenes using a silence gap threshold', () => {
    const lines = [
      makeLine('l1', 1000, 3000),
      makeLine('l2', 4000, 6000),
      makeLine('l3', 20000, 22000),
      makeLine('l4', 23000, 25000),
    ];

    const scenes = segmentIntoScenes(lines, 10_000);
    expect(scenes).toHaveLength(2);
    expect(scenes[0].lines).toHaveLength(2);
    expect(scenes[0].startMs).toBe(1000);
    expect(scenes[0].endMs).toBe(6000);
    expect(scenes[1].lines).toHaveLength(2);
    expect(scenes[1].startMs).toBe(20000);
    expect(scenes[1].endMs).toBe(25000);
    expect(scenes[0].masteryStage).toBe(0);
  });

  it('splits a scene at the given line index', () => {
    const lines = [makeLine('l1', 1000, 2000), makeLine('l2', 3000, 4000), makeLine('l3', 5000, 6000)];
    const scenes = segmentIntoScenes(lines, 10_000);
    const updated = splitScene(scenes, scenes[0].id, 2);

    expect(updated).toHaveLength(2);
    expect(updated[0].lines.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(updated[1].lines.map((l) => l.id)).toEqual(['l3']);
  });

  it('merges two adjacent scenes and preserves mastery max', () => {
    const lines = [makeLine('l1', 1000, 2000), makeLine('l2', 20000, 22000)];
    const scenes = segmentIntoScenes(lines, 10_000);
    scenes[0].masteryStage = 2;
    scenes[1].masteryStage = 1;

    const merged = mergeScenes(scenes, scenes[0].id, scenes[1].id);
    expect(merged).toHaveLength(1);
    expect(merged[0].lines).toHaveLength(2);
    expect(merged[0].startMs).toBe(1000);
    expect(merged[0].endMs).toBe(22000);
    expect(merged[0].masteryStage).toBe(2);
  });

  it('renames a scene', () => {
    const scenes = segmentIntoScenes([makeLine('l1', 1000, 2000)], 10_000);
    const renamed = renameScene(scenes, scenes[0].id, 'Airport Arrival');
    expect(renamed[0].title).toBe('Airport Arrival');
  });
});
