import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip, gunzipSync } from 'node:zlib';
import { CITY_DIR } from '../core/load.ts';

type Releases = Record<string, Record<string, string>>;

function publishedReleases(): Releases {
  const file = join(CITY_DIR, 'bake', 'navigation-releases.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
}

// Match the static server's preference for .gz. Hash the decoded bytes so a
// change in compression alone never invalidates a compatible overlay.
async function digest(path: string) {
  const hash = createHash('sha256');
  if (existsSync(path + '.gz')) await pipeline(createReadStream(path + '.gz'), createGunzip(), hash);
  else if (existsSync(path)) await pipeline(createReadStream(path), hash);
  else return;
  return hash.digest('hex');
}

export async function checkNavigationRelease(root: string, history: Releases = publishedReleases()) {
  const path = join(root, 'meta.json');
  const plain = existsSync(path) && JSON.parse(readFileSync(path, 'utf8'));
  const zipped = existsSync(path + '.gz') && JSON.parse(gunzipSync(readFileSync(path + '.gz')).toString());
  if (plain && zipped && plain.v !== zipped.v)
    throw Error(`Map ${plain.v} conflicts with meta.json.gz from ${zipped.v}`);
  const version = (zipped || plain)?.v;
  // A fresh checkout, the original base map and local source bakes have no
  // published overlay. Keep their existing loading and fallback behaviour.
  if (!version || !Object.hasOwn(history, version)) return;
  const expected = history[version];
  const mismatches: [string, string][] = [];
  for (const [name, wanted] of Object.entries(expected)) {
    let actual;
    try {
      actual = await digest(join(root, name));
    } catch (cause) {
      throw Error(`Map ${version} has an unreadable navigation asset ${name}`, { cause });
    }
    // Some local installs omit optional layers such as wall clearance.
    if (actual && actual !== wanted) mismatches.push([name, actual]);
  }
  if (!mismatches.length) return;
  const origins = (files: [string, string][]) =>
    Object.keys(history).filter((v) => files.every(([name, hash]) => history[v][name] === hash)).join(' or ');
  const overlay = origins(mismatches);
  const errors = mismatches.map(([name, hash]) =>
    `${name} from ${overlay || origins([[name, hash]]) || 'unknown SHA-256 ' + hash}`);
  throw Error(`Map ${version} has incompatible navigation assets — ${errors.join(', ')}. Install the matching overlay.`);
}
