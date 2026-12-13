declare const __GAME_ASSET_REVISIONS__: Partial<Record<string, string>>;

export function gameAsset(path: string) {
  const revision = __GAME_ASSET_REVISIONS__[path];
  return '/game/' + path + (revision ? '?v=' + revision : '');
}
