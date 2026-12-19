import { expect, it, vi } from 'vitest';
import { driveBrake } from '../../../web/src/game/driveBrake.ts';
function controls() {
  const raw = Object.assign(new EventTarget(), {
    classList: { add: vi.fn(), remove: vi.fn() },
    setPointerCapture: vi.fn(),
  });
  const button = raw as unknown as HTMLButtonElement;
  const tap = vi.fn(),
    cancel = vi.fn(),
    click = vi.fn();
  const pedal = driveBrake(button, () => true, tap, cancel);
  button.addEventListener('click', click);
  const point = (id: number, timeStamp: number) =>
    ({
      pointerId: id,
      button: 0,
      pointerType: 'touch',
      timeStamp,
      preventDefault: vi.fn(),
    }) as unknown as PointerEvent;
  return { button, pedal, tap, cancel, point, click };
}
it('brakes on the second finger and does not apply the pedal again on release', () => {
  const { button, pedal, tap, point, click } = controls();
  button.onpointerdown!(point(7, 10));
  expect(button.setPointerCapture).toHaveBeenCalledWith(7);
  button.onpointerup!(point(3, 55));
  expect(pedal.held).toBe(true);
  button.onpointerup!(point(7, 900));
  expect(pedal.held).toBe(false);
  expect(tap).not.toHaveBeenCalled();
  button.dispatchEvent(Object.assign(new Event('click'), { pointerType: 'touch', detail: 1 }));
  expect(click).not.toHaveBeenCalled();
  button.dispatchEvent(Object.assign(new Event('click'), { pointerType: 'mouse', detail: 1 }));
  button.dispatchEvent(Object.assign(new Event('click'), { detail: 0 }));
  expect(click).toHaveBeenCalledTimes(2);
});
it('keeps tap to stop and drops the throttle on cancellation or lost capture', () => {
  const { button, pedal, tap, point, cancel } = controls();
  button.onpointerdown!(point(6, 0));
  button.onpointerup!(point(6, 43));
  expect(tap).toHaveBeenCalledTimes(1);
  button.onlostpointercapture!(point(6, 45));
  expect(cancel).not.toHaveBeenCalled();
  for (const type of ['onpointercancel', 'onlostpointercapture'] as const) {
    button.onpointerdown!(point(6, 500));
    button[type]!(point(6, 515));
    expect(pedal.held).toBe(false);
  }
  expect(cancel).toHaveBeenCalledTimes(2);
  expect(tap).toHaveBeenCalledTimes(1);
  button.onpointerdown!(point(6, 900));
  pedal.reset();
  button.onpointerup!(point(6, 920));
  expect(tap).toHaveBeenCalledTimes(1);
});
