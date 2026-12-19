// A second touch on a button is not a primary pointer. Browsers can
// omit its click entirely. Own that contact until it lifts or cancels,
// without borrowing or replacing the movement stick's pointer.
export function driveBrake(
  button: HTMLButtonElement,
  driving: () => boolean,
  stop: () => void,
  cancelStick: () => void,
) {
  let pointer: number | undefined,
    downAt = 0;
  function reset() {
    pointer = undefined;
    button.classList.remove('braking');
  }
  button.onpointerdown = (event) => {
    if (!driving() || pointer !== undefined || event.button !== 0 || event.pointerType === 'mouse') return;
    event.preventDefault();
    pointer = event.pointerId;
    downAt = event.timeStamp;
    button.setPointerCapture(pointer);
    button.classList.add('braking');
  };
  button.onpointerup = (event) => {
    if (event.pointerId !== pointer) return;
    reset();
    // A quick tap keeps the familiar stop-to-park action. A held
    // pedal releases immediately so a held steering input resumes.
    if (driving() && event.timeStamp - downAt < 170) stop();
  };
  button.onpointercancel = button.onlostpointercapture = (event) => {
    if (event.pointerId !== pointer) return;
    reset();
    cancelStick();
  };
  // Keep mouse, keyboard and assistive activation of the shared button.
  button.addEventListener(
    'click',
    (event) => {
      if (driving() && event.detail && (event.pointerType === 'touch' || event.pointerType === 'pen'))
        event.stopImmediatePropagation();
    },
    true,
  );
  return {
    reset,
    get held() {
      return pointer !== undefined;
    },
  };
}
