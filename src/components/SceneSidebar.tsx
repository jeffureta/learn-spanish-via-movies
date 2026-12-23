import React from 'react';
import { Flag } from 'lucide-react';
import { formatTimestamp } from '../domain/srtParser';
import type { Scene } from '../domain/types';

interface SceneSidebarProps {
  scenes: Scene[];
  activeSceneId: string;
  savePointSceneId?: string;
  gapThresholdMs: number;
  onSelectScene: (id: string) => void;
  onChangeGap: (gapMs: number) => void;
}

export const SceneSidebar: React.FC<SceneSidebarProps> = ({
  scenes,
  activeSceneId,
  savePointSceneId,
  gapThresholdMs,
  onSelectScene,
  onChangeGap,
}) => {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
          Scenes ({scenes.length})
        </div>
        <div style={{ marginTop: 8 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="muted" style={{ fontSize: '0.76rem' }}>Silence gap cut</span>
            <span className="muted" style={{ fontSize: '0.76rem' }}>{Math.round(gapThresholdMs / 1000)}s</span>
          </div>
          <input
            type="range"
            min={3000}
            max={30000}
            step={1000}
            value={gapThresholdMs}
            onChange={(e) => onChangeGap(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div>
        {scenes.map((scene) => (
          <button
            key={scene.id}
            className={`scene-item ${scene.id === activeSceneId ? 'active' : ''}`}
            onClick={() => onSelectScene(scene.id)}
          >
            <div style={{ fontWeight: 500, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{scene.title}</span>
              {scene.id === savePointSceneId && (
                <Flag size={12} color="var(--accent)" aria-label="Save point" />
              )}
            </div>
            <div className="scene-meta">
              <span>{formatTimestamp(scene.startMs)} – {formatTimestamp(scene.endMs)}</span>
              <span className="mastery-dots" title={`Mastery stage ${scene.masteryStage}/3`}>
                {[1, 2, 3].map((stage) => (
                  <span
                    key={stage}
                    className={`dot ${scene.masteryStage >= stage ? 'filled' : ''}`}
                  />
                ))}
              </span>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
};
