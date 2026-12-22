import React, { useState } from 'react';
import { Download, Search, Upload } from 'lucide-react';
import { dialectLabel, formatFps } from '../domain/dialectDetector';
import type { SpanishDialect, SubtitleTrack } from '../domain/types';

interface SubtitleLoaderProps {
  onLoadProject: (params: {
    imdbId: string;
    title: string;
    enSrt: string;
    esSrt: string;
    fpsMilli?: number;
    dialect: SpanishDialect;
  }) => void;
}

export const SubtitleLoader: React.FC<SubtitleLoaderProps> = ({ onLoadProject }) => {
  const [imdbId, setImdbId] = useState('tt0095016');
  const [title, setTitle] = useState('Die Hard (1988)');
  const [provider, setProvider] = useState<'stremio' | 'wyzie'>('stremio');
  const [apiKey, setApiKey] = useState('');
  const [dialectFilter, setDialectFilter] = useState<'all' | SpanishDialect>('all');

  const [engTracks, setEngTracks] = useState<SubtitleTrack[]>([]);
  const [spaTracks, setSpaTracks] = useState<SubtitleTrack[]>([]);
  const [selectedEng, setSelectedEng] = useState<SubtitleTrack | null>(null);
  const [selectedSpa, setSelectedSpa] = useState<SubtitleTrack | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    setError('');
    setLoading(true);
    try {
      const qs = new URLSearchParams({ imdbId, provider });
      if (provider === 'wyzie' && apiKey) qs.set('apiKey', apiKey);
      const res = await fetch(`/api/subtitles/search?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to search subtitles');

      setEngTracks(data.eng || []);
      setSpaTracks(data.spa || []);
      setSelectedEng(data.eng?.[0] ?? null);
      setSelectedSpa(data.spa?.[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFromTracks = async () => {
    if (!selectedEng || !selectedSpa) {
      setError('Select both an English and a Spanish subtitle track.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const [enRes, esRes] = await Promise.all([
        fetch(`/api/subtitles/download?url=${encodeURIComponent(selectedEng.url)}`),
        fetch(`/api/subtitles/download?url=${encodeURIComponent(selectedSpa.url)}`),
      ]);
      if (!enRes.ok || !esRes.ok) throw new Error('Failed to download one or both .srt files.');
      const [enSrt, esSrt] = await Promise.all([enRes.text(), esRes.text()]);

      onLoadProject({
        imdbId: imdbId.trim(),
        title: title.trim() || imdbId.trim(),
        enSrt,
        esSrt,
        fpsMilli: selectedSpa.fpsMilli ?? selectedEng.fpsMilli,
        dialect: selectedSpa.dialect,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setLoading(false);
    }
  };

  const handleManualFiles = async (enFile?: File, esFile?: File) => {
    if (!enFile || !esFile) return;
    const [enSrt, esSrt] = await Promise.all([enFile.text(), esFile.text()]);
    onLoadProject({
      imdbId: imdbId.trim() || 'manual',
      title: title.trim() || enFile.name.replace(/\.srt$/i, ''),
      enSrt,
      esSrt,
      dialect: 'unknown',
    });
  };

  const [manualEn, setManualEn] = useState<File | undefined>();
  const [manualEs, setManualEs] = useState<File | undefined>();

  const filteredSpa =
    dialectFilter === 'all'
      ? spaTracks
      : spaTracks.filter((t) => t.dialect === dialectFilter);

  return (
    <div style={{ maxWidth: 920, margin: '28px auto', padding: '0 20px' }}>
      <div className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 6 }}>Load Movie Subtitles</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Fetch aligned English &amp; Spanish captions by IMDb ID (zero-key via Stremio OpenSubtitles v3, or optional Wyzie API key) or upload local <code>.srt</code> files.
        </p>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div>
            <label className="muted">IMDb ID</label>
            <input
              className="input"
              value={imdbId}
              onChange={(e) => setImdbId(e.target.value)}
              placeholder="tt0095016"
            />
          </div>
          <div>
            <label className="muted">Movie Title</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Die Hard (1988)"
            />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div>
            <label className="muted">Subtitle Provider</label>
            <select
              className="select"
              value={provider}
              onChange={(e) => setProvider(e.target.value as 'stremio' | 'wyzie')}
            >
              <option value="stremio">Stremio OpenSubtitles v3 (Zero-Key Default)</option>
              <option value="wyzie">Wyzie Subs (Free API Key)</option>
            </select>
          </div>
          {provider === 'wyzie' && (
            <div>
              <label className="muted">Wyzie API Key (sub.wyzie.io/redeem)</label>
              <input
                className="input"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste your free Wyzie API key"
              />
            </div>
          )}
        </div>

        <div className="row">
          <button className="btn btn-primary" onClick={handleSearch} disabled={loading}>
            <Search size={16} />
            {loading ? 'Searching…' : 'Search Subtitles'}
          </button>
          <span className="muted">Tip: Die Hard (1988) is <code>tt0095016</code></span>
        </div>

        {error && <div className="error-box" style={{ marginTop: 12 }}>{error}</div>}
      </div>

      {(engTracks.length > 0 || spaTracks.length > 0) && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Select Tracks</h3>
            <div className="row">
              <span className="muted">Spanish dialect:</span>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={dialectFilter}
                onChange={(e) => setDialectFilter(e.target.value as 'all' | SpanishDialect)}
              >
                <option value="all">All ({spaTracks.length})</option>
                <option value="latam">Latin America</option>
                <option value="spain">Spain (Castilian)</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <div className="muted" style={{ marginBottom: 6 }}>English ({engTracks.length})</div>
              <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                {engTracks.map((t) => (
                  <button
                    key={t.id}
                    className={`scene-item ${selectedEng?.id === t.id ? 'active' : ''}`}
                    onClick={() => setSelectedEng(t)}
                  >
                    <div style={{ fontSize: '0.84rem', wordBreak: 'break-word' }}>{t.subtitleFileName}</div>
                    <div className="scene-meta">
                      <span>{formatFps(t.fpsMilli)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted" style={{ marginBottom: 6 }}>Spanish ({filteredSpa.length})</div>
              <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                {filteredSpa.map((t) => (
                  <button
                    key={t.id}
                    className={`scene-item ${selectedSpa?.id === t.id ? 'active' : ''}`}
                    onClick={() => setSelectedSpa(t)}
                  >
                    <div style={{ fontSize: '0.84rem', wordBreak: 'break-word' }}>{t.subtitleFileName}</div>
                    <div className="scene-meta">
                      <span>{formatFps(t.fpsMilli)}</span>
                      <span className="badge badge-es">{dialectLabel(t.dialect)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="row" style={{ marginTop: 14 }}>
            <button
              className="btn btn-primary"
              onClick={handleLoadFromTracks}
              disabled={loading || !selectedEng || !selectedSpa}
            >
              <Download size={16} />
              {loading ? 'Downloading & Aligning…' : 'Load & Cut Into Scenes'}
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: 6 }}>Or Upload Local .srt Files</h3>
        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div>
            <label className="muted">English .srt</label>
            <input
              className="input"
              type="file"
              accept=".srt"
              onChange={(e) => setManualEn(e.target.files?.[0])}
            />
          </div>
          <div>
            <label className="muted">Spanish .srt</label>
            <input
              className="input"
              type="file"
              accept=".srt"
              onChange={(e) => setManualEs(e.target.files?.[0])}
            />
          </div>
        </div>
        <button
          className="btn"
          disabled={!manualEn || !manualEs}
          onClick={() => handleManualFiles(manualEn, manualEs)}
        >
          <Upload size={16} />
          Load Manual SRT Pair
        </button>
      </div>
    </div>
  );
};
