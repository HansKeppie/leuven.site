// Some touch browsers emit compatibility clicks, others omit the double-click.
// Resolve touch taps before selecting a feature, since selection can move the camera.
export function bindMapGestures(
  canvas: HTMLCanvasElement,
  wasDrag: () => boolean,
  select: (event: MouseEvent) => void,
  activate: (event: MouseEvent) => void,
) {
  const tapSlop = 12, pairSlop = 30, tapDuration = 350, pairInterval = 350;
  let down: PointerEvent | undefined, previous: PointerEvent | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let touch = false;
  const distance = (a: PointerEvent, b: PointerEvent) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  function clear() {
    clearTimeout(timer);
    previous = down = undefined;
  }

  window.addEventListener('pointerdown', e => {
    if (e.target !== canvas || e.pointerType !== 'touch' || !e.isPrimary) {
      clear();
      if (e.target === canvas) touch = e.pointerType === 'touch';
      return;
    }
    touch = true;
    clearTimeout(timer);
    if (previous && (e.timeStamp - previous.timeStamp > pairInterval || distance(e, previous) > pairSlop)) previous = undefined;
    down = e;
  }, true);
  canvas.addEventListener('pointermove', e => {
    if (down?.pointerId === e.pointerId && distance(e, down) > tapSlop) clear();
  });
  canvas.addEventListener('pointerup', e => {
    if (down?.pointerId !== e.pointerId) return;
    const valid = e.timeStamp - down.timeStamp <= tapDuration && distance(e, down) <= tapSlop;
    down = undefined;
    if (!valid) { clear(); return; }
    if (previous && distance(e, previous) <= pairSlop) {
      clear();
      activate(e);
      return;
    }
    previous = e;
    timer = setTimeout(() => { clear(); select(e); }, pairInterval);
  });
  canvas.addEventListener('pointercancel', clear);
  canvas.addEventListener('lostpointercapture', e => { if (down?.pointerId === e.pointerId) clear(); });
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  canvas.addEventListener('click', e => { if ((!touch || e.detail === 0) && !wasDrag()) select(e); });
  canvas.addEventListener('dblclick', e => { if (!touch && e.button === 0 && !wasDrag()) activate(e); });
}
