import React, { useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { formatTimestamp } from '../domain/srtParser';
import type { WordChunk } from '../domain/types';

interface PhrasebookViewProps {
  chunks: WordChunk[];
  onDeleteChunk: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
}

export const PhrasebookView: React.FC<PhrasebookViewProps> = ({
  chunks,
  onDeleteChunk,
  onExportJson,
  onImportJson,
}) => {
  const [query, setQuery] = useState('');
  const filtered = chunks.filter(
    (c) =>
      c.spanish.toLowerCase().includes(query.toLowerCase()) ||
      c.english.toLowerCase().includes(query.toLowerCase()) ||
      c.sceneTitle.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ maxWidth: 920, margin: '24px auto', padding: '0 20px' }}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>Phrasebook ({chunks.length})</h2>
        <div className="row">
          <button className="btn btn-sm" onClick={onExportJson}>
            <Download size={14} /> Export JSON
          </button>
          <label className="btn btn-sm">
            <Upload size={14} /> Import JSON
            <input
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(await file.text());
              }}
            />
          </label>
        </div>
      </div>

      <input
        className="input"
        style={{ marginBottom: 14 }}
        placeholder="Search saved Spanish chunks, English meaning, or scene…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {filtered.length === 0 ? (
        <div className="card muted">
          No saved word chunks yet. Click the bookmark icon on any line in a scene to save it here.
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {filtered.map((chunk) => (
            <div key={chunk.id} className="line-row">
              <div className="ts-btn">{formatTimestamp(chunk.timestampMs)}</div>
              <div className="es-text">{chunk.spanish}</div>
              <div>
                <div>{chunk.english}</div>
                <div className="muted" style={{ fontSize: '0.75rem' }}>
                  {chunk.movieTitle} · {chunk.sceneTitle}
                </div>
              </div>
              <button
                className="btn btn-sm"
                onClick={() => onDeleteChunk(chunk.id)}
                title="Remove chunk"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
