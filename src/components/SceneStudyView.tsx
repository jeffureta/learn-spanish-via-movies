import React, { useState } from 'react';
import { BookmarkPlus, Check, Copy, Flag, Merge, Play, RotateCcw, Scissors } from 'lucide-react';
import { formatTimestamp } from '../domain/srtParser';
import type { AlignedLine, MasteryStage, Scene } from '../domain/types';

interface SceneStudyViewProps {
  scene: Scene;
  hasNextScene: boolean;
  hasVideoLoaded: boolean;
  isSavePointScene: boolean;
  savedSceneTitle?: string;
  onSetSavePoint: () => void;
  onResumeSavePoint?: () => void;
  onUpdateMastery: (stage: MasteryStage) => void;
  onRenameScene: (newTitle: string) => void;
  onSplitAtLine: (lineIndex: number) => void;
  onMergeWithNext: () => void;
  onSaveChunk: (spanish: string, english: string, timestampMs: number) => void;
  onSeekVideo: (ms: number) => void;
}

const MASTERY_LABELS: Array<{ stage: MasteryStage; label: string }> = [
  { stage: 0, label: 'Not Started' },
  { stage: 1, label: '1. EN Audio + ES Subs' },
  { stage: 2, label: '2. ES Dub + EN Subs' },
  { stage: 3, label: '3. ES Dub Only' },
];

export const SceneStudyView: React.FC<SceneStudyViewProps> = ({
  scene,
  hasNextScene,
  hasVideoLoaded,
  isSavePointScene,
  savedSceneTitle,
  onSetSavePoint,
  onResumeSavePoint,
  onUpdateMastery,
  onRenameScene,
  onSplitAtLine,
  onMergeWithNext,
  onSaveChunk,
  onSeekVideo,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(scene.title);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savePointFeedback, setSavePointFeedback] = useState(false);

  const handleSetSavePoint = () => {
    onSetSavePoint();
    setSavePointFeedback(true);
    setTimeout(() => setSavePointFeedback(false), 1200);
  };

  const handleCopy = (id: string, ms: number) => {
    const text = formatTimestamp(ms);
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const handleQuickSave = (line: AlignedLine) => {
    if (!line.esText && !line.enText) return;
    onSaveChunk(line.esText || line.enText, line.enText || '', line.startMs);
    setSavedId(line.id);
    setTimeout(() => setSavedId(null), 1200);
  };

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: 16, borderBottom: '1px solid var(--border)' }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          {editingTitle ? (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                onRenameScene(titleDraft);
                setEditingTitle(false);
              }}
            >
              <input
                className="input"
                style={{ width: 260 }}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                autoFocus
              />
              <button className="btn btn-primary btn-sm" type="submit">Save</button>
            </form>
          ) : (
            <div className="row">
              <h2
                style={{ margin: 0, cursor: 'pointer' }}
                onClick={() => {
                  setTitleDraft(scene.title);
                  setEditingTitle(true);
                }}
                title="Click to rename scene"
              >
                {scene.title}
              </h2>
              <span className="badge">
                {formatTimestamp(scene.startMs)} – {formatTimestamp(scene.endMs)}
              </span>
            </div>
          )}

          <div className="row">
            <button
              className={`btn btn-sm ${isSavePointScene ? 'btn-primary' : ''}`}
              onClick={handleSetSavePoint}
              title="Pin this scene and position as your Save Point"
            >
              {savePointFeedback ? <Check size={14} /> : <Flag size={14} />}
              {savePointFeedback ? 'Saved' : 'Save Point'}
            </button>
            {!isSavePointScene && onResumeSavePoint && savedSceneTitle && (
              <button
                className="btn btn-sm"
                onClick={onResumeSavePoint}
                title={`Jump back to ${savedSceneTitle}`}
              >
                <RotateCcw size={14} />
                Resume: {savedSceneTitle}
              </button>
            )}
            <button
              className="btn btn-sm"
              onClick={() => handleCopy('scene-start', scene.startMs)}
            >
              {copiedId === 'scene-start' ? <Check size={14} /> : <Copy size={14} />}
              Copy Start
            </button>
            {hasVideoLoaded && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onSeekVideo(scene.startMs)}
              >
                <Play size={14} />
                Play Scene
              </button>
            )}
            {hasNextScene && (
              <button className="btn btn-sm" onClick={onMergeWithNext}>
                <Merge size={14} />
                Merge Next
              </button>
            )}
          </div>
        </div>

        <div className="row">
          <span className="muted" style={{ fontSize: '0.8rem' }}>Mastery stage:</span>
          {MASTERY_LABELS.map(({ stage, label }) => (
            <button
              key={stage}
              className={`btn btn-sm ${scene.masteryStage === stage ? 'btn-primary' : ''}`}
              onClick={() => onUpdateMastery(stage)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        {scene.lines.map((line, idx) => (
          <div key={line.id} className="line-row" data-line-id={line.id}>
            <button
              className="ts-btn"
              onClick={() => (hasVideoLoaded ? onSeekVideo(line.startMs) : handleCopy(line.id, line.startMs))}
              title={hasVideoLoaded ? 'Jump to line in video' : 'Copy timestamp'}
            >
              {formatTimestamp(line.startMs)}
              {copiedId === line.id ? ' ✓' : ''}
            </button>

            <div style={{ fontSize: '0.92rem' }}>{line.enText || <span className="muted">—</span>}</div>
            <div className="es-text" style={{ fontSize: '0.92rem' }}>{line.esText || <span className="muted">—</span>}</div>

            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <button
                className="btn btn-sm"
                title="Save chunk to Phrasebook"
                onClick={() => handleQuickSave(line)}
              >
                {savedId === line.id ? <Check size={13} /> : <BookmarkPlus size={13} />}
              </button>
              {idx > 0 && (
                <button
                  className="btn btn-sm"
                  title="Split scene starting at this line"
                  onClick={() => onSplitAtLine(idx)}
                >
                  <Scissors size={13} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
