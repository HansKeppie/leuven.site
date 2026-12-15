import { WALK_CLEARANCE_FILE, type RoamDrop } from '../../../shared/game.ts';
import { gameAsset } from './assets.ts';

export function directWalk(search: string): RoamDrop | undefined {
  const parts = new URLSearchParams(search).get('roam')?.split(',');
  if (parts && [2, 3].includes(parts.length) && parts.every((s) => s.trim() && Number.isFinite(Number(s))))
    return { x: +parts[0], z: +parts[1], yaw: Number(parts[2] ?? 0) };
}

// Start the same versioned requests as Traversal while the street module
// loads. The normal fetches still own decoding, cancellation and recovery.
export function preloadWalkingGrid(version: string) {
  const city = (name: string) => '/city/' + name + '?v=' + encodeURIComponent(version);
  for (const href of [city('game-nav.json'), city(WALK_CLEARANCE_FILE), gameAsset('leuven.bin'), city('footing.bin')]) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.crossOrigin = 'anonymous';
    link.href = href;
    document.head.append(link);
  }
}
