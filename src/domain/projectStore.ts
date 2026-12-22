import type { MasteryStage, MovieProject, WordChunk } from './types';

const STORAGE_KEY = 'learn-spanish-via-movies:projects:v1';

export interface AddWordChunkInput {
  spanish: string;
  english: string;
  sceneId: string;
  sceneTitle: string;
  timestampMs: number;
}

export function addWordChunk(project: MovieProject, input: AddWordChunkInput): MovieProject {
  const chunk: WordChunk = {
    id: `chunk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    spanish: input.spanish.trim(),
    english: input.english.trim(),
    sceneId: input.sceneId,
    sceneTitle: input.sceneTitle,
    timestampMs: input.timestampMs,
    movieId: project.id,
    movieTitle: project.title,
    createdAt: new Date().toISOString(),
  };

  return {
    ...project,
    phrasebook: [chunk, ...project.phrasebook],
    updatedAt: new Date().toISOString(),
  };
}

export function deleteWordChunk(project: MovieProject, chunkId: string): MovieProject {
  return {
    ...project,
    phrasebook: project.phrasebook.filter((c) => c.id !== chunkId),
    updatedAt: new Date().toISOString(),
  };
}

export function updateSceneMastery(
  project: MovieProject,
  sceneId: string,
  masteryStage: MasteryStage
): MovieProject {
  return {
    ...project,
    scenes: project.scenes.map((s) => (s.id === sceneId ? { ...s, masteryStage } : s)),
    updatedAt: new Date().toISOString(),
  };
}

export function exportProjectJson(project: MovieProject): string {
  return JSON.stringify(project, null, 2);
}

export function importProjectJson(raw: string): MovieProject {
  const parsed = JSON.parse(raw) as Partial<MovieProject>;
  if (!parsed || typeof parsed.imdbId !== 'string' || !Array.isArray(parsed.scenes)) {
    throw new Error('Invalid movie project JSON file.');
  }
  return {
    id: parsed.id ?? `proj-${Date.now()}`,
    imdbId: parsed.imdbId,
    title: parsed.title ?? parsed.imdbId,
    fpsMilli: parsed.fpsMilli,
    dialect: parsed.dialect ?? 'unknown',
    gapThresholdMs: parsed.gapThresholdMs ?? 10_000,
    scenes: parsed.scenes,
    phrasebook: Array.isArray(parsed.phrasebook) ? parsed.phrasebook : [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadProjectsFromStorage(): MovieProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectsToStorage(projects: MovieProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
