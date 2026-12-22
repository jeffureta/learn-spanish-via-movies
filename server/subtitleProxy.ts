import { detectSpanishDialect } from '../src/domain/dialectDetector.ts';
import type { SubtitleTrack } from '../src/domain/types.ts';

export const USER_AGENT = 'LearnSpanishViaMovies/1.0 (+https://github.com/learn-spanish-via-movies)';

export interface SearchOptions {
  imdbId: string;
  provider: 'stremio' | 'wyzie';
  apiKey?: string;
}

export interface SearchResult {
  imdbId: string;
  provider: 'stremio' | 'wyzie';
  eng: SubtitleTrack[];
  spa: SubtitleTrack[];
}

export function decodeSubtitleBytes(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

export async function searchSubtitles(
  options: SearchOptions,
  fetchImpl: typeof fetch = fetch
): Promise<SearchResult> {
  const cleanId = options.imdbId.trim();
  if (!/^tt\d+$/.test(cleanId)) {
    throw new Error('Invalid IMDb ID format. Example: tt0095016');
  }

  if (options.provider === 'wyzie') {
    if (!options.apiKey?.trim()) {
      throw new Error('Wyzie Subs requires a free API key from sub.wyzie.io/redeem.');
    }
    const fetchWyzieLang = async (language: 'en' | 'es', lang: 'eng' | 'spa') => {
      const url = new URL('https://sub.wyzie.io/search');
      url.searchParams.set('id', cleanId);
      url.searchParams.set('language', language);
      url.searchParams.set('key', options.apiKey!.trim());

      const res = await fetchImpl(url.toString(), {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (!res.ok) {
        throw new Error(`Wyzie request failed (${res.status})`);
      }
      const data = (await res.json()) as Array<{
        id?: string;
        url: string;
        fileName?: string;
        display?: string;
        fps?: number;
      }>;
      return (Array.isArray(data) ? data : []).map((item, idx): SubtitleTrack => {
        const name = item.fileName ?? item.display ?? `${cleanId}.${lang}.${idx}.srt`;
        return {
          id: item.id ?? `wyzie-${lang}-${idx}`,
          lang,
          subtitleFileName: name,
          fpsMilli: item.fps ? Math.round(item.fps * 1000) : undefined,
          dialect: lang === 'spa' ? detectSpanishDialect(name) : 'unknown',
          url: item.url,
          provider: 'wyzie',
        };
      });
    };

    const [eng, spa] = await Promise.all([
      fetchWyzieLang('en', 'eng'),
      fetchWyzieLang('es', 'spa'),
    ]);
    return { imdbId: cleanId, provider: 'wyzie', eng, spa };
  }

  // Zero-key default: Stremio OpenSubtitles v3
  const endpoint = `https://opensubtitles-v3.strem.io/subtitles/movie/${cleanId}.json`;
  const res = await fetchImpl(endpoint, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Stremio OpenSubtitles request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    subtitles?: Array<{
      id?: string;
      lang?: string;
      subtitleFileName?: string;
      fpsMilli?: number;
      url?: string;
    }>;
  };

  const eng: SubtitleTrack[] = [];
  const spa: SubtitleTrack[] = [];

  for (const item of data.subtitles ?? []) {
    if (!item.url) continue;
    const name = item.subtitleFileName ?? `${cleanId}.${item.lang ?? 'sub'}.srt`;

    if (item.lang === 'eng') {
      eng.push({
        id: item.id ?? `stremio-eng-${eng.length}`,
        lang: 'eng',
        subtitleFileName: name,
        fpsMilli: item.fpsMilli,
        dialect: 'unknown',
        url: item.url,
        provider: 'stremio',
      });
    } else if (item.lang === 'spa') {
      spa.push({
        id: item.id ?? `stremio-spa-${spa.length}`,
        lang: 'spa',
        subtitleFileName: name,
        fpsMilli: item.fpsMilli,
        dialect: detectSpanishDialect(name),
        url: item.url,
        provider: 'stremio',
      });
    }
  }

  return { imdbId: cleanId, provider: 'stremio', eng, spa };
}

export async function downloadSubtitle(
  url: string,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('Subtitle URL must use http or https.');
  }

  const res = await fetchImpl(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/plain, application/x-subrip, */*',
    },
  });

  if (!res.ok) {
    throw new Error(`Subtitle download failed (${res.status})`);
  }

  const buffer = await res.arrayBuffer();
  return decodeSubtitleBytes(buffer);
}
