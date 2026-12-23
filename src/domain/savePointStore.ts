import type { MovieProject, SceneSavePoint } from './types';

export const SAVE_POINT_STORAGE_KEY = 'learn-spanish-via-movies:save-point:v1';

export function saveSavePointToStorage(savePoint: SceneSavePoint): void {
  try {
    localStorage.setItem(SAVE_POINT_STORAGE_KEY, JSON.stringify(savePoint));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function loadSavePointFromStorage(projectId?: string): SceneSavePoint | null {
  try {
    const raw = localStorage.getItem(SAVE_POINT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SceneSavePoint>;
    if (!parsed || typeof parsed.projectId !== 'string' || typeof parsed.sceneId !== 'string') {
      return null;
    }
    if (projectId && parsed.projectId !== projectId) {
      return null;
    }
    return {
      projectId: parsed.projectId,
      sceneId: parsed.sceneId,
      lineId: typeof parsed.lineId === 'string' ? parsed.lineId : undefined,
      scrollY: typeof parsed.scrollY === 'number' && Number.isFinite(parsed.scrollY) ? parsed.scrollY : 0,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      isManual: Boolean(parsed.isManual),
    };
  } catch {
    return null;
  }
}

export function encodeSavePointHash(savePoint: SceneSavePoint): string {
  const params = new URLSearchParams();
  params.set('p', savePoint.projectId);
  params.set('s', savePoint.sceneId);
  if (savePoint.lineId) {
    params.set('l', savePoint.lineId);
  }
  params.set('y', String(Math.max(0, Math.round(savePoint.scrollY))));
  return `#${params.toString()}`;
}

export function decodeSavePointHash(hash: string): Partial<SceneSavePoint> | null {
  if (!hash || !hash.startsWith('#')) return null;
  const raw = hash.slice(1);
  if (!raw.includes('=')) return null;

  const params = new URLSearchParams(raw);
  const projectId = params.get('p');
  const sceneId = params.get('s');
  if (!projectId || !sceneId) return null;

  const lineId = params.get('l') ?? undefined;
  const yParam = params.get('y');
  const parsedY = yParam !== null ? Number(yParam) : 0;
  const scrollY = Number.isFinite(parsedY) && parsedY >= 0 ? parsedY : 0;

  return {
    projectId,
    sceneId,
    lineId,
    scrollY,
  };
}

export function syncSavePointToUrl(savePoint: SceneSavePoint): void {
  try {
    const hash = encodeSavePointHash(savePoint);
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  } catch {
    // Ignore history API restrictions gracefully
  }
}

function isValidTarget(projects: MovieProject[], projectId: string, sceneId: string): boolean {
  const project = projects.find((p) => p.id === projectId);
  if (!project) return false;
  return project.scenes.some((s) => s.id === sceneId);
}

export function resolveInitialSavePoint(
  projects: MovieProject[],
  hash?: string
): SceneSavePoint | null {
  if (projects.length === 0) return null;

  const fromHash = hash ? decodeSavePointHash(hash) : null;
  if (
    fromHash?.projectId &&
    fromHash.sceneId &&
    isValidTarget(projects, fromHash.projectId, fromHash.sceneId)
  ) {
    return {
      projectId: fromHash.projectId,
      sceneId: fromHash.sceneId,
      lineId: fromHash.lineId,
      scrollY: fromHash.scrollY ?? 0,
      savedAt: new Date().toISOString(),
      isManual: false,
    };
  }

  const fromStorage = loadSavePointFromStorage();
  if (fromStorage && isValidTarget(projects, fromStorage.projectId, fromStorage.sceneId)) {
    return fromStorage;
  }

  return null;
}

export function findTopVisibleLineId(
  lineElements: Array<{ id: string; top: number }>,
  viewportTop = 0
): string | undefined {
  if (lineElements.length === 0) return undefined;
  const visible = lineElements.find((el) => el.top >= viewportTop);
  return visible ? visible.id : lineElements[lineElements.length - 1].id;
}
