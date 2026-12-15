import { expect, it } from 'vitest';
import { readBindings, codeLabel } from '../../../web/src/game/actionKeys.ts';

it('accepts a complete distinct layout and ignores conflicting or untrusted saved actions', () => {
  const defaults = { interact: 'KeyE', secondary: 'KeyZ', jump: 'Space', camera: 'KeyV' };
  const custom = { interact: 'KeyG', secondary: 'KeyJ', jump: 'KeyK', camera: 'KeyO' };
  expect(readBindings({ ...custom, other: 'Escape' })).toEqual(custom);
  for (const entry of [
    false,
    null,
    {},
    'bad',
    { jump: 'KeyK' },
    ...['KeyG', 'KeyM', 'KeyW', 'KeyS', 'KeyF', 'ArrowUp', 'KeyB', 'Escape', '0'].map((jump) => ({ ...custom, jump })),
  ])
    expect(readBindings(entry)).toEqual(defaults);
});
it('labels new controls by their keycap on each layout', () => {
  expect(codeLabel('KeyZ', true)).toBe('W');
  expect(codeLabel('KeyZ', false)).toBe('Z');
  expect(codeLabel('KeyQ', true)).toBe('A');
  expect(codeLabel('Space', true)).toBe('Space');
});
