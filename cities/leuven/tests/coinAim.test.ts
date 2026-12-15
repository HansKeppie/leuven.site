import { expect, it } from 'vitest';
import { audience, besideGuitar } from '../../../shared/groteMarkt.ts';
import { coinAim } from '../../../web/src/game/coinAim.ts';
import { layoutLabels } from '../../../web/src/game/keyboardLayout.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';

const target = besideGuitar(-0.28, 0.96);
it('offers a visible throw from both the desktop and portrait Explore arrivals', () => {
  for (const aspect of [0.35, 390 / 844, 1, 1.6, 2.4]) {
    const p = audience(aspect);
    const aim = coinAim(p, target)!;
    expect(aim.pitch).toBeLessThan(0);
    const dx = p.x - target.x, dz = p.z - target.z;
    expect(dx * Math.cos(aim.yaw) - dz * Math.sin(aim.yaw)).toBeCloseTo(0);
    expect(Math.abs(Math.atan2(1.62, Math.hypot(dx, dz)) + aim.pitch)).toBeLessThan(0.59);
  }
});

it('leaves other interactions available behind the stool, away from the case and when looking away', () => {
  const p = audience(1);
  expect(coinAim({ ...besideGuitar(-0.39, 1.36), pitch: -1 }, target)).toBeDefined();
  expect(coinAim({ ...p, yaw: p.yaw + Math.PI }, target)).toBeUndefined();
  expect(coinAim({ ...p, pitch: 1.2 }, target)).toBeUndefined();
  for (const [u, d] of [[-0.28, 0.96], [0, -0.5], [2, -1], [0, 5]]) {
    const pt = besideGuitar(u, d);
    const yaw = Math.atan2(pt.x - target.x, pt.z - target.z);
    expect(coinAim({ ...pt, yaw, pitch: -0.5 }, target)).toBeUndefined();
  }
  const keys = layoutLabels(true, { E: 'J' });
  expect(keys.prompt(dutchNavigation('Toss a coin (E)'))).toBe('Gooi een muntje (J)');
});
