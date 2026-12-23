// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import { saveProjectsToStorage } from './domain/projectStore';
import { loadSavePointFromStorage, saveSavePointToStorage } from './domain/savePointStore';
import type { MovieProject } from './domain/types';

const sampleProject: MovieProject = {
  id: 'proj-sp-1',
  imdbId: 'tt0110912',
  title: 'Test Movie',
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
        { id: 'line-1', startMs: 0, endMs: 2500, enText: 'Hello friend', esText: 'Hola amigo' },
      ],
    },
    {
      id: 'scene-2',
      title: 'Scene 2',
      startMs: 20_000,
      endMs: 30_000,
      masteryStage: 1,
      lines: [
        { id: 'line-2', startMs: 20_000, endMs: 22_500, enText: 'One coffee please', esText: 'Un café por favor' },
        { id: 'line-3', startMs: 23_000, endMs: 25_000, enText: 'Thank you', esText: 'Gracias' },
      ],
    },
  ],
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  saveProjectsToStorage([sampleProject]);
  Object.defineProperty(window, 'scrollTo', {
    value: vi.fn(),
    writable: true,
  });
});

afterEach(() => {
  cleanup();
});

describe('App Chrome-optimized Scene Save Point', () => {
  it('restores the saved scene from localStorage across reloads', () => {
    saveSavePointToStorage({
      projectId: 'proj-sp-1',
      sceneId: 'scene-2',
      lineId: 'line-3',
      scrollY: 180,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: false,
    });

    render(<App />);
    expect(screen.getByRole('heading', { name: 'Scene 2' })).toBeInTheDocument();
  });

  it('restores the saved scene from URL hash with priority over localStorage', () => {
    saveSavePointToStorage({
      projectId: 'proj-sp-1',
      sceneId: 'scene-1',
      lineId: 'line-1',
      scrollY: 0,
      savedAt: '2026-12-23T00:00:00.000Z',
      isManual: false,
    });
    window.history.replaceState(null, '', '#p=proj-sp-1&s=scene-2&l=line-2&y=120');

    render(<App />);
    expect(screen.getByRole('heading', { name: 'Scene 2' })).toBeInTheDocument();
  });

  it('pins a manual save point, shows Resume when viewing another scene, and jumps back', () => {
    render(<App />);
    const drawer = screen.getByTestId('scene-drawer');
    fireEvent.click(within(drawer).getByText('Scene 2'));
    expect(screen.getByRole('heading', { name: 'Scene 2' })).toBeInTheDocument();

    const saveBtn = screen.getByRole('button', { name: /save point/i });
    fireEvent.click(saveBtn);

    const saved = loadSavePointFromStorage();
    expect(saved?.sceneId).toBe('scene-2');
    expect(saved?.isManual).toBe(true);
    expect(window.location.hash).toContain('s=scene-2');

    // Navigate to Scene 1
    fireEvent.click(within(drawer).getByText('Scene 1'));
    expect(screen.getByRole('heading', { name: 'Scene 1' })).toBeInTheDocument();

    // Resume button should appear and jump back to Scene 2
    const resumeBtn = screen.getByRole('button', { name: /resume.*scene 2/i });
    fireEvent.click(resumeBtn);
    expect(screen.getByRole('heading', { name: 'Scene 2' })).toBeInTheDocument();
  });

  it('flushes the current save point on Chrome visibilitychange (hidden) and pagehide', () => {
    render(<App />);
    const drawer = screen.getByTestId('scene-drawer');
    fireEvent.click(within(drawer).getByText('Scene 2'));

    localStorage.removeItem('learn-spanish-via-movies:save-point:v1');

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(loadSavePointFromStorage()?.sceneId).toBe('scene-2');

    localStorage.removeItem('learn-spanish-via-movies:save-point:v1');
    window.dispatchEvent(new Event('pagehide'));
    expect(loadSavePointFromStorage()?.sceneId).toBe('scene-2');
  });
});
