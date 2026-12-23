// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  decodeSavePointHash,
  encodeSavePointHash,
  findTopVisibleLineId,
  loadSavePointFromStorage,
  resolveInitialSavePoint,
  saveSavePointToStorage,
  syncSavePointToUrl,
} from './savePointStore';
import type { MovieProject, SceneSavePoint } from './types';

const makeProjects = (): MovieProject[] => [
  {
    id: 'proj-1',
    imdbId: 'tt0110912',
    title: 'Pulp Fiction',
    fpsMilli: 23976,
    dialect: 'latam',
    gapThresholdMs: 10_000,
    updatedAt: '2026-12-22T00:00:00.000Z',
    phrasebook: [],
    scenes: [
      {
        id: 'scene-1',
        title: 'Scene 1',
        startMs: 0,
        endMs: 5000,
        masteryStage: 0,
        lines: [
          { id: 'line-1', startMs: 0, endMs: 2000, enText: 'Hello', esText: 'Hola' },
        ],
      },
      {
        id: 'scene-2',
        title: 'Scene 2',
        startMs: 20_000,
        endMs: 30_000,
        masteryStage: 1,
        lines: [
          { id: 'line-2', startMs: 20_000, endMs: 22_000, enText: 'Wait', esText: 'Espera' },
          { id: 'line-3', startMs: 23_000, endMs: 25_000, enText: 'Okay', esText: 'Vale' },
        ],
      },
    ],
  },
];

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('savePointStore', () => {
  it('saves and loads a save point from localStorage', () => {
    const sp: SceneSavePoint = {
      projectId: 'proj-1',
      sceneId: 'scene-2',
      lineId: 'line-3',
      scrollY: 420,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: true,
    };

    saveSavePointToStorage(sp);
    expect(loadSavePointFromStorage()).toEqual(sp);
    expect(loadSavePointFromStorage('proj-1')).toEqual(sp);
    expect(loadSavePointFromStorage('other-project')).toBeNull();
  });

  it('encodes and decodes URL hash fragments accurately', () => {
    const sp: SceneSavePoint = {
      projectId: 'proj-1',
      sceneId: 'scene-2',
      lineId: 'line-3',
      scrollY: 315,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: false,
    };

    const hash = encodeSavePointHash(sp);
    expect(hash).toBe('#p=proj-1&s=scene-2&l=line-3&y=315');

    const decoded = decodeSavePointHash(hash);
    expect(decoded).toEqual({
      projectId: 'proj-1',
      sceneId: 'scene-2',
      lineId: 'line-3',
      scrollY: 315,
    });
  });

  it('returns null for invalid or unrelated URL hashes', () => {
    expect(decodeSavePointHash('')).toBeNull();
    expect(decodeSavePointHash('#section-top')).toBeNull();
    expect(decodeSavePointHash('#p=proj-1')).toBeNull();
  });

  it('syncs save point to window URL hash using replaceState', () => {
    const sp: SceneSavePoint = {
      projectId: 'proj-1',
      sceneId: 'scene-2',
      lineId: 'line-2',
      scrollY: 120,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: true,
    };
    syncSavePointToUrl(sp);
    expect(window.location.hash).toBe('#p=proj-1&s=scene-2&l=line-2&y=120');
  });

  it('resolves initial save point with URL hash taking priority over localStorage', () => {
    const projects = makeProjects();
    saveSavePointToStorage({
      projectId: 'proj-1',
      sceneId: 'scene-1',
      lineId: 'line-1',
      scrollY: 10,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: false,
    });

    const resolved = resolveInitialSavePoint(projects, '#p=proj-1&s=scene-2&l=line-3&y=280');
    expect(resolved?.sceneId).toBe('scene-2');
    expect(resolved?.lineId).toBe('line-3');
    expect(resolved?.scrollY).toBe(280);
  });

  it('falls back to localStorage when URL hash is missing or points to a deleted scene', () => {
    const projects = makeProjects();
    const stored: SceneSavePoint = {
      projectId: 'proj-1',
      sceneId: 'scene-2',
      lineId: 'line-2',
      scrollY: 200,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: true,
    };
    saveSavePointToStorage(stored);

    expect(resolveInitialSavePoint(projects, '')).toEqual(stored);
    expect(resolveInitialSavePoint(projects, '#p=proj-1&s=missing-scene&y=99')).toEqual(stored);
  });

  it('returns null when neither hash nor localStorage matches an existing project and scene', () => {
    const projects = makeProjects();
    saveSavePointToStorage({
      projectId: 'deleted-proj',
      sceneId: 'scene-1',
      scrollY: 0,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: false,
    });
    expect(resolveInitialSavePoint(projects, '#p=deleted-proj&s=scene-1')).toBeNull();
  });

  it('finds the top visible subtitle line id', () => {
    const elements = [
      { id: 'line-1', top: -120 },
      { id: 'line-2', top: 40 },
      { id: 'line-3', top: 210 },
    ];
    expect(findTopVisibleLineId(elements, 0)).toBe('line-2');
    expect(findTopVisibleLineId(elements, 100)).toBe('line-3');
    expect(findTopVisibleLineId([], 0)).toBeUndefined();
  });
});
