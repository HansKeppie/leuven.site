import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { clientKey, RateLimiter } from '../core/guard.ts';
import {
  chatText,
  keepAlive,
  poseInterval,
  readPose,
  staleAfter,
  type PlayerPin,
  type Pose,
} from '../../../shared/presence.ts';

type Peer = { id: number; address: string; seen: number; pose?: Pose; chat?: boolean };

// One live room per game server. No position history or chat transcript.
export function attachRoam(server: Server, publicUrl: string, trust: string, onMap?: (pins: PlayerPin[]) => void) {
  const room = new WebSocketServer({
    noServer: true,
    clientTracking: false,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  const peers = new Map<WebSocket, Peer>();
  const limiter = new RateLimiter(4000);
  const origin = publicUrl && new URL(publicUrl).origin;
  let next = 1,
    changed = false,
    broadcastAt = 0;
  server.on('upgrade', (req, socket, head) => {
    const reject = (reason: string) => socket.end('HTTP/1.1 ' + reason + '\r\nConnection: close\r\n\r\n');
    if (req.url !== '/api/roam') return reject('404 Not Found');
    if (req.headers.origin !== (origin || 'http://' + req.headers.host)) return reject('403 Forbidden');
    const address = clientKey(req, trust);
    if (
      peers.size >= 64 ||
      !limiter.take(address, 1, 16) ||
      [...peers.values()].filter((p) => p.address === address).length >= 12
    )
      return reject('429 Too Many Requests');

    room.handleUpgrade(req, socket, head, (ws) => {
      const peer: Peer = { id: next++, address, seen: Date.now() };
      peers.set(ws, peer);
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        if (peers.delete(ws) && peer.pose) changed = true;
      });
      ws.on('message', (message, binary) => {
        if (binary || !limiter.take('player:' + peer.id, 16, 32)) return ws.terminate();
        let data: unknown;
        try {
          data = JSON.parse(message.toString());
        } catch {
          return ws.terminate();
        }
        if (typeof data === 'object' && data && 'say' in data) {
          const text = chatText(data.say);
          if (!peer.chat || !peer.pose || !text) return;
          if (!limiter.take('chat:' + peer.id, 0.8, 4) || !limiter.take('room:' + address, 3, 10)) {
            ws.send(JSON.stringify({ slow: true }));
            return;
          }
          const line = JSON.stringify({ sender: peer.id, text });
          for (const [recipient, viewer] of peers) {
            if (viewer.chat && recipient.readyState === WebSocket.OPEN && recipient.bufferedAmount < 16384)
              recipient.send(line);
          }
          return;
        }
        const pose = readPose(data);
        if (!pose) return ws.terminate();
        // A complete room snapshot names one owner of a route slot. A
        // losing reach unwinds on that client when it sees the winner.
        // Closing the socket or leaving the vehicle releases the slot.
        const vehicle = pose.vehicle;
        if (vehicle) {
          for (const other of peers.values()) {
            if (other === peer || other.pose?.vehicle?.key !== vehicle.key) continue;
            delete pose.vehicle;
            delete pose.bike;
            pose.mode = 'walk';
            break;
          }
        }
        // Older open tabs understand only pose arrays.
        peer.chat = (data as { chat?: unknown }).chat === true;
        peer.seen = Date.now();
        peer.pose = pose;
        changed = true;
      });
      ws.send(JSON.stringify(peer.id));
      changed = true;
    });
  });
  const timer = setInterval(() => {
    if (!peers.size && !changed) return;
    const now = Date.now();
    for (const [ws, peer] of peers) {
      if (now - peer.seen > staleAfter || ws.bufferedAmount > 128 * 1024) {
        peers.delete(ws);
        ws.terminate();
        changed = true;
      }
    }
    if (!changed && now - broadcastAt < keepAlive) return;
    changed = false;
    broadcastAt = now;
    // A single complete snapshot also covers missed updates and departures.
    const roster: [number, Pose][] = [];
    for (const { id, pose } of peers.values()) if (pose) roster.push([id, pose]);
    onMap?.(roster.map(([id, p]) => [id, p.x, p.y, p.z]));
    const snapshot = JSON.stringify(roster);
    for (const ws of peers.keys()) if (ws.readyState === WebSocket.OPEN && !ws.bufferedAmount) ws.send(snapshot);
  }, poseInterval);
  timer.unref();
  return () => {
    clearInterval(timer);
    for (const ws of peers.keys()) ws.terminate();
    room.close();
  };
}
