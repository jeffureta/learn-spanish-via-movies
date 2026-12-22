import type { AlignedLine, MasteryStage, Scene } from './types';

function makeScene(index: number, lines: AlignedLine[], title?: string, masteryStage: MasteryStage = 0): Scene {
  return {
    id: `scene-${index}-${lines[0]?.startMs ?? 0}`,
    title: title ?? `Scene ${index + 1}`,
    startMs: lines[0]?.startMs ?? 0,
    endMs: lines[lines.length - 1]?.endMs ?? 0,
    lines,
    masteryStage,
  };
}

export function segmentIntoScenes(lines: AlignedLine[], gapThresholdMs = 10_000): Scene[] {
  if (lines.length === 0) return [];

  const groups: AlignedLine[][] = [[lines[0]]];

  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const curr = lines[i];
    const gap = curr.startMs - prev.endMs;

    if (gap > gapThresholdMs) {
      groups.push([curr]);
    } else {
      groups[groups.length - 1].push(curr);
    }
  }

  return groups.map((group, idx) => makeScene(idx, group));
}

export function splitScene(scenes: Scene[], sceneId: string, atLineIndex: number): Scene[] {
  const result: Scene[] = [];

  for (const scene of scenes) {
    if (scene.id !== sceneId || atLineIndex <= 0 || atLineIndex >= scene.lines.length) {
      result.push(scene);
      continue;
    }

    const firstLines = scene.lines.slice(0, atLineIndex);
    const secondLines = scene.lines.slice(atLineIndex);

    result.push({
      ...scene,
      endMs: firstLines[firstLines.length - 1].endMs,
      lines: firstLines,
    });
    result.push(
      makeScene(result.length, secondLines, `${scene.title} (Part 2)`, scene.masteryStage)
    );
  }

  return result;
}

export function mergeScenes(scenes: Scene[], firstSceneId: string, secondSceneId: string): Scene[] {
  const firstIdx = scenes.findIndex((s) => s.id === firstSceneId);
  const secondIdx = scenes.findIndex((s) => s.id === secondSceneId);
  if (firstIdx === -1 || secondIdx === -1 || firstIdx === secondIdx) return scenes;

  const [low, high] = firstIdx < secondIdx ? [firstIdx, secondIdx] : [secondIdx, firstIdx];
  const s1 = scenes[low];
  const s2 = scenes[high];
  const combinedLines = [...s1.lines, ...s2.lines].sort((a, b) => a.startMs - b.startMs);
  const masteryStage = Math.max(s1.masteryStage, s2.masteryStage) as MasteryStage;

  const merged: Scene = {
    ...s1,
    startMs: combinedLines[0]?.startMs ?? s1.startMs,
    endMs: combinedLines[combinedLines.length - 1]?.endMs ?? s2.endMs,
    lines: combinedLines,
    masteryStage,
  };

  return [...scenes.slice(0, low), merged, ...scenes.slice(low + 1, high), ...scenes.slice(high + 1)];
}

export function renameScene(scenes: Scene[], sceneId: string, newTitle: string): Scene[] {
  const trimmed = newTitle.trim();
  if (!trimmed) return scenes;
  return scenes.map((scene) => (scene.id === sceneId ? { ...scene, title: trimmed } : scene));
}
