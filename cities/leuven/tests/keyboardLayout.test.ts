import { expect, it } from 'vitest';
import { layoutLabels } from '../../../web/src/game/keyboardLayout.ts';

it('keeps the physical playing row and movement cluster in the same position', () => {
  const standard = layoutLabels(false),
    belgian = layoutLabels(true);
  expect(standard.instrument).toBe('awsedftgyhujk');
  expect(belgian.instrument).toBe('qzsedftgyhujk');
  const help = 'WASD walk   ·   A / D steer   ·   W pedal   ·   Z leave';
  expect(standard.help(help)).toBe(help);
  expect(belgian.help(help)).toBe('ZQSD walk   ·   Q / D steer   ·   Z pedal   ·   W leave');
  expect(belgian.prompt('ZOUT Bakery (Z)')).toBe('ZOUT Bakery (W)');
  expect(belgian.prompt('Enter A (E)')).toBe('Enter A (E)');
});
