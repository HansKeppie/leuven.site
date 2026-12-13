// Browser acceptance for the published tiles, including actual pointer-driven picking.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:8787';
const media = process.argv[3] ?? fileURLToPath(new URL('../static/media/', import.meta.url));
mkdirSync(media, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  // Three.js reports failed material programs to the console, not pageerror.
  page.on('console', message => {
    if (message.type() === 'error' && /Shader Error|shader is not compiled|VALIDATE_STATUS false/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  const gameRequests = [];
  page.on('request', req => { if (/\/game\/|\/game-nav\.json|street-.*\.js/.test(req.url())) gameRequests.push(req.url()); });
  const ready = () => page.waitForFunction(() => window.lb?.e?.city && !document.querySelector('.boot'), null, {timeout: 90000});
  const settle = async () => {
    await page.waitForTimeout(1000);
    await page.waitForFunction(() => lb.e.city.pending === 0 && lb.e.city.stats().queue === 0, null, {timeout: 60000});
    await page.waitForTimeout(600);
  };
  const capture = name => page.screenshot({path:join(media, name + '.jpg'),quality:90});
  await page.goto(url, {waitUntil:'domcontentloaded'});
  assert.equal(await page.title(), 'Leuven · From the rooftops');
  assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), await page.title());
  await ready();
  assert.equal(await page.locator('.mast h1').textContent(), 'Leuven');
  assert.equal(await page.locator('.mast .subtitle').textContent(), 'From the rooftops');
  const picker = page.getByRole('combobox', {name:'Fly to a landmark'});
  await picker.waitFor();
  assert.equal(await picker.locator('option:enabled').count(), 10);
  assert.equal(await page.evaluate(()=>lb.clock.scenic), true);
  await page.waitForTimeout(8500);
  const dismiss = page.getByRole('button', {name:'Explore',exact:true});
  if (await dismiss.isVisible()) await dismiss.click();
  await settle();
  await capture('opening');
  assert.equal(gameRequests.length, 0, 'game content loaded during exploration');
  const pose = () => page.evaluate(() => ({...lb.e.rig.goal}));
  const home = await pose();
  await page.mouse.move(735, 470);
  await page.mouse.down(); await page.mouse.move(805,510,{steps:10}); await page.mouse.up();
  const pan = await pose();
  assert.ok(Math.hypot(pan.x-home.x, pan.z-home.z) > 5);
  await page.mouse.down({button:'right'}); await page.mouse.move(730,475,{steps:8}); await page.mouse.up({button:'right'});
  const tilted = await pose(); assert.ok(Math.abs(tilted.tilt-pan.tilt) > 1);
  await page.mouse.wheel(0,-220); await page.waitForTimeout(500); assert.ok((await pose()).dist < tilted.dist);
  await page.getByRole('button',{name:'Next landmark'}).click();
  assert.equal((await pose()).x, 48);
  await picker.selectOption({label:'Oude Markt'});
  assert.equal((await pose()).x, -77);
  await page.getByRole('button',{name:'Follow local time and weather'}).click();
  assert.equal(await page.evaluate(()=>lb.clock.scenic), false);
  await page.getByRole('button',{name:'Show a sunny summer afternoon'}).click();
  assert.equal(await page.evaluate(()=>lb.clock.scenic), true);
  await page.keyboard.press('t');
  const slider = page.getByRole('slider',{name:'Time of day for lighting'});
  for (const hour of [1,13]) {
    await slider.fill(String(hour));
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(()=>lb.e.night > .5), hour === 1);
  }
  await page.getByRole('button',{name:'Real time',exact:true}).click();
  await page.keyboard.press('Escape');
  await page.evaluate(()=>lb.e.rig.snap({x:43,z:77,dist:480,az:155,tilt:44}));
  await settle(); await capture('grote-markt');
  await page.waitForTimeout(2000);
  const shared = page.url();
  assert.ok(new URL(shared).hash.length > 10);
  await page.reload({waitUntil:'domcontentloaded'}); await ready(); await settle();
  assert.equal(Math.round((await pose()).dist),480);
  await page.evaluate(()=>lb.e.rig.snap({x:56,z:107,dist:280,az:236,tilt:44})); await settle();
  const point = await page.evaluate(()=>{
    for(let y=innerHeight*.15;y<innerHeight*.78;y+=8) for(let x=innerWidth*.2;x<innerWidth*.8;x+=10){
      const b=lb.e.city.pick(lb.e.rig.ray(x,y));
      if(b?.name?.includes('Stadhuis')) return {x,y};
    }
    return null;
  });
  assert.ok(point,'Town Hall could not be picked');
  await page.mouse.click(point.x,point.y);
  await page.getByRole('heading',{name:/Stadhuis/}).waitFor();
  await page.waitForTimeout(600);
  await capture('town-hall');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({home,shared,building:'Stadhuis van Leuven', errors,gameRequests}, null, 2));
} finally { await browser.close(); }
