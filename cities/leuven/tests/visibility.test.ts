import { expect, it } from 'vitest';
import { setHidden } from '../../../web/src/game/visibility.ts';

it('writes only visibility transitions and respects changes by another control', () => {
  let hidden = false;
  const writes: boolean[] = [];
  const button = {
    get hidden() {
      return hidden;
    },
    set hidden(value: boolean) {
      writes.push(value);
      hidden = value;
    },
  } as HTMLElement;
  setHidden(button, false);
  setHidden(button, true);
  setHidden(button, true);
  hidden = false;
  setHidden(button, true);
  setHidden(button, false);
  expect(writes).toEqual([true, true, false]);
});
