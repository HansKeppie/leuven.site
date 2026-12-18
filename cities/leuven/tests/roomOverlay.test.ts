import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { entranceHall } from '../../../shared/groteMarkt.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { glassRoom } from '../../../shared/zarza.ts';
import { peacockRoom } from '../../../shared/raffat.ts';
import { chipShop } from '../../../shared/pepas.ts';
import { pavingDoor } from '../../../web/src/game/roomOverlay.ts';

it('clips uphill markings behind closed walls and keeps the view through the door', () => {
  const cut = new Vector3();
  for (const room of [emergencyRoom, entranceHall, glassRoom, peacockRoom]) {
    const inside = { room, height: 55 };
    const eye = { ...room.entry, y: 56.6 };
    pavingDoor(cut, eye, inside);
    for (const u of [-12, 0, 12]) {
      for (const d of [-33, -1, 0.19, 21]) {
        const p = room.point(u, d);
        expect(p.x * cut.x + p.z * cut.y < cut.z).toBe(d < 0);
      }
    }
    pavingDoor(cut, { ...eye, y: 64 }, inside);
    expect(cut.lengthSq()).toBe(0);
    pavingDoor(cut, { ...room.approach, y: 56.6 }, inside);
    expect(cut.lengthSq()).toBe(0);
    pavingDoor(cut, eye, inside);
    pavingDoor(cut, eye);
    expect(cut.lengthSq()).toBe(0);
  }
  pavingDoor(cut, { ...chipShop.entry, y: 34 }, { room: chipShop, height: 33 });
  expect(cut.lengthSq()).toBe(0);
});
