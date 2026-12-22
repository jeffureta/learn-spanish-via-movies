import React, { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import type { AlignedLine } from '../domain/types';

interface LocalVideoPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  allLines: AlignedLine[];
  onLoadVideoFile: (file: File) => void;
}

type OverlayMode = 'both' | 'es' | 'en' | 'off';

export const LocalVideoPlayer: React.FC<LocalVideoPlayerProps> = ({
  videoRef,
  videoUrl,
  allLines,
  onLoadVideoFile,
}) => {
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('both');
  const [currentMs, setCurrentMs] = useState(0);
  const [offsetMs, setOffsetMs] = useState(0);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onTimeUpdate = () => setCurrentMs(el.currentTime * 1000);
    el.addEventListener('timeupdate', onTimeUpdate);
    return () => el.removeEventListener('timeupdate', onTimeUpdate);
  }, [videoRef, videoUrl]);

  const activeLine = allLines.find(
    (l) => currentMs + offsetMs >= l.startMs && currentMs + offsetMs <= l.endMs
  );

  if (!videoUrl) {
    return (
      <div className="card row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <div className="row">
          <Film size={18} color="var(--accent)" />
          <span className="muted">
            Optional: drop in a local movie file (<code>.mp4</code> / <code>.webm</code>) to jump straight to scenes with dual subtitle overlay.
          </span>
        </div>
        <label className="btn btn-sm">
          Choose Video File
          <input
            type="file"
            accept="video/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onLoadVideoFile(file);
            }}
          />
        </label>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div className="video-box">
        <video
          ref={videoRef}
          src={videoUrl}
          controls
          playsInline
          style={{ width: '100%', maxHeight: 360, display: 'block' }}
        />
        {overlayMode !== 'off' && activeLine && (
          <div className="video-overlay">
            {(overlayMode === 'both' || overlayMode === 'es') && activeLine.esText && (
              <div><span className="sub-es">{activeLine.esText}</span></div>
            )}
            {(overlayMode === 'both' || overlayMode === 'en') && activeLine.enText && (
              <div><span className="sub-en">{activeLine.enText}</span></div>
            )}
          </div>
        )}
      </div>

      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <span className="muted">Overlay:</span>
          {(['both', 'es', 'en', 'off'] as OverlayMode[]).map((mode) => (
            <button
              key={mode}
              className={`btn btn-sm ${overlayMode === mode ? 'btn-primary' : ''}`}
              onClick={() => setOverlayMode(mode)}
            >
              {mode === 'both' ? 'ES + EN' : mode.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="row">
          <span className="muted">Sync offset (ms):</span>
          <input
            className="input"
            type="number"
            step={100}
            style={{ width: 90, padding: '4px 6px' }}
            value={offsetMs}
            onChange={(e) => setOffsetMs(Number(e.target.value) || 0)}
          />
        </div>
      </div>
    </div>
  );
};
