// The street reuses a button for many actions. Even an unchanged label
// can refer to a different bus, vehicle, door or seat by the next frame.
export function actionPress(button: HTMLButtonElement) {
  let subject: unknown;
  let stop: string | undefined;
  let held: { id: number; subject: unknown; stop?: string; label: string | null } | undefined;
  function matches() {
    return (
      !!held &&
      !button.hidden &&
      !button.disabled &&
      button.textContent === held.label &&
      subject === held.subject &&
      stop === held.stop
    );
  }
  button.addEventListener('pointerdown', (event) => {
    held = { id: event.pointerId, subject, stop, label: button.textContent };
  });
  button.addEventListener('pointercancel', (event) => {
    if (held?.id === event.pointerId) held = undefined;
  });
  button.addEventListener(
    'click',
    (event) => {
      // Keyboard, assistive technology and the game shortcuts activate
      // the current action directly, without a preceding pointer press.
      if (!event.detail && !event.pointerType) return;
      if (!matches() || (event.pointerId > 0 && event.pointerId !== held?.id)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      held = undefined;
    },
    true,
  );
  return (next: unknown, call?: string) => {
    subject = next;
    stop = call;
    // Invalidate immediately even if the old prompt reappears before release.
    if (held && !matches()) held = undefined;
  };
}
