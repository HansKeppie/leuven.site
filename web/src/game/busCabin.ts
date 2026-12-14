import * as T from 'three';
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
        [45, -0.973, 0.963, -2.64],
        [30, -0.95, 0.38, -0.846],
        [15, 0.973, 0.38, 1.98],
        [20, -0.973, 0.963, 3.568],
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
    const stop = bus.here ?? bus.next;
    const label = [line, destination, bus.here, stop].join('/');
    if (title === label) return;
    title = label;
    c.fillStyle = '#182328';
    c.fillRect(0, 0, 720, 230);
    c.fillStyle = '#ffd02e';
    c.fillRect(0, 0, 106, 82);
    c.fillStyle = '#151c20';
    c.font = 'bold 56px Arial';
    c.textAlign = 'center';
    c.fillText(line, 53, 62, 99);
    c.textAlign = 'left';
    c.fillStyle = '#ffffff';
    c.font = 'bold 40px Arial';
    c.fillText(destination, 130, 55, 575);
    c.fillStyle = '#f9fbfd';
    c.fillRect(0, 82, 720, 148);
    c.fillStyle = '#415462';
    c.font = 'bold 28px Arial';
    c.fillText(!bus.next ? 'EINDHALTE' : bus.here ? 'HALTE' : 'VOLGENDE HALTE', 24, 129);
    c.fillStyle = '#141d28';
    c.font = 'bold 52px Arial';
    c.fillText(stop, 24, 195, 676);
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
