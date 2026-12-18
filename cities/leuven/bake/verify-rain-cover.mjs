import { jazzRoom } from '../../../shared/kater.ts';
import { travelCafe } from '../../../shared/via.ts';
import { stanRoom } from '../../../shared/stan.ts';
import { glassRoom } from '../../../shared/zarza.ts';
import { musselRoom } from '../../../shared/valck.ts';
import { latticeRoom } from '../../../shared/trente.ts';
import { salon } from '../../../shared/taste.ts';
import { pizzaHall } from '../../../shared/otomat.ts';
import { bagelBar } from '../../../shared/nosh.ts';
import { steelCafe } from '../../../shared/staal.ts';
import { trattoria } from '../../../shared/guzzi.ts';
import { mokBar } from '../../../shared/mok.ts';
import { coffeeHouse, coffeeWindows } from '../../../shared/madmum.ts';
import { comicShop } from '../../../shared/comics.ts';
import { peacockRoom } from '../../../shared/raffat.ts';
import { pizzeria } from '../../../shared/baracca.ts';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { mediterranee, frontPoint } from '../../../shared/fittedFronts.ts';
import { lunchRoom } from '../../../shared/lukemieke.ts';
import { taproom } from '../../../shared/domus.ts';
import { bookshop } from '../../../shared/barboek.ts';
import { deWerf } from '../../../shared/werf.ts';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';
import { stationDoor, railPoint } from '../../../shared/spoorlijn.ts';
import { gateway, castlePoint } from '../../../shared/arenberg.ts';
import { brusselsestraat, storefrontPoint } from '../../../shared/streetDetails.ts';

const [origin = 'http://127.0.0.1:8797', output = 'shots/rain-cover'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 820, height: 525 } });
page.setDefaultTimeout(45000);
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
page.on('console', (m) => { if (/shader error|invalid operation|webgl.*error/i.test(m.text())) issues.push(m.text()); });
const button = (name) => page.getByRole('button', { name, exact: true });
async function arrive({ x, z, yaw }) {
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(',') + '&camera=first', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.drops = scene.getObjectByName('Street rain');
      return render.call(this, scene, cam, ...args);
    };
  });
  const settings = page.locator('.roam-options > summary');
  await settings.click();
  await page.getByLabel('Weather', { exact: true }).selectOption('rain');
  await settings.click();
  await page.waitForFunction(() => window.drops?.visible && window.lb.U.uShower.value > 0.9);
  // Run the built vertex shader on a small test canvas with one fixed drop.
  // Read its clip position via transform feedback, keeping the game untouched.
  await page.evaluate(() => {
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2');
    const program = gl.createProgram();
    function attach(type, text) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    attach(gl.VERTEX_SHADER, '#define attribute in\n#define varying out\n' +
      'in vec3 position; uniform vec3 cameraPosition; uniform mat4 viewMatrix, projectionMatrix;\n' +
      window.drops.material.vertexShader);
    attach(gl.FRAGMENT_SHADER, 'out vec4 outColor; void main(){outColor=vec4(1.);}');
    gl.transformFeedbackVaryings(program, ['gl_Position'], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buffer);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, 16, gl.STREAM_READ);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffer);
    for (const id of ['viewMatrix', 'projectionMatrix'])
      gl.uniformMatrix4fv(gl.getUniformLocation(program, id), false, [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
    gl.enable(gl.RASTERIZER_DISCARD);
    const point = new Float32Array(4);
    window.covered = ({ x, y, z }) => {
      // The drop volume wraps every 26 metres around the camera.
      const seed = v => (v / 26 + 0.5) - Math.floor(v / 26 + 0.5);
      gl.uniform1f(gl.getUniformLocation(program, 'uAwningFloor'), window.lb.U.uAwningFloor.value);
      gl.uniform3f(gl.getUniformLocation(program, 'cameraPosition'), x, y, z);
      gl.vertexAttrib4f(gl.getAttribLocation(program, 'seed'), seed(x), seed(y), seed(z), 0.5);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, 1);
      gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, point);
      if (point[0] === 2 && point[1] === 2 && point[2] === 2) return true;
      if (Math.hypot(point[0] - x, point[1] - y, point[2] - z) > 0.002) throw Error('Wrong sample ' + point);
      return false;
    };
  });
}
async function checks(name, covered, points = []) {
  const values = await page.evaluate((points) => {
    const { x, y, z } = window.lb.U.uTorch.value;
    if (!window.drops.visible || window.drops.geometry.instanceCount < 12000) throw Error('Rain disabled');
    return [{ x, y, z }, ...points].map((p) => ({ ...p, covered: window.covered(p) }));
  }, points);
  for (const point of values) assert.equal(point.covered, covered, name + ' ' + JSON.stringify(point));
  console.log(name, values[0], values.length, 'samples');
  await page.screenshot({ path: join(output, name + '.jpg'), quality: 90 });
}
async function walk(x) {
  await page.keyboard.down('w');
  try { await page.waitForFunction((x) => window.lb.U.uTorch.value.x < x, x, { timeout: 16000 }); }
  finally { await page.keyboard.up('w'); }
}

try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive({ ...frontPoint(mediterranee, 0, .8), yaw: mediterranee.yaw });
  await page.waitForFunction(() => window.lb.U.uAwningFloor.value > 0);
  const floor = await page.evaluate(() => window.lb.U.uAwningFloor.value);
  const sample = (u, d, y) => ({ ...frontPoint(mediterranee, u, d), y: floor + y });
  await checks('trays', true, [-1.76,-.85,.85,1.76].flatMap(u =>
    [sample(u, .3, 2.84), sample(u, 1.05, 1.65), sample(u, 1.32, 2.55)]));
  for (const point of [sample(0, 1.44, 1), sample(-2.09, .6, 1), sample(0, 1.3, 2.69)])
    assert.equal(await page.evaluate(p => window.covered(p), point), false);
  await arrive(lunchRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Lukemieke_Room'));
  await checks('vlamingenstraat', false, [lunchRoom.point(0,.62), lunchRoom.at(2.94,-3)].map(p=>({...p,y:40.85})));
  await button('Enter Lukemieke (E)').click();
  await button('Back to Vlamingenstraat (E)').waitFor();
  await checks('lunch', true, [lunchRoom.point(0,-2),lunchRoom.at(0,-9),lunchRoom.at(-2,-3)].map(p=>({...p,y:40.85})));
  await arrive(peacockRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Raffat_Room'));
  await checks('raffat-street', false, [peacockRoom.point(0,.62), peacockRoom.at(2.8,-8)].map(p=>({...p,y:36.4})));
  await button('Enter Raffat (E)').click();
  await button('Back to Naamsestraat (E)').waitFor();
  await checks('raffat', true, [peacockRoom.at(0,-2),peacockRoom.at(-1.46,-5),peacockRoom.at(.02,-12)].map(p=>({...p,y:40.55})));
  await arrive(trattoria.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Guzzi_Room'));
  await checks('guzzi-street', false, [trattoria.point(0,.71),trattoria.at(2.91,-3.6)].map(p=>({...p,y:40.21})));
  await button('Enter Ristorante Guzzi (E)').click();
  await button('Back to Frederik Lintsstraat (E)').waitFor();
  await checks('guzzi', true, [trattoria.point(0,-2),trattoria.at(-1,-8.7),trattoria.at(-3.1,-4)].map(p=>({...p,y:40.21})));
  await arrive(mokBar.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Mok_Room'));
  await checks('mok-street', false, [mokBar.point(0,.71),mokBar.at(2.56,-3.6)].map(p=>({...p,y:27.5})));
  await button('Enter MOK (E)').click();
  await button('Back to Diestsestraat (E)').waitFor();
  await checks('mok', true, [mokBar.point(0,-2),mokBar.at(-1,-8.7),mokBar.at(1.7,-5)].map(p=>({...p,y:27.5})));
  await arrive(steelCafe.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Staal_Room'));
  await checks('staal-street', false, [steelCafe.point(0,.76),steelCafe.at(4.05,-3.6)].map(p=>({...p,y:23.84})));
  await button('Enter Koffie en Staal (E)').click();
  await button('Back to Dirk Boutslaan (E)').waitFor();
  await checks('staal', true, [steelCafe.point(0,-2),steelCafe.at(-1,-8.7),steelCafe.at(1.7,-5)].map(p=>({...p,y:23.84})));
  await arrive(bagelBar.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Nosh_Room'));
  await checks('nosh-street', false, [bagelBar.point(0,.76),bagelBar.at(5.4,-3.6)].map(p=>({...p,y:30.42})));
  await button('Enter Nosh (E)').click();
  await button('Back to Naamsestraat (E)').waitFor();
  await checks('nosh', true, [bagelBar.point(0,-2),bagelBar.at(-1,-8.7),bagelBar.at(1.7,-5)].map(p=>({...p,y:30.42})));
  await arrive(latticeRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Trente_Room'));
  const dining = (u, d) => ({...latticeRoom.point(u, d), y: 24.48});
  await checks('trente-street', false, [dining(0, .76), dining(-14.11, -3.1), dining(4.6, -2.41)]);
  await button('Enter Trente (E)').click();
  await button('Back to Grasmushof (E)').waitFor();
  await checks('trente', true, [dining(0, .09), dining(-3.21, -2.14), dining(-8.1, -3.2), dining(-12.9, -4.11)]);
  await arrive(salon.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Taste_Room'));
  await checks('taste-street', false, [salon.point(0,.76),salon.at(2.69,-7.2),salon.at(-4.46,-6)].map(p=>({...p,y:40.27})));
  await button('Enter Taste (E)').click();
  await button('Back to Naamsestraat (E)').waitFor();
  await checks('taste', true, [salon.point(0,.09),salon.at(3.71,-2.14),salon.at(-1,-9.6),salon.at(-3.54,-6.8)].map(p=>({...p,y:40.27})));
  await arrive(stanRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Stan_Room'));
  await checks('stan-street', false, [stanRoom.point(0,.78),stanRoom.point(-3,-.08),stanRoom.point(4,-.14)].map(p=>({...p,y:38.2})));
  await button('Enter Bar Stan (E)').click();
  await button('Back to Frans Nensstraat (E)').waitFor();
  await checks('stan', true, [stanRoom.point(0,-2),stanRoom.point(-2.51,-2),stanRoom.point(4.4,-3)].map(p=>({...p,y:38.2})));
  await arrive(travelCafe.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('ViaVia_Room'));
  await checks('via-street', false, [travelCafe.at(0,.71),travelCafe.at(-3,.74),travelCafe.at(4,.59)].map(p=>({...p,y:35.1})));
  await button('Enter ViaVia (E)').click();
  await button('Back to Naamsesteenweg (E)').waitFor();
  await checks('via', true, [travelCafe.point(0,-2),travelCafe.at(-2.51,-4),travelCafe.at(4.4,-3)].map(p=>({...p,y:35.1})));
  await arrive(jazzRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Kater_Room'));
  await checks('kater-street', false, [jazzRoom.at(0,.71),jazzRoom.at(-3,.74),jazzRoom.at(4,.59)].map(p=>({...p,y:21.82})));
  await button('Enter De Blauwe Kater (E)').click();
  await button('Back to Mechelsestraat (E)').waitFor();
  await checks('kater', true, [jazzRoom.point(0,-2),jazzRoom.at(-2.51,-4),jazzRoom.at(4.4,-3)].map(p=>({...p,y:21.82})));
  await arrive(glassRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Zarza_Room'));
  await checks('zarza-street', false, [glassRoom.point(0,.78),glassRoom.at(-3.1,-3.6)].map(p=>({...p,y:31.3})));
  await button('Enter Zarza (E)').click();
  await button('Back to Bondgenotenlaan (E)').waitFor();
  await checks('zarza', true, [glassRoom.point(0,-2),glassRoom.at(0,-15.7),glassRoom.at(-1.9,-5)].map(p=>({...p,y:31.3})));
  await arrive(musselRoom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Valck_Room'));
  await checks('valck-street', false, [musselRoom.point(0,.78),musselRoom.at(-3.78,-3.6)].map(p=>({...p,y:32.1})));
  await button('Enter De Valck (E)').click();
  await button('Back to Tiensestraat (E)').waitFor();
  await checks('valck', true, [musselRoom.point(0,-2),musselRoom.at(0,-8.7),musselRoom.at(-2.87,-5)].map(p=>({...p,y:32.1})));
  await arrive(pizzaHall.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Otomat_Room'));
  await checks('otomat-street', false, [pizzaHall.point(0,1.89),pizzaHall.at(4.84,-3.6)].map(p=>({...p,y:33.44})));
  await button('Enter Otomat (E)').click();
  await button('Back to Tiensestraat (E)').waitFor();
  await checks('otomat', true, [pizzaHall.point(0,1.18),pizzaHall.point(0,-2),pizzaHall.at(-1,-8.7),pizzaHall.at(1.7,-5)].map(p=>({...p,y:33.44})));
  await arrive(coffeeHouse.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Madmum_Room'));
  await checks('madmum-street', false, [coffeeHouse.point(0,.68),frontPoint(coffeeWindows,3,2.24)].map(p=>({...p,y:33.4})));
  await button('Enter Madmum (E)').click();
  await button('Back to Tiensestraat (E)').waitFor();
  await checks('madmum', true, [coffeeHouse.point(0,-2),coffeeHouse.at(-1.5,-4),coffeeHouse.at(4.5,-5),frontPoint(coffeeWindows,3,1.77)].map(p=>({...p,y:33.4})));
  await arrive(comicShop.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Besloten_Room'));
  await checks('comics-street', false, [comicShop.point(0,.68), comicShop.at(3.43,-3)].map(p=>({...p,y:25.4})));
  await button('Enter Het Besloten Land (E)').click();
  await button('Back to Parijsstraat (E)').waitFor();
  await checks('comics', true, [comicShop.point(0,-2),comicShop.at(-1.52,-6),comicShop.at(1.5,-9)].map(p=>({...p,y:25.4})));
  await arrive(pizzeria.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Baracca_Room'));
  await checks('pizza-street', false, [pizzeria.point(0,.62), pizzeria.at(5.42,-3)].map(p=>({...p,y:32.3})));
  await button('Enter Baracca (E)').click();
  await button('Back to Tiensestraat (E)').waitFor();
  await checks('pizzeria', true, [pizzeria.point(0,-2),pizzeria.at(.58,-9),pizzeria.at(2.71,-4)].map(p=>({...p,y:32.3})));
  await arrive(taproom.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Domus_Room'));
  await checks('tiensestraat', false, [taproom.point(0,.62), taproom.at(2.69,-3)].map(p=>({...p,y:31.8})));
  await button('Enter Domus (E)').click();
  await button('Back to Tiensestraat (E)').waitFor();
  await checks('taproom', true, [taproom.point(0,-2),taproom.at(0,-9),taproom.at(-2,-3)].map(p=>({...p,y:31.8})));
  await arrive(bookshop.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Barboek_Room'));
  await checks('bookshop-pavement', false, [bookshop.point(0,.35), bookshop.at(6,.5)].map(p=>({...p,y:21.3})));
  await button('Enter Barbóék (E)').click();
  await button('Back to Schrijnmakersstraat (E)').waitFor();
  await checks('reading-room', true, [bookshop.point(0,-2),bookshop.at(2,-9),bookshop.at(4,-2)].map(p=>({...p,y:21.3})));
  await arrive(deWerf.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Werf_Room'));
  await checks('terrace', false, [deWerf.point(0,2.1), deWerf.point(-4,1.81)].map(p => ({...p, y:35})));
  await button('Enter De Werf (E)').click();
  await button('Back to Hogeschoolplein (E)').waitFor();
  await checks('cafe', true, [deWerf.point(-4,-1.34), deWerf.point(1,-4), deWerf.point(0,1.38)]
    .map(p => ({...p, y:35})));
  await arrive(chipShop.approach);
  await page.waitForFunction(() => window.scene?.getObjectByName('Pepas_Counter'));
  await checks('corner', false, [chipShop.point(0,.15), shopPoint(1,.2), shopPoint(-1.41,-2)]
    .map(p => ({...p, y:34})));
  await button('Enter Pepas (E)').click();
  await button('Back to Naamsestraat (E)').waitFor();
  await checks('counter', true, [chipShop.point(0,-.15), shopPoint(1,-4), shopPoint(-.79,-2)]
    .map(p => ({...p, y:34})));
  await arrive(stationDoor);
  await checks('hall', true, [{ x: 1059, y: 33, z: -170 }, { x: 1066, y: 34, z: -173 }]);
  await button('Platform 1 (E)').click();
  await button('Ride to Heverlee (E)').waitFor();
  const roof = [];
  for (const bay of [-80, -40, 0, 40, 80]) {
    for (let k = 0; k < 5; k++) for (const edge of [-6.9, 0, 6.9])
      roof.push({ ...railPoint(0, bay, -2.11 - k * 14.32 + edge), y: 33 });
  }
  await checks('canopy', true, roof);
  await button('Martelarenplein (Z)').click();
  await walk(1055);
  await checks('square', false, [
    { ...railPoint(0, 0, 5.4), y: 33 },
    { ...railPoint(0, 0, -2.11), y: 46 },
    { ...railPoint(0, 20, -2.11), y: 40 },
  ]);
  await arrive(gateway);
  await page.waitForFunction(() => window.scene?.getObjectByName('Arenberg · Waterrad'));
  await checks('bridge', false);
  await walk(-1198);
  await checks('gate', true, [-14, -12, -6, 0, 3.2].flatMap(d =>
    [-1.25, 0, 1.25].map(u => ({ ...castlePoint(7.2 + u, d), y: 26 }))));
  await walk(-1210);
  await checks('court', false);
  await arrive({ x: -16.135, z: 53.757, yaw: 1.2308 });
  await page.waitForFunction(() => window.scene?.getObjectByName('Brusselsestraat · gallery'));
  await checks('east', false);
  await walk(-21);
  await checks('arcade', true, [-4.7, 0, 4.7].flatMap(u =>
    [0.35, 1.6, 3.1].map(d => ({ ...storefrontPoint(brusselsestraat, u, d), y: 27 }))));
  await walk(-26.25);
  await checks('west', false, [{ ...storefrontPoint(brusselsestraat, 0, 3.55), y: 27 }]);
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
