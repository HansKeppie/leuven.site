import { chatLimit, chatText, type ChatLine, type Roster } from '../../../shared/presence.ts';
import { h, svg } from '../ui/dom.ts';
import { playerColor } from './roamConnection.ts';
import type { speechBubbles } from './speech.ts';
import './roamChat.css';

export function roamChat(
  send: (text: string) => boolean,
  stop: () => void,
  look: HTMLElement,
  signal: AbortSignal,
  speech: ReturnType<typeof speechBubbles>,
) {
  const preference = 'leuven.chat';
  const enabled = h('input', { type: 'checkbox' });
  try {
    enabled.checked = localStorage.getItem(preference) !== 'off';
  } catch {
    enabled.checked = true;
  }
  const setting = h(
    'label',
    { class: 'chat-setting' },
    enabled,
    h('div', {}, 'Chat', h('small', {}, 'Window and bubbles')),
  );
  const muted = new Map<number, HTMLButtonElement>();
  const unmute = h('div', { class: 'chat-muted', 'aria-label': 'Muted players' });
  const count = h('b', { hidden: true });
  const toggle = h(
    'button',
    {
      class: 'roam-chat-toggle',
      title: 'Free roam chat (Enter)',
      'aria-expanded': 'false',
      'aria-controls': 'roam-chat',
    },
    svg('M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6'),
    'Chat',
    count,
  );
  const close = h(
    'button',
    { class: 'chat-close', 'aria-label': 'Close chat', title: 'Close chat (Esc)' },
    svg('M6 6l12 12M6 18 18 6'),
  );
  const log = h('div', { class: 'chat-log', role: 'log', 'aria-label': 'Messages', 'aria-relevant': 'additions' });
  const notice = h('small', { role: 'status' });
  const input = h('input', {
    type: 'text',
    placeholder: 'Write a message…',
    'aria-label': 'Message',
    maxLength: chatLimit,
    autocomplete: 'off',
    enterKeyHint: 'send',
  });
  const submit = h(
    'button',
    { type: 'submit', 'aria-label': 'Send message', title: 'Send message' },
    svg('M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3'),
  );
  const form = h('form', {}, input, submit);
  const panel = h(
    'section',
    { id: 'roam-chat', 'aria-label': 'Free roam chat', hidden: true },
    h('header', {}, h('strong', {}, 'Free roam chat'), close),
    log,
    unmute,
    notice,
    form,
  );
  let connected: boolean | undefined;
  let me = 0,
    unread = 0;
  function mute(sender: number) {
    const button = h('button', {}, 'Unmute P' + sender);
    button.onclick = () => {
      button.remove();
      muted.delete(sender);
      input.focus({ preventScroll: true });
    };
    unmute.append(button);
    muted.set(sender, button);
    for (const row of log.querySelectorAll('[data-from="' + sender + '"]')) row.remove();
    speech.remove(sender);
    button.focus({ preventScroll: true });
  }
  function display() {
    toggle.hidden = enabled.disabled || !enabled.checked;
    if (!toggle.hidden) return;
    if (!panel.hidden) hide();
    unread = 0;
    input.value = '';
    log.replaceChildren();
    speech.clear();
    refresh();
  }
  enabled.onchange = () => {
    display();
    try {
      localStorage.setItem(preference, enabled.checked ? 'on' : 'off');
    } catch {
      /* Session only. */
    }
  };
  function refresh() {
    count.hidden = !unread;
    count.textContent = unread > 9 ? '9+' : String(unread);
    submit.disabled = !me || !chatText(input.value);
  }
  function status() {
    notice.textContent = me ? 'Everyone in free roam can read your messages.' : 'Reconnecting…';
    refresh();
  }
  function hide() {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    look.focus({ preventScroll: true });
  }
  // The keyboard may cover much of the layout viewport on mobile.
  function fit() {
    if (panel.hidden || !visualViewport) return;
    panel.style.setProperty('--room', visualViewport.height + 'px');
    panel.style.setProperty('--offset', visualViewport.offsetTop + 'px');
  }
  window.visualViewport?.addEventListener('resize', fit, { signal });
  window.visualViewport?.addEventListener('scroll', fit, { signal });
  function open() {
    if (toggle.hidden) return;
    if (document.pointerLockElement) document.exitPointerLock();
    stop();
    panel.hidden = false;
    fit();
    toggle.setAttribute('aria-expanded', 'true');
    unread = 0;
    status();
    input.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
  }
  toggle.onclick = () => (panel.hidden ? open() : hide());
  close.onclick = hide;
  input.oninput = status;
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = chatText(input.value);
    if (!text) return;
    if (send(text)) {
      input.value = '';
      status();
    } else notice.textContent = 'Message not sent. Try again when connected.';
    input.focus({ preventScroll: true });
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!panel.hidden && e.target instanceof Node && !panel.contains(e.target) && !toggle.contains(e.target)) hide();
    },
    { capture: true, signal },
  );
  return {
    toggle,
    panel,
    setting,
    subscribed: () => enabled.checked,
    roster(others: Roster) {
      for (const [sender, button] of muted)
        if (!others.has(sender)) {
          button.remove();
          muted.delete(sender);
        }
    },
    key(e: KeyboardEvent) {
      if (!panel.hidden) {
        if (e.key === 'Escape' && !e.isComposing) {
          e.preventDefault();
          hide();
        }
        return true;
      }
      if (e.key !== 'Enter' || e.repeat || toggle.hidden || e.target !== look || !look.getClientRects().length)
        return false;
      e.preventDefault();
      open();
      return true;
    },
    connection(online: boolean, id: number) {
      if (connected !== online) {
        connected = online;
        enabled.disabled = !online;
        setting.hidden = !online;
        display();
      }
      if (!online) {
        muted.clear();
        unmute.replaceChildren();
      }
      if (me !== id) {
        speech.clear();
        me = id;
        status();
      }
    },
    receive(line?: ChatLine) {
      if (toggle.hidden || (line && muted.has(line.sender))) return;
      if (!line) {
        notice.textContent = 'Sending too quickly. Wait a moment and try again.';
        return;
      }
      const own = line.sender === me;
      speech.receive(line, own);
      const label = own
        ? h('b', {}, 'You')
        : h(
            'button',
            {
              class: 'chat-mute',
              title: 'Mute P' + line.sender,
              'aria-label': 'Mute P' + line.sender,
              onclick: () => mute(line.sender),
            },
            'P' + line.sender,
            svg('M11 4 5 9H2v6h3l6 5ZM15 9l6 6M15 15l6-6', 14),
          );
      label.style.color = own ? 'var(--mint)' : playerColor(line.sender);
      const nearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
      const row = h('div', { 'data-from': String(line.sender) }, label, h('bdi', { dir: 'auto' }, line.text));
      log.append(row);
      if (log.childElementCount > 50) log.firstElementChild!.remove();
      if (nearEnd || own) log.scrollTop = log.scrollHeight;
      if (!own && panel.hidden) {
        unread++;
        refresh();
      }
    },
  };
}
