import { once } from 'node:events';
import { createServer } from 'node:http';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import { attachRoam } from '../server/src/game/presence.ts';
import { chatLimit, chatText, readPose, staleAfter, type PlayerPin, type Pose } from '../shared/presence.ts';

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
  const messages: unknown[] = [];
  let peers = new Map<number, Pose>();
  ws.on('message', (data) => {
    const packet = JSON.parse(data.toString());
    if (Array.isArray(packet)) peers = new Map(packet);
    else if (typeof packet === 'object') messages.push(packet);
  });
  const [hello] = await once(ws, 'message');
  ws.send(JSON.stringify(pose));
  return { ws, messages, id: Number(hello.toString()), peers: () => peers };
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

it('relays one occupied vehicle, preserves a legacy walker and releases the claim on disconnect', async () => {
  const vehicle = {
    key: 'driving:3700:2',
    slot: 3,
    time: 1.027,
    phase: 'exchange',
    side: -1,
    x: start.x,
    y: start.y,
    z: start.z,
    yaw: 0.22,
    grade: 0,
    bank: 0,
    steer: 0,
    wheel: -1.5,
    crank: 0,
    weight: 1,
    backwards: false,
  };
  const packet = { ...start, mode: 'ride', vehicle };
  const legacy = await player();
  const winner = await player(packet);
  await vi.waitFor(() => expect(legacy.peers().get(winner.id)).toEqual(packet));
  const other = await player(packet);
  await vi.waitFor(() => {
    expect(winner.peers().get(other.id)).toEqual(start);
    expect(other.peers().get(winner.id)).toEqual(packet);
    expect(other.peers().get(legacy.id)).toEqual(start);
  });
  winner.ws.close();
  await vi.waitFor(() => expect(legacy.peers().has(winner.id)).toBe(false));
  other.ws.send(JSON.stringify(packet));
  await vi.waitFor(() => expect(legacy.peers().get(other.id)).toEqual(packet));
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

it('accepts short, single-line chat including accents and emoji', () => {
  expect(chatText('  Hé\n\u202ethere 🛹  ')).toBe('Hé there 🛹');
  expect(chatText('x'.repeat(chatLimit))).toHaveLength(chatLimit);
  for (const bad of [false, null, [], {}, 76, 'x'.repeat(chatLimit + 1), '  \u0000\u200b '])
    expect(chatText(bad)).toBe('');
});

it('echoes once under the sender’s own id and keeps text off maps, legacy clients and later connections', async () => {
  const a = await player({ ...start, chat: true });
  const b = await player({ ...start, chat: true, x: 2200 });
  const older = await player();
  await vi.waitFor(() => expect(a.peers().size).toBe(3));
  older.ws.send(JSON.stringify({ say: 'old' }));
  for (const say of [null, ' ', 'x'.repeat(chatLimit + 1), '<b>Dag!</b>'])
    a.ws.send(JSON.stringify({ say, sender: b.id }));
  const first = { sender: a.id, text: '<b>Dag!</b>' };
  await vi.waitFor(() => expect(b.messages).toEqual([first]));
  const late = await player({ ...start, chat: true });
  await vi.waitFor(() => expect(late.peers().size).toBe(4));
  b.ws.send(JSON.stringify({ say: 'Hey!' }));
  const reply = { sender: b.id, text: 'Hey!' };
  await vi.waitFor(() => expect(late.messages).toEqual([reply]));
  expect(a.messages).toEqual([first, reply]);
  expect(older.messages).toEqual([]);
  expect(b.peers().get(a.id)).toEqual(start);
  expect(pins.find((pin) => pin[0] === a.id)).toEqual([a.id, start.x, start.y, start.z]);
});

it('throttles chat separately from movement and warns only the sender', async () => {
  const a = await player({ ...start, chat: true });
  const b = await player({ ...start, chat: true });
  await vi.waitFor(() => expect(a.peers().size).toBe(2));
  for (let i = 0; i < 5; i++) a.ws.send(JSON.stringify({ say: 'hi' }));
  a.ws.send(JSON.stringify({ ...start, chat: true, x: 70 }));
  await vi.waitFor(() => expect(b.peers().get(a.id)?.x).toBe(70));
  expect(a.messages).toEqual([...b.messages, { slow: true }]);
  expect(b.messages).toHaveLength(4);
});

it('stops relaying chat in either direction when a player opts out and still relays movement', async () => {
  const a = await player({ ...start, chat: true });
  const b = await player({ ...start, chat: true });
  await vi.waitFor(() => expect(a.peers().size).toBe(2));
  b.ws.send(JSON.stringify({ ...start, chat: false, x: 66 }));
  await vi.waitFor(() => expect(a.peers().get(b.id)?.x).toBe(66));
  b.ws.send(JSON.stringify({ say: 'disabled' }));
  a.ws.send(JSON.stringify({ say: 'alone' }));
  await vi.waitFor(() => expect(a.messages).toEqual([{ sender: a.id, text: 'alone' }]));
  b.ws.send(JSON.stringify({ ...start, chat: true, x: 67 }));
  b.ws.send(JSON.stringify({ say: 'back' }));
  await vi.waitFor(() => expect(b.messages).toEqual([{ sender: b.id, text: 'back' }]));
  expect(a.messages.at(-1)).toEqual({ sender: b.id, text: 'back' });
});
