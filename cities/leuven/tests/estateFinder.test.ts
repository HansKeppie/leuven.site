import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { estate } from '../../../web/src/game/estate.ts';
import { estateFinder } from '../../../web/src/game/estateFinder.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';
import { campusPoint, clinicRoof } from '../../../shared/gasthuisberg.ts';

it('keeps the active marker and pulse with the green estate across a change of vehicle', () => {
  const original = estate(() => 0),
    borrowed = estate(() => 0, 2);
  const finder = estateFinder(original.body, original.slot);
  const lamp = original.body.getObjectByName('Estate indicators') as T.InstancedMesh<
    T.BoxGeometry,
    T.MeshBasicMaterial
  >;
  const release = vi.fn();
  lamp.geometry.addEventListener('dispose', release);
  try {
    expect(finder.ready).toBe(false);
    const park = campusPoint(clinicRoof, -2, 7);
    original.update(park.x, park.z, 0, { yaw: clinicRoof.yaw, steer: 0, reverse: false });
    const p = campusPoint({ ...park, yaw: clinicRoof.yaw }, -0.54, -1.36);
    finder.remember(p);
    borrowed.update(300, 120, 0, { yaw: 1, steer: 0, reverse: false });
    p.x = 300;
    expect(finder.marker.x).toBeLessThan(-1690);
    expect(borrowed.root.getObjectByName('Estate indicators')).toBeUndefined();
    expect(lamp.getWorldPosition(new T.Vector3()).x).toBeCloseTo(park.x, 0);
    let peaks = 0,
      above = false;
    for (let i = 0; i < 180; i++) {
      const now = (i * 1000) / 60;
      finder.locate(false, undefined, now);
      finder.update(false, now);
      const bright = lamp.visible && lamp.material.opacity > 0.8;
      if (bright && !above) peaks++;
      above = bright;
    }
    expect(peaks).toBe(1);
    expect(lamp.visible).toBe(false);
    finder.locate(true, undefined, 3100);
    finder.update(true, 3580);
    expect(lamp.visible).toBe(false);
    finder.locate(false, undefined, 6200);
    finder.update(false, 6670);
    expect(lamp.visible).toBe(true);
    finder.update(true, 6680);
    expect(lamp.visible).toBe(false);
    finder.collect();
    finder.locate(false, undefined, 9990);
    finder.update(false, 10450);
    expect(lamp.visible).toBe(false);
    expect(finder.ready).toBe(false);
    expect(dutchNavigation('Find my car · 15 m')).toBe('Vind mijn auto · 15 m');
    expect(dutchNavigation('Green estate · 42 m on foot')).toContain('Groene stationwagen');
  } finally {
    finder.dispose();
    expect(release).toHaveBeenCalledOnce();
    original.dispose();
    borrowed.dispose();
  }
});
