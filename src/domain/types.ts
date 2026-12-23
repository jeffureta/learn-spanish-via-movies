export type SpanishDialect = 'latam' | 'spain' | 'unknown';

export type MasteryStage = 0 | 1 | 2 | 3;

export interface SubtitleCue {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
}

export interface AlignedLine {
  id: string;
  startMs: number;
  endMs: number;
  enText: string;
  esText: string;
}

export interface Scene {
  id: string;
  title: string;
  startMs: number;
  endMs: number;
  lines: AlignedLine[];
  masteryStage: MasteryStage;
}

export interface WordChunk {
  id: string;
  spanish: string;
  english: string;
  sceneId: string;
  sceneTitle: string;
  timestampMs: number;
  movieId: string;
  movieTitle: string;
  createdAt: string;
}

export interface MovieProject {
  id: string;
  imdbId: string;
  title: string;
  fpsMilli?: number;
  dialect: SpanishDialect;
  gapThresholdMs: number;
  scenes: Scene[];
  phrasebook: WordChunk[];
  updatedAt: string;
}

export interface SceneSavePoint {
  projectId: string;
  sceneId: string;
  lineId?: string;
  scrollY: number;
  savedAt: string;
  isManual: boolean;
}

export interface SubtitleTrack {
  id: string;
  lang: 'eng' | 'spa';
  subtitleFileName: string;
  fpsMilli?: number;
  dialect: SpanishDialect;
  url: string;
  provider: 'stremio' | 'wyzie';
}
