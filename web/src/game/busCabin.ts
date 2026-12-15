import * as T from 'three';
import { callText, stopRows } from './busAnnouncement.ts';
import { pedestrian } from './pedestrian.ts';
import type { BusTrip } from './busTrip.ts';

// One party of riders travels with the player. Keep their animated rigs out of
// the pool of street pedestrians and off buses that are only passing by.
export function busCabin() {
  const cabin = new T.Group();
  cabin.name = 'Passengers';
  const display = document.createElement('canvas');
  display.width = 720;
  display.height = 230;
  const c = display.getContext('2d')!;
  const map = new T.CanvasTexture(display);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const screen = new T.Mesh(new T.PlaneGeometry(1.055, 0.34), new T.MeshBasicMaterial({ map, toneMapped: false }));
  screen.name = 'Volgende halte';
  screen.position.set(0, 2.347, -4.027);
  cabin.add(screen);
  let title = '';
  const riders: ReturnType<typeof pedestrian>[] = [];
  function update(bus: BusTrip, model: T.Group, dt: number, lean: number) {
    if (cabin.parent !== model) model.add(cabin);
    if (!riders.length) {
      for (const [seed, x, y, z] of [
        [45, -0.973, 1.06, -2.64],
        [30, -0.95, 0.38, -0.846],
        [15, 0.973, 0.38, 1.98],
        [20, -0.973, 1.06, 3.568],
        [29, 0.518, 0.38, 5.494],
      ]) {
        const rider = pedestrian(seed, 'passenger');
        rider.root.name = 'Reiziger';
        rider.root.rotation.y = Math.PI;
        rider.root.position.set(x, y, z);
        cabin.add(rider.root);
        riders.push(rider);
      }
    }
    for (const rider of riders)
      rider.update(dt, 0, false, {
        kind: 'passenger',
        seat: 'bus',
        size: rider.size,
        lean: lean * (0.75 + 0.04 * (rider.jacket % 7)),
      });
    const { line, destination } = bus.route;
    const stop = callText(bus);
    const label = [line, destination, stop.spoken].join('/');
    if (title === label) return;
    title = label;
    c.fillStyle = '#0a151d';
    c.fillRect(0, 0, 720, 230);
    c.fillStyle = '#ffd02e';
    c.fillRect(0, 0, 94, 60);
    c.fillStyle = '#0a151d';
    c.font = 'bold 46px Arial';
    c.textAlign = 'center';
    c.fillText(line, 47, 47, 88);
    c.textAlign = 'left';
    c.fillStyle = '#ffffff';
    c.font = 'bold 36px Arial';
    c.fillText(destination, 114, 44, 584);
    c.fillStyle = '#ffd02e';
    c.font = 'bold 32px Arial';
    c.fillText(stop.label, 22, 99);
    c.fillStyle = '#ffffff';
    c.font = 'bold 64px Arial';
    const { rows, size } = stopRows(stop.name, (s) => c.measureText(s).width);
    c.font = 'bold ' + size + 'px Arial';
    rows.forEach((text, i) => c.fillText(text, 22, rows.length === 1 ? 185 : 154 + i * 57));
    map.needsUpdate = true;
  }
  function clear() {
    cabin.removeFromParent();
    for (const rider of riders) rider.dispose();
    riders.length = 0;
  }
  return {
    update,
    clear,
    dispose() {
      clear();
      map.dispose();
      screen.geometry.dispose();
      screen.material.dispose();
    },
  };
}
