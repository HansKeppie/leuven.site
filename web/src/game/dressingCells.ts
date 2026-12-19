import type { Detail } from '../../../shared/livingCity.ts';

// Each block contains four complete 32 m Neighbourhood tiles. Preserve
// the source order inside every tile, including ties between sounds.
export function dressingCells(items: Detail[], prepare: (items: Detail[]) => void, signal: AbortSignal) {
  const blocks = new Map<number, Detail[]>();
  for (const item of items) {
    const id = Math.floor(item[1] / 64) * 65536 + Math.floor(item[2] / 64);
    const block = blocks.get(id);
    if (block) block.push(item);
    else blocks.set(id, [item]);
  }
  let lastX = Infinity,
    lastZ = Infinity,
    ticket: number | undefined;
  const ahead: number[] = [];
  function take(id: number) {
    const block = blocks.get(id);
    if (!block) return;
    blocks.delete(id);
    prepare(block);
  }
  function idle(deadline: IdleDeadline) {
    ticket = undefined;
    if (signal.aborted) return;
    if (deadline.timeRemaining() >= 3) take(ahead.pop()!);
    if (ahead.length) ticket = requestIdleCallback(idle);
  }
  function stop() {
    if (ticket !== undefined) cancelIdleCallback(ticket);
    ticket = undefined;
    ahead.length = 0;
  }
  signal.addEventListener('abort', stop, { once: true });
  return function visit(x: number, z: number) {
    if (!blocks.size || signal.aborted || (x - lastX) ** 2 + (z - lastZ) ** 2 < 64) return;
    lastX = x;
    lastZ = z;
    stop();
    // Furniture reaches 78 m, activities 68 m and sounds 38 m. Allow
    // 8 m of travel and room for offsets like the dock chains.
    const left = Math.floor((x - 88) / 64),
      right = Math.floor((x + 88) / 64);
    const top = Math.floor((z - 88) / 64),
      bottom = Math.floor((z + 88) / 64);
    for (let i = left - 1; i <= right + 1; i++)
      for (let j = top - 1; j <= bottom + 1; j++) {
        const id = i * 65536 + j;
        if (i >= left && i <= right && j >= top && j <= bottom) take(id);
        else if (blocks.has(id)) ahead.push(id);
      }
    // Prefetch one ring only. On browsers without idle callbacks the
    // synchronous margin above still covers the first frame after a jump.
    if (ahead.length && typeof requestIdleCallback === 'function') ticket = requestIdleCallback(idle);
  };
}
