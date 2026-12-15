import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { checkNavigationRelease } from '../../../server/src/game/navigationRelease.ts';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const history = {
  city1: { 'game-nav.json': digest('1111'), 'walk-clearance.bin': digest('walls1') },
  city2: { 'game-nav.json': digest('2222'), 'walk-clearance.bin': digest('walls2') },
};
const files: string[] = [];
function stage(version?: string) {
  const root = mkdtempSync(join(tmpdir(), 'navigation-release-'));
  files.push(root);
  if (version) writeFileSync(join(root, 'meta.json'), JSON.stringify({ v: version }));
  return root;
}
afterEach(() => {
  for (const root of files.splice(0)) rmSync(root, { recursive: true, force: true });
});

it('allows an empty checkout, an unpatched archive, a local bake and an omitted optional layer', async () => {
  await checkNavigationRelease(stage(), history);
  for (const version of ['7e2236e8ad', 'local-bake']) {
    const root = stage(version);
    writeFileSync(join(root, 'game-nav.json'), 'local');
    await checkNavigationRelease(root, history);
  }
  const root = stage('city2');
  writeFileSync(join(root, 'game-nav.json'), '2222');
  await checkNavigationRelease(root, history);
});

it('rejects equal-sized stale geometry in either direction and lists all affected assets', async () => {
  const root = stage('city2');
  writeFileSync(join(root, 'game-nav.json'), '1111');
  writeFileSync(join(root, 'walk-clearance.bin.gz'), gzipSync('walls1'));
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(/city2.*game-nav.json from city1.*walk-clearance.bin from city1/);
  writeFileSync(join(root, 'meta.json'), JSON.stringify({ v: 'city1' }));
  await checkNavigationRelease(root, history);
  writeFileSync(join(root, 'game-nav.json'), '2222');
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(/city1.*game-nav.json from city2/);
});

it('checks the compressed response before a plain sibling and handles unknown or corrupt bytes', async () => {
  const root = stage('city2');
  const nav = join(root, 'game-nav.json');
  writeFileSync(nav, '2222');
  writeFileSync(nav + '.gz', gzipSync('1111'));
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(/city2.*game-nav.json from city1/);
  writeFileSync(nav + '.gz', gzipSync('2222', { level: 1 }));
  await checkNavigationRelease(root, history);
  writeFileSync(nav + '.gz', gzipSync('other'));
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(digest('other'));
  writeFileSync(nav + '.gz', 'bad gzip');
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(/city2.*unreadable.*game-nav.json/);
});

it('catches a stale compressed map descriptor before accepting its overlay', async () => {
  const root = stage('city2');
  writeFileSync(join(root, 'meta.json.gz'), gzipSync(JSON.stringify({ v: 'city1' })));
  await expect(checkNavigationRelease(root, history)).rejects.toThrow(/city2.*meta.json.gz.*city1/);
});

it('finds the published Leuven history even without locally installed tiles', async () => {
  const root = stage('8ead03fad5');
  writeFileSync(join(root, 'game-nav.json'), 'stale');
  await expect(checkNavigationRelease(root)).rejects.toThrow(/8ead03fad5.*game-nav.json.*unknown SHA-256/);
});

it.skipIf(!existsSync(join(tilesDir(), 'meta.json')))('matches the installed map and its published navigation', async () => {
  await checkNavigationRelease(tilesDir());
});
