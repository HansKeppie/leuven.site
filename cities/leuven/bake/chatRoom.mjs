// Exercise the game client (including production builds) without sending chat to public players.
import { once } from 'node:events';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { attachRoam } from '../../../server/src/game/presence.ts';

export async function chatRoom(browser, origin) {
  const server = createServer();
  const shutdown = attachRoam(server, origin, '');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const errors = [];
  const url = 'ws://127.0.0.1:' + server.address().port + '/api/roam';
  async function enter(drop, small = false) {
    const page = await browser.newPage({
      viewport: small ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: small,
    });
    page.on('pageerror', (err) => errors.push(err.message));
    await page.routeWebSocket('**/api/isolated-roam', (socket) => {
      const ws = new WebSocket(url, { origin });
      socket.onMessage((data) => ws.send(data));
      socket.onClose(() => ws.close());
      ws.on('message', (data) => socket.send(data.toString()));
      ws.on('close', () => socket.close());
      ws.on('error', (err) => errors.push(err.message));
    });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      const Socket = window.WebSocket;
      window.WebSocket = class extends Socket {
        constructor(url, ...args) {
          const address = new URL(url, location.href);
          const room = address.pathname === '/api/roam';
          // Fail closed if interception is unavailable.
          if (room) address.pathname = '/api/isolated-roam';
          super(address, ...args);
          if (room) window.session = this;
        }
      };
    });
    await page.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        window.scene = scene;
        window.cam = cam;
        return draw.call(this, scene, cam, ...args);
      };
    });
    await page.waitForFunction(() => window.scene && window.lb.e.city.pending === 0);
    return page;
  }
  return {
    enter,
    errors,
    close() {
      shutdown();
      server.close();
    },
  };
}

export const count = (page, n) =>
  page.waitForFunction((n) => document.querySelector('.roam-presence')?.textContent === n + ' online', n);
export const playerId = async (page) => Number(await page.locator('.roam-presence').getAttribute('data-player'));
export const say = async (page, text) => {
  await page.locator('.roam-chat-toggle').click();
  await page.locator('#roam-chat input').fill(text);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
};
