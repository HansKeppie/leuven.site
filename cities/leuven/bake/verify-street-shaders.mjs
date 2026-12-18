import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://127.0.0.1:8787', out = 'shots/street-shaders'] = process.argv.slice(2);
const url = new URL(origin);
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
const fixture = process.argv.includes('--broken-rain');
assert.ok(local || (url.origin === 'https://leuven.site' && !fixture), 'Run the compiler fixture on a local build');
await mkdir(out, { recursive: true });
const start = performance.now();
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? (process.env.CI ? undefined : 'chrome'),
  args: process.env.CI ? ['--enable-unsafe-swiftshader'] : [],
});
const page = await browser.newPage({ viewport: { width: 540, height: 600 }, deviceScaleFactor: process.env.CI ? 0.5 : 1 });
page.setDefaultTimeout(process.env.CI ? 120000 : 30000);

// The test browser alone waits for the compiler. These checks cover
// programs prepared in the background as well as programs already drawn.
function instrument(breakRain) {
  sessionStorage.setItem('lb.force', '1');
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('lb.quality', '"mini"');
  localStorage.setItem('leuven.stamps', '["Boekarest"]');
  const audit = (window.shaderAudit = { weather: 'clear', links: 0, shaders: 0, rain: false });
  const api = WebGL2RenderingContext.prototype;
  const { shaderSource, compileShader, linkProgram } = api;
  const sources = new WeakMap();
  const fail = (variant, log, source) => {
    if (audit.error) return;
    const line = Number(/ERROR:\s*\d+:(\d+)/.exec(log)?.[1]);
    const snippet = source && line ? String(line) + ' | ' + source.split('\n')[line - 1] : '';
    audit.error = [audit.weather + ' · ' + variant, log.trim(), snippet].filter(Boolean).join('\n');
    window.reportBadProgram(audit.error);
  };
  api.shaderSource = function (shader, source) {
    const rain = source.includes('underCover(world)') && source.includes('shopOpening(world)');
    if (rain && breakRain) {
      // Reproduce a repeated identifier in the real rain vertex shader
      // without changing a game file, the server or the stored build.
      source = source.replace(/void\s+main\s*\(\s*\)\s*\{/, '$&\nfloat duplicateDrop = 0.;\nfloat duplicateDrop = 1.;');
    }
    const label = rain
      ? 'Street rain'
      : /#define SHADER_NAME[ \t]+([^\n]+)/.exec(source)?.[1].trim() ||
        /#define SHADER_TYPE[ \t]+([^\n]+)/.exec(source)?.[1].trim() ||
        'street';
    sources.set(shader, { label, source, rain });
    return shaderSource.call(this, shader, source);
  };
  api.compileShader = function (shader) {
    compileShader.call(this, shader);
    if (audit.error) return;
    const record = sources.get(shader);
    const stage = this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER ? 'vertex' : 'fragment';
    if (!this.getShaderParameter(shader, this.COMPILE_STATUS)) {
      fail(record.label + ' · ' + stage, this.getShaderInfoLog(shader) || 'Shader rejected', record.source);
      return;
    }
    audit.shaders++;
    if (record.rain) audit.rain = true;
  };
  api.linkProgram = function (program) {
    linkProgram.call(this, program);
    if (audit.error) return;
    if (!this.getProgramParameter(program, this.LINK_STATUS)) {
      const labels = (this.getAttachedShaders(program) ?? []).map((s) => sources.get(s)?.label);
      fail(labels.join(' / ') + ' · link', this.getProgramInfoLog(program) || 'Link rejected', '');
      return;
    }
    audit.links++;
  };
}
async function check() {
  await page.addInitScript(instrument, fixture);
  await page.goto(url.origin + '/?roam=-13.26969,444.30902,1.4559&camera=first&pitch=0.16', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('button', { name: 'Enter Taste (E)', exact: true }).waitFor();
  await page.waitForFunction(
    () => window.lb?.e?.streetFrame && window.lb.e.city.pending === 0 && window.shaderAudit.links > 0,
  );
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const clear = await page.evaluate(() => {
    const audit = window.shaderAudit;
    const state = { ...audit };
    audit.weather = 'rain';
    return state;
  });
  assert.ok(clear.links > 0 && clear.shaders > 0 && !clear.rain, JSON.stringify(clear));
  await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
  await page.waitForFunction(() => window.shaderAudit.rain && window.lb.U.uShower.value > 0.12);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const rain = await page.evaluate(() => ({ ...window.shaderAudit }));
  assert.ok(rain.links > clear.links && rain.shaders > clear.shaders && !rain.error, JSON.stringify(rain));
  assert.equal(await page.evaluate(() => localStorage.getItem('leuven.stamps')), '["Boekarest"]');
  assert.ok(!fixture, 'The invalid shader was accepted');
  const result = { clear, rain, elapsedMs: Math.round(performance.now() - start) };
  await writeFile(join(out, 'programs.json'), JSON.stringify(result, null, 2));
  console.log(result);
}
try {
  if (!local) {
    await page.route('**/*', (route) => {
      const req = route.request(),
        target = new URL(req.url());
      if (req.method() !== 'GET' || target.origin !== url.origin || target.pathname === '/api/stream')
        return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  let reject;
  const invalid = new Promise((_, fail) => {
    reject = fail;
  });
  await page.exposeFunction('reportBadProgram', (message) => reject(new Error(message)));
  page.on('pageerror', reject);
  await Promise.race([check(), invalid]);
} catch (error) {
  console.error('Street shader check failed after', Math.round(performance.now() - start), 'ms');
  throw error;
} finally {
  await browser.close();
}
