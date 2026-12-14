import { once } from 'node:events';
import { createServer } from 'node:http';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import { attachRoam } from '../server/src/game/presence.ts';
import { readPose, staleAfter, type PlayerPin, type Pose } from '../shared/presence.ts';

const origin = 'https://leuven.site';
const start: Pose = { x: 41, y: 25.7, z: 83.3, yaw: 1.4, speed: 0, jacket: 3, mode: 'walk' };
let url: string;
let pins: PlayerPin[];
let close: () => void;

beforeEach(async () => {
  const server = createServer();
  pins = [];
  const shutdown = attachRoam(server, origin, '', (next) => {
    pins = next;
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('missing address');
  url = 'ws://127.0.0.1:' + address.port + '/api/roam';
  close = () => {
    shutdown();
    server.close();
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  close();
});

async function player(pose: object = start) {
  const ws = new WebSocket(url, { origin });
  let peers = new Map<number, Pose>();
  ws.on('message', (data) => {
    const packet = JSON.parse(data.toString());
    if (Array.isArray(packet)) peers = new Map(packet);
  });
  const [hello] = await once(ws, 'message');
  ws.send(JSON.stringify(pose));
  return { ws, id: Number(hello.toString()), peers: () => peers };
}

it('relays only current game poses under server-issued numbers across the whole city', async () => {
  const a = await player();
  const b = await player({ ...start, id: a.id, x: 2222, extra: 'ignored' });
  expect(b.id).not.toEqual(a.id);
  await vi.waitFor(() => {
    expect(a.peers().get(b.id)).toEqual({ ...start, x: 2222 });
    expect(b.peers().get(a.id)).toEqual(start);
  });
  a.ws.send(JSON.stringify({ ...start, mode: 'board', x: 52.334 }));
  await vi.waitFor(() => expect(b.peers().get(a.id)).toEqual({ ...start, mode: 'board', x: 52.33 }));
  a.ws.close();
  await vi.waitFor(() => expect(b.peers().has(a.id)).toBe(false));
});

it('expires stale connections even when a close frame never arrives', async () => {
  const a = await player();
  await vi.waitFor(() => expect(a.peers().has(a.id)).toBe(true));
  const disconnected = once(a.ws, 'close');
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + staleAfter + 1);
  await disconnected;
});

it('rejects other origins and endpoints', async () => {
  for (const [path, from, expected] of [
    ['', 'https://example.org', 403],
    ['/other', origin, 404],
  ] as const) {
    const ws = new WebSocket(url + path, { origin: from });
    const [error] = await once(ws, 'error');
    expect(error.message).toContain(String(expected));
  }
});

it('drops invalid packets without removing the other players', async () => {
  const a = await player();
  const b = await player();
  await vi.waitFor(() => expect(a.peers().size).toBe(2));
  b.ws.send('invalid');
  await vi.waitFor(() => expect([...a.peers().keys()]).toEqual([a.id]));
  for (const invalid of [
    { x: NaN },
    { y: null },
    { z: 50000 },
    { yaw: Infinity },
    { speed: -103 },
    { jacket: 1.2 },
    { mode: 'unknown' },
  ])
    expect(readPose({ ...start, ...invalid })).toBeUndefined();
});

it('publishes only map coordinates and clears the final dot when the last player leaves', async () => {
  const a = await player();
  await vi.waitFor(() => expect(pins).toEqual([[a.id, start.x, start.y, start.z]]));
  a.ws.close();
  await vi.waitFor(() => expect(pins).toEqual([]));
});
