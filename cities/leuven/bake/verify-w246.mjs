import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, tokio } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(tokio, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = ['Ravenstraat · Tokio Sushi Bar', 'Ravenstraat · Copy De Raaf'];
await streetWalk('w246', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Ravenstraat · Tokio Sushi Bar')
    : () => window.scene?.getObjectByName('Tokio_Sign') && window.scene?.getObjectByName('DeRaaf_Sign');
  await arrive(front(-6.161, 2.657), front(0.082, -0.75), ready, small);
  await look('southwest', front(0.174, -0.612), 0.199);
  await walk(front(-3.331, 1.736));
  await look('restaurant', front(-0.277, -0.553), 0.143);
  await walk(front(-1.315, 1.458));
  await look('post', front(-0.549, -1.585), 0.049);
  await walk(front(0.647, 1.542));
  await look('door', front(0.602, -2.153), -0.032);
  if (!baseline) {
    await walk(front(0.621, -1.286));
    await look('inside', front(0.502, -2.651), -0.199);
    await look('menu', front(1.812, -1.515), -0.381);
    await walk(front(0.647, 1.542));
  }
  await walk(front(2.359, 1.591));
  await look('lamps', front(0.423, -0.097), 0.457);
  await walk(front(4.278, 1.684));
  await look('recess', front(0.277, -0.706), 0.103);
  await walk(front(7.633, 1.911));
  await look('drive', front(9.341, -1.147), 0.094);
  await walk(front(9.692, 1.483));
  if (!baseline) {
    await walk(front(9.604, -2.339));
    await look('passage', front(9.633, -5.347), -0.153);
    await walk(front(9.692, 1.483));
  }
  await walk(front(12.672, 1.572));
  await look('red', front(13.545, -0.508), -0.099);
  await look('copy', front(18.921, -0.782), 0.153);
  await walk(front(15.396, 1.598));
  await look('window', front(18.381, -0.741), 0.025);
  await walk(front(17.763, 1.784));
  await look('blade', front(19.434, 0.242), 0.769);
  await walk(front(19.463, 1.757));
  await look('entry', front(19.419, -1.529), -0.101);
  if (!baseline) {
    await walk(front(19.501, 0.424));
    await look('printer', front(20.853, -1.83), -0.294);
    await walk(front(19.463, 1.757));
  }
  await walk(front(21.316, 1.396));
  await look('shop', front(20.085, -1.114), -0.06);
  await walk(front(23.683, 1.658));
  await look('reverse', front(19.728, -0.868), 0.134);
  await walk(front(25.812, 3.722));
  await look('northeast', front(19.652, -0.479), 0.259);
  await walk(front(22.588, 4.322));
  await look('sign', front(19.381, 0.346), 0.348);
  await walk(front(19.425, 4.719));
  await look('front', front(19.429, -0.759), 0.125);
  await look('upper', front(19.677, -0.216), 0.848);
  await walk(front(15.862, 4.715));
  await look('join', front(16.121, -0.542), 0.411);
  await walk(front(11.733, 4.593));
  await look('home', front(12.226, -0.567), 0.204);
  await walk(front(6.137, 4.299));
  await look('rail', front(5.436, -0.738), 0.388);
  await look('both', front(0.431, -0.491), 0.246);
  await walk(front(0.122, 4.751));
  await look('tokio', front(0.032, -0.509), 0.083);
  await look('three', front(-0.102, -0.376), 0.785);
  await walk(front(-4.688, 4.538));
  await look('corner', front(-0.255, -0.433), 0.257);
  if (!baseline) {
    for (const id of ['Tokio_Doors', 'Tokio_Sign', 'Tokio_Passage', 'DeRaaf_Doors', 'DeRaaf_Sign', 'DeRaaf_Printers'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 1);
    for (const id of old) assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 0);
  }
});
