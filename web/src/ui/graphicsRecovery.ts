import type { Engine } from '../engine/engine.ts';
import { h } from './dom.ts';

export function graphicsRecovery(engine: Engine, losses: number) {
  engine.canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    engine.manual = true;
    if (document.pointerLockElement) document.exitPointerLock();
    const restart = () => location.reload();
    let message = 'Restart the city to continue.';
    let action = 'Restart city';
    try {
      // Rebuild all GPU resources from scratch. Only retry automatically
      // when the next load can detect a second loss and break the loop.
      const count = String(losses + 1);
      sessionStorage.setItem('lb.lost', count);
      if (sessionStorage.getItem('lb.lost') === count) {
        message = losses ? 'Opening the city preview…' : 'Restarting at the lowest resolution…';
        if (losses) action = 'Open preview';
        setTimeout(restart, 1200);
      }
    } catch { /* Private browsing may block storage. Keep the manual restart. */ }
    const prompt = h(
      'dialog',
      {
        class: 'graphics-restart',
        'aria-labelledby': 'graphics-title',
        oncancel: (e: Event) => e.preventDefault(),
      },
      h('h2', { id: 'graphics-title' }, 'Graphics interrupted'),
      h('p', { role: 'status' }, message),
      h('button', { onclick: restart }, action),
    );
    document.body.append(prompt);
    prompt.showModal();
  }, { once: true });
}
