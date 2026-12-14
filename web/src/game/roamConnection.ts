import {
  chatText,
  keepAlive,
  poseInterval,
  readPose,
  staleAfter,
  type ChatLine,
  type Pose,
  type Roster,
} from '../../../shared/presence.ts';

const setting = 'leuven.multiplayer';
export function multiplayerEnabled() {
  try {
    return localStorage.getItem(setting) !== 'off';
  } catch {
    return true;
  }
}

export function roamConnection(
  status: (enabled: boolean, id: number, others: Roster) => void,
  chat: { receive: (line?: ChatLine) => void; subscribed: () => boolean; roster: (others: Roster) => void },
) {
  const others: Roster = new Map();
  let enabled = multiplayerEnabled(),
    away = false;
  let socket: WebSocket | undefined,
    me = 0,
    lastReply = 0,
    retryAt = 0,
    delay = 1000;
  let elapsed = 0,
    pose: Pose | undefined,
    previous = '',
    sent = 0;
  function reset() {
    const old = socket;
    socket = undefined;
    old?.close();
    me = 0;
    previous = '';
    others.clear();
    status(enabled, me, others);
  }
  function reconnect() {
    reset();
    retryAt = performance.now() + delay;
    delay = Math.min(16000, delay * 2);
  }
  function connect() {
    const url = new URL('/api/roam', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
      const current = (socket = new WebSocket(url));
      lastReply = performance.now();
      current.onclose = () => {
        if (current === socket) reconnect();
      };
      current.onmessage = ({ data }) => {
        if (socket !== current) return;
        try {
          const message = JSON.parse(data);
          if (!me) {
            if (!Number.isSafeInteger(message) || message <= 0) return reconnect();
            me = message;
          } else if (!Array.isArray(message)) {
            if (message?.slow === true) chat.receive();
            else if (Number.isSafeInteger(message?.sender) && message.sender > 0) {
              const text = chatText(message.text);
              if (text) chat.receive({ sender: message.sender, text });
            }
            return;
          } else {
            others.clear();
            for (const [id, value] of message) {
              if (id === me) continue;
              const p = readPose(value);
              if (p && Number.isSafeInteger(id) && id > 0) others.set(id, p);
            }
            chat.roster(others);
          }
          lastReply = performance.now();
          delay = 1000;
          status(enabled, me, others);
        } catch {
          reconnect();
        }
      };
    } catch {
      reconnect();
    }
  }
  const timer = window.setInterval(() => {
    if (!enabled || away || !pose) return;
    const now = performance.now();
    if (!socket) {
      if (now >= retryAt) connect();
      return;
    }
    if (now - lastReply > staleAfter) return reconnect();
    if (!socket.bufferedAmount) sendPose(now);
  }, poseInterval);
  function sendPose(now: number) {
    if (!me || socket?.readyState !== WebSocket.OPEN) return;
    const position = readPose(pose);
    if (!position) return;
    const packet = JSON.stringify({ ...position, chat: chat.subscribed() });
    if (packet && (packet !== previous || now - sent >= keepAlive)) {
      socket.send(JSON.stringify({ ...position, chat: chat.subscribed(), tick: Math.round(elapsed) }));
      previous = packet;
      sent = now;
    }
  }
  function hide() {
    away = true;
    reset();
  }
  function show() {
    away = false;
    retryAt = 0;
  }
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  status(enabled, me, others);
  return {
    others,
    get id() {
      return me;
    },
    say(text: string) {
      if (!me || !chat.subscribed() || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 8192)
        return false;
      // Register first, including if chat was just turned back on between pose updates.
      sendPose(performance.now());
      if (!previous) return false;
      socket.send(JSON.stringify({ say: text }));
      return true;
    },
    publish(next: Pose, dt: number) {
      elapsed += dt * 1000;
      pose = next;
    },
    toggle(value: boolean) {
      enabled = value;
      try {
        localStorage.setItem(setting, value ? 'on' : 'off');
      } catch {
        /* Session only. */
      }
      reset();
      delay = 1000;
      retryAt = 0;
    },
    dispose() {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      reset();
    },
  };
}

export function playerColor(id: number) {
  return ['#7addff', '#ff96c9', '#b6f593', '#d2aeff', '#ffac87'][id % 5];
}
