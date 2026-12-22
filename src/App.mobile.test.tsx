// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import { LocalVideoPlayer } from './components/LocalVideoPlayer';
import { saveProjectsToStorage } from './domain/projectStore';
import type { MovieProject } from './domain/types';

const sampleProject: MovieProject = {
  id: 'proj-test-1',
  imdbId: 'tt0110912',
  title: 'Test Movie',
  fpsMilli: 23976,
  dialect: 'latam',
  gapThresholdMs: 10000,
  updatedAt: '2026-01-01T00:00:00.000Z',
  phrasebook: [],
  scenes: [
    {
      id: 'scene-1',
      title: 'Opening Scene',
      startMs: 0,
      endMs: 5000,
      masteryStage: 0,
      lines: [
        {
          id: 'line-1',
          startMs: 0,
          endMs: 2500,
          enText: 'Hello friend',
          esText: 'Hola amigo',
        },
      ],
    },
    {
      id: 'scene-2',
      title: 'Cafe Scene',
      startMs: 20000,
      endMs: 25000,
      masteryStage: 1,
      lines: [
        {
          id: 'line-2',
          startMs: 20000,
          endMs: 22500,
          enText: 'One coffee please',
          esText: 'Un café por favor',
        },
      ],
    },
  ],
};

beforeEach(() => {
  localStorage.clear();
  saveProjectsToStorage([sampleProject]);
});

afterEach(() => {
  cleanup();
});

describe('Mobile navigation and scene drawer', () => {
  it('renders an iOS-style bottom navigation bar and switches views', () => {
    render(<App />);
    const bottomNav = screen.getByRole('navigation', { name: /mobile navigation/i });
    expect(bottomNav).toBeInTheDocument();

    fireEvent.click(within(bottomNav).getByRole('button', { name: /phrasebook/i }));
    expect(screen.getByRole('button', { name: /export json/i })).toBeInTheDocument();

    fireEvent.click(within(bottomNav).getByRole('button', { name: /load/i }));
    expect(screen.getByText('IMDb ID')).toBeInTheDocument();

    fireEvent.click(within(bottomNav).getByRole('button', { name: /study/i }));
    expect(screen.getByRole('button', { name: /^scenes$/i })).toBeInTheDocument();
  });

  it('opens the scene drawer from the Scenes button and closes it when selecting a scene', () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /^scenes$/i });
    const drawer = screen.getByTestId('scene-drawer');
    expect(drawer).not.toHaveClass('open');

    fireEvent.click(toggleBtn);
    expect(drawer).toHaveClass('open');

    fireEvent.click(within(drawer).getByText('Cafe Scene'));
    expect(drawer).not.toHaveClass('open');
  });
});

describe('LocalVideoPlayer iOS inline playback', () => {
  it('renders video with playsInline attribute so subtitle overlay stays visible on iOS', () => {
    const ref = createRef<HTMLVideoElement>();
    const { container } = render(
      <LocalVideoPlayer
        videoRef={ref}
        videoUrl="blob:http://localhost/test-video"
        allLines={[]}
        onLoadVideoFile={() => {}}
      />
    );
    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('playsinline');
  });
});
