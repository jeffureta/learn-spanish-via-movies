import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Clapperboard, ListVideo, PlusCircle } from 'lucide-react';
import { alignSubtitles } from './domain/aligner';
import { dialectLabel, formatFps } from './domain/dialectDetector';
import {
  addWordChunk,
  deleteWordChunk,
  exportProjectJson,
  importProjectJson,
  loadProjectsFromStorage,
  saveProjectsToStorage,
  updateSceneMastery,
} from './domain/projectStore';
import {
  findTopVisibleLineId,
  resolveInitialSavePoint,
  saveSavePointToStorage,
  syncSavePointToUrl,
} from './domain/savePointStore';
import { mergeScenes, renameScene, segmentIntoScenes, splitScene } from './domain/sceneSegmenter';
import { parseSrt } from './domain/srtParser';
import type { MasteryStage, MovieProject, SceneSavePoint, SpanishDialect } from './domain/types';
import { LocalVideoPlayer } from './components/LocalVideoPlayer';
import { PhrasebookView } from './components/PhrasebookView';
import { SceneSidebar } from './components/SceneSidebar';
import { SceneStudyView } from './components/SceneStudyView';
import { SubtitleLoader } from './components/SubtitleLoader';

type ViewMode = 'loader' | 'study' | 'phrasebook';

export function App() {
  const initialData = useMemo(() => {
    const loaded = loadProjectsFromStorage();
    const initialSp = resolveInitialSavePoint(loaded, window.location.hash);
    return { loaded, initialSp };
  }, []);

  const [projects, setProjects] = useState<MovieProject[]>(initialData.loaded);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialData.initialSp?.projectId ?? initialData.loaded[0]?.id ?? null
  );
  const [activeSceneId, setActiveSceneId] = useState<string>(
    initialData.initialSp?.sceneId ?? ''
  );
  const [savePoint, setSavePoint] = useState<SceneSavePoint | null>(initialData.initialSp);
  const [view, setView] = useState<ViewMode>(
    initialData.loaded.length > 0 ? 'study' : 'loader'
  );
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isSceneDrawerOpen, setIsSceneDrawerOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasRestoredScrollRef = useRef(false);

  const readCurrentLineId = useCallback((): string | undefined => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-line-id]'));
    const rects = nodes.map((el) => ({
      id: el.dataset.lineId ?? '',
      top: typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect().top : 0,
    })).filter((item) => item.id);
    return findTopVisibleLineId(rects, 0);
  }, []);

  const restoreScrollToSavePoint = useCallback((sp: SceneSavePoint | null) => {
    if (!sp) return;
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      if (sp.lineId) {
        const target = document.querySelector<HTMLElement>(`[data-line-id="${sp.lineId}"]`);
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'start' });
          return;
        }
      }
      if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: sp.scrollY, behavior: 'auto' });
      }
    } catch {
      // Ignore scroll errors in restricted environments
    }
  }, []);

  useEffect(() => {
    saveProjectsToStorage(projects);
  }, [projects]);

  useEffect(() => {
    if (view !== 'study' || hasRestoredScrollRef.current || !initialData.initialSp) return;
    hasRestoredScrollRef.current = true;
    restoreScrollToSavePoint(initialData.initialSp);
  }, [view, initialData.initialSp, restoreScrollToSavePoint]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const activeScene = useMemo(() => {
    if (!activeProject) return null;
    return (
      activeProject.scenes.find((s) => s.id === activeSceneId) ??
      activeProject.scenes[0] ??
      null
    );
  }, [activeProject, activeSceneId]);

  const allLines = useMemo(
    () => activeProject?.scenes.flatMap((s) => s.lines) ?? [],
    [activeProject]
  );

  const updateActiveProject = (updater: (project: MovieProject) => MovieProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProjectId ? updater(p) : p))
    );
  };

  const handleLoadProject = (params: {
    imdbId: string;
    title: string;
    enSrt: string;
    esSrt: string;
    fpsMilli?: number;
    dialect: SpanishDialect;
  }) => {
    const enCues = parseSrt(params.enSrt);
    const esCues = parseSrt(params.esSrt);
    const aligned = alignSubtitles(enCues, esCues);
    const scenes = segmentIntoScenes(aligned, 10_000);

    const project: MovieProject = {
      id: `proj-${Date.now()}`,
      imdbId: params.imdbId,
      title: params.title,
      fpsMilli: params.fpsMilli,
      dialect: params.dialect,
      gapThresholdMs: 10_000,
      scenes,
      phrasebook: [],
      updatedAt: new Date().toISOString(),
    };

    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    setActiveSceneId(scenes[0]?.id ?? '');
    setView('study');
  };

  const handleSeekVideo = (ms: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = ms / 1000;
    videoRef.current.play().catch(() => {});
  };

  const handleExportJson = () => {
    if (!activeProject) return;
    const blob = new Blob([exportProjectJson(activeProject)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.imdbId}-spanish-study.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (raw: string) => {
    try {
      const imported = importProjectJson(raw);
      setProjects((prev) => [imported, ...prev]);
      setActiveProjectId(imported.id);
      setActiveSceneId(imported.scenes[0]?.id ?? '');
      setView('study');
    } catch {
      // Invalid JSON ignored safely
    }
  };

  const persistSavePoint = useCallback(
    (sceneId: string, isManual: boolean) => {
      if (!activeProject || !sceneId) return;
      const next: SceneSavePoint = {
        projectId: activeProject.id,
        sceneId,
        lineId: readCurrentLineId(),
        scrollY: typeof window.scrollY === 'number' ? Math.max(0, Math.round(window.scrollY)) : 0,
        savedAt: new Date().toISOString(),
        isManual,
      };
      saveSavePointToStorage(next);
      syncSavePointToUrl(next);
      if (isManual) {
        setSavePoint(next);
      }
    },
    [activeProject, readCurrentLineId]
  );

  // Flush save point on Chrome lifecycle events (visibilitychange & pagehide) and throttled scroll
  useEffect(() => {
    if (view !== 'study' || !activeProject || !activeScene) return;

    const flush = () => {
      if (savePoint?.isManual && savePoint.sceneId !== activeScene.id) {
        // Keep manual save point pinned if user is only peeking at another scene
        saveSavePointToStorage(savePoint);
        syncSavePointToUrl(savePoint);
        return;
      }
      persistSavePoint(activeScene.id, Boolean(savePoint?.isManual && savePoint.sceneId === activeScene.id));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    let timer: number | undefined;
    const handleScroll = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(flush, 250);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flush);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [view, activeProject, activeScene, savePoint, persistSavePoint]);

  const savedSceneTitle = useMemo(() => {
    if (!activeProject || !savePoint || savePoint.projectId !== activeProject.id) return undefined;
    return activeProject.scenes.find((s) => s.id === savePoint.sceneId)?.title;
  }, [activeProject, savePoint]);

  const handleSetSavePoint = () => {
    if (!activeScene) return;
    persistSavePoint(activeScene.id, true);
  };

  const handleResumeSavePoint = () => {
    if (!savePoint) return;
    setActiveProjectId(savePoint.projectId);
    setActiveSceneId(savePoint.sceneId);
    setView('study');
    window.setTimeout(() => restoreScrollToSavePoint(savePoint), 0);
  };

  const activeSceneIdx = activeProject && activeScene
    ? activeProject.scenes.findIndex((s) => s.id === activeScene.id)
    : -1;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          {view === 'study' && activeProject && (
            <button
              className="btn btn-sm mobile-scenes-btn"
              onClick={() => setIsSceneDrawerOpen((prev) => !prev)}
              aria-label="Scenes"
            >
              <ListVideo size={16} />
              <span>Scenes</span>
            </button>
          )}
          <Clapperboard size={20} color="var(--accent)" />
          <span>Learn <span className="accent">Spanish</span> via Movies</span>
          {activeProject && view !== 'loader' && (
            <span className="badge topbar-badge" style={{ marginLeft: 8 }}>
              {activeProject.title} · {formatFps(activeProject.fpsMilli)} · {dialectLabel(activeProject.dialect)}
            </span>
          )}
        </div>

        <nav className="nav-tabs">
          <button
            className={`tab-btn ${view === 'loader' ? 'active' : ''}`}
            onClick={() => setView('loader')}
          >
            <PlusCircle size={15} /> Load Movie
          </button>
          {activeProject && (
            <>
              <button
                className={`tab-btn ${view === 'study' ? 'active' : ''}`}
                onClick={() => setView('study')}
              >
                <Clapperboard size={15} /> Study Scenes
              </button>
              <button
                className={`tab-btn ${view === 'phrasebook' ? 'active' : ''}`}
                onClick={() => setView('phrasebook')}
              >
                <BookOpen size={15} /> Phrasebook ({activeProject.phrasebook.length})
              </button>
            </>
          )}
        </nav>
      </header>

      {view === 'loader' && <SubtitleLoader onLoadProject={handleLoadProject} />}

      {view === 'phrasebook' && activeProject && (
        <PhrasebookView
          chunks={activeProject.phrasebook}
          onDeleteChunk={(chunkId) =>
            updateActiveProject((p) => deleteWordChunk(p, chunkId))
          }
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />
      )}

      {view === 'study' && activeProject && activeScene && (
        <div className="workspace">
          {isSceneDrawerOpen && (
            <div
              className="drawer-backdrop"
              onClick={() => setIsSceneDrawerOpen(false)}
              aria-hidden="true"
            />
          )}
          <div
            className={`scene-drawer ${isSceneDrawerOpen ? 'open' : ''}`}
            data-testid="scene-drawer"
          >
            <SceneSidebar
              scenes={activeProject.scenes}
              activeSceneId={activeScene.id}
              savePointSceneId={savePoint?.projectId === activeProject.id ? savePoint.sceneId : undefined}
              gapThresholdMs={activeProject.gapThresholdMs}
              onSelectScene={(sceneId) => {
                setActiveSceneId(sceneId);
                setIsSceneDrawerOpen(false);
                if (!savePoint?.isManual) {
                  persistSavePoint(sceneId, false);
                }
              }}
              onChangeGap={(gapMs) =>
                updateActiveProject((p) => {
                  const lines = p.scenes.flatMap((s) => s.lines);
                  const scenes = segmentIntoScenes(lines, gapMs);
                  return { ...p, gapThresholdMs: gapMs, scenes };
                })
              }
            />
          </div>

          <main className="main-pane">
            <LocalVideoPlayer
              videoRef={videoRef}
              videoUrl={videoUrl}
              allLines={allLines}
              onLoadVideoFile={(file) => {
                if (videoUrl) URL.revokeObjectURL(videoUrl);
                setVideoUrl(URL.createObjectURL(file));
              }}
            />

            <SceneStudyView
              scene={activeScene}
              hasNextScene={activeSceneIdx >= 0 && activeSceneIdx < activeProject.scenes.length - 1}
              hasVideoLoaded={Boolean(videoUrl)}
              isSavePointScene={Boolean(
                savePoint &&
                  savePoint.projectId === activeProject.id &&
                  savePoint.sceneId === activeScene.id
              )}
              savedSceneTitle={savedSceneTitle}
              onSetSavePoint={handleSetSavePoint}
              onResumeSavePoint={savePoint ? handleResumeSavePoint : undefined}
              onUpdateMastery={(stage: MasteryStage) =>
                updateActiveProject((p) => updateSceneMastery(p, activeScene.id, stage))
              }
              onRenameScene={(newTitle) =>
                updateActiveProject((p) => ({
                  ...p,
                  scenes: renameScene(p.scenes, activeScene.id, newTitle),
                }))
              }
              onSplitAtLine={(lineIndex) =>
                updateActiveProject((p) => ({
                  ...p,
                  scenes: splitScene(p.scenes, activeScene.id, lineIndex),
                }))
              }
              onMergeWithNext={() => {
                const next = activeProject.scenes[activeSceneIdx + 1];
                if (!next) return;
                updateActiveProject((p) => ({
                  ...p,
                  scenes: mergeScenes(p.scenes, activeScene.id, next.id),
                }));
              }}
              onSaveChunk={(spanish, english, timestampMs) =>
                updateActiveProject((p) =>
                  addWordChunk(p, {
                    spanish,
                    english,
                    sceneId: activeScene.id,
                    sceneTitle: activeScene.title,
                    timestampMs,
                  })
                )
              }
              onSeekVideo={handleSeekVideo}
            />
          </main>
        </div>
      )}

      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        <button
          className={`mobile-nav-btn ${view === 'loader' ? 'active' : ''}`}
          onClick={() => setView('loader')}
        >
          <PlusCircle size={20} />
          <span>Load</span>
        </button>
        {activeProject && (
          <>
            <button
              className={`mobile-nav-btn ${view === 'study' ? 'active' : ''}`}
              onClick={() => setView('study')}
            >
              <Clapperboard size={20} />
              <span>Study</span>
            </button>
            <button
              className={`mobile-nav-btn ${view === 'phrasebook' ? 'active' : ''}`}
              onClick={() => setView('phrasebook')}
            >
              <BookOpen size={20} />
              <span>Phrasebook ({activeProject.phrasebook.length})</span>
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
