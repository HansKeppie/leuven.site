import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStreetLayouts } from '../server/src/game/streetFixtures.ts';
import { CITY } from '../shared/city.ts';
const root = fileURLToPath(new URL('.', import.meta.url)), repo = join(root, '..');
const cityDir = join(repo, 'cities', CITY.id), cityStatic = join(cityDir, 'static'), out = join(root, '../dist');
const tiles = join(process.env.TILES_DIR ? resolve(repo, process.env.TILES_DIR) : join(root, 'public'), 'city');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// a plain horizon for a city that has not drawn its own skyline for the loading screen
const BOOT = '<svg viewBox="0 0 560 150" aria-hidden="true"><path class="ghost" pathLength="1" d="M0 128H560"/><path class="ink" pathLength="1" d="M0 128H560"/><path class="sea" d="M40 138q14-5 28 0t28 0M150 141q14-5 28 0t28 0 28 0M300 138q14-5 28 0t28 0M420 141q14-5 28 0t28 0 28 0"/></svg>';
const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json', '.ico': 'image/x-icon', '.txt': 'text/plain' };

/** Leuven: its facts inlined for the browser, its words in the page, its own static files served and shipped. */
const city: Plugin = {
  name: 'city',
  config: (_, { command }) => {
    const revisions: Record<string, string> = {};
    const marker = join(root, 'static/deployment.txt');
    const deployment = command === 'build' && existsSync(marker) ? readFileSync(marker, 'utf8').trim() : null;
    if (deployment !== null && !/^[a-f0-9]{40}$/.test(deployment)) throw Error('Expected the full Git SHA in deployment.txt');
    // Local checkouts have no release marker. Archive and Docker builds need no Git executable.
    const revision = deployment ?? (existsSync(join(repo, '.git'))
      ? spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: repo, encoding: 'utf8' }).stdout?.trim()
      : null);
    if (command === 'build') {
      const game = join(cityStatic, 'game');
      for (const subdir of ['', 'materials']) {
        const directory = join(game, subdir);
        if (!existsSync(directory)) continue;
        for (const item of readdirSync(directory, { withFileTypes: true })) {
          if (/\.(bin|json)\.gz$/.test(item.name)) {
            revisions[item.name.slice(0, -3)] = createHash('sha256').update(readFileSync(join(directory, item.name))).digest('hex').slice(0, 12);
            continue;
          }
          if (!item.isFile() || !/\.(glb|webp|mp3|json)$/.test(item.name)) continue;
          const asset = subdir ? `${subdir}/${item.name}` : item.name;
          revisions[asset] = createHash('sha256').update(readFileSync(join(game, asset))).digest('hex').slice(0, 12);
        }
      }
    }
    const layouts = readStreetLayouts(cityStatic);
    return { define: {
      __DEPLOYMENT_REVISION__: JSON.stringify(revision || null),
      __CAFE_TABLES__: JSON.stringify(layouts.terraces?.tables ?? []),
      __CITY__: JSON.stringify(CITY),
      __GAME_ASSET_REVISIONS__: JSON.stringify(revisions),
      __STREET_LAYOUTS__: JSON.stringify(layouts),
    } };
  },
  transformIndexHtml(html) {
    const boot = existsSync(join(cityDir, 'boot.svg')) ? readFileSync(join(cityDir, 'boot.svg'), 'utf8').trim() : BOOT;
    const pageTitle = CITY.subtitle ? `${CITY.title} · ${CITY.subtitle}` : CITY.title;
    const subtitle = CITY.subtitle ? `<p class="subtitle">${esc(CITY.subtitle)}</p>` : '';
    // what search engines and link previews read: the site and who made it, as schema.org data (%PUBLIC_URL% is filled in by the server)
    const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: CITY.title, description: CITY.description, url: '%PUBLIC_URL%/', ...(CITY.by ? { author: { '@type': 'Person', name: CITY.by.name, ...(CITY.by.url ? { url: CITY.by.url } : {}) } } : {}) }).replace(/</g, '\\u003c');
    // the same credit About gives, for a reader without scripts
    const link = (t: string, u?: string) => (u ? `<a href="${esc(u)}">${esc(t)}</a>` : esc(t));
    const by = CITY.by ? `By ${link(CITY.by.name, CITY.by.url)}.` : '';
    return html.replaceAll('%CITY_TITLE%', () => esc(CITY.title))
      .replaceAll('%CITY_PAGE_TITLE%', () => esc(pageTitle))
      .replaceAll('%CITY_SUBTITLE%', () => subtitle)
      .replaceAll('%CITY_NAME%', () => esc(CITY.name))
      .replaceAll('%CITY_REGION%', () => esc(CITY.region))
      .replaceAll('%CITY_DESC%', () => esc(CITY.description))
      .replaceAll('%CITY_PICTURE%', () => esc(CITY.text?.picture ?? pageTitle))
      .replaceAll('%CITY_LD%', () => ld)
      .replaceAll('%CITY_BY%', () => (by ? `<p>${by}</p>` : ''))
      .replaceAll('%CITY_BOOT%', () => boot);
  },
  configureServer(s) {
    // the baked tiles, kept gzipped on disk
    s.middlewares.use('/city', (req, res, next) => {
      const p = join(tiles, (req.url ?? '').split('?')[0]);
      const z = p + '.gz';
      if (existsSync(z)) { res.setHeader('content-encoding', 'gzip'); res.setHeader('content-type', 'application/octet-stream'); createReadStream(z).pipe(res); }
      else if (existsSync(p) && p.includes('.')) { res.setHeader('content-type', p.endsWith('.json') ? 'application/json' : 'application/octet-stream'); createReadStream(p).pipe(res); }
      else { res.statusCode = 404; res.end(); }
    });
    // the city's own pictures and film
    s.middlewares.use((req, res, next) => {
      const rel = normalize(decodeURIComponent((req.url ?? '').split('?')[0])).replace(/^([/\\])+/, ''), p = join(cityStatic, rel);
      if ((rel === 'game/leuven.bin' || rel === 'game/streets.json') && existsSync(p + '.gz')) {
        res.setHeader('content-encoding', 'gzip');
        res.setHeader('content-type', 'application/octet-stream');
        createReadStream(p + '.gz').pipe(res);
        return;
      }
      if (!rel || rel.includes('..') || !p.startsWith(cityStatic) || !existsSync(p) || !statSync(p).isFile()) return next();
      const ext = /\.[a-z0-9]+$/i.exec(p)?.[0].toLowerCase() ?? ''; res.setHeader('content-type', MIME[ext] ?? 'application/octet-stream'); createReadStream(p).pipe(res);
    });
  },
  closeBundle() { if (existsSync(cityStatic)) cpSync(cityStatic, out, { recursive: true }); },
};

export default defineConfig({
  root,
  publicDir: join(root, 'static'),
  build: {
    outDir: out, emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1200,
    // Keep the surveyed alignment and rail profile cacheable across changes
    // to the passengers, cab or street scene.
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [
          { name: 'rail-profile', test: /\/shared\/spoor(lijn|bed)\.(ts|json)$/ },
          { name: 'street-props', includeDependenciesRecursively: false, test: /\/game\/(livingObjects|livingActivity|pigeons)\.ts$/ },
          { name: 'basin', includeDependenciesRecursively: false, test: /\/(shared\/vaartkom|game\/(boating|boatMotion|marina|mooring|lesson))\.ts$/ },
        ] },
      },
    },
  },
  server: { port: 5173, host: true, proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
  plugins: [city],
});
