import { it, expect, vi } from 'vitest';
import { estate, trafficCabins } from '../../../web/src/game/estate.ts';

const floor = () => 29;

it('reuses the clean shell and glass after the last van leaves, with fresh moving parts', () => {
  const cabins = trafficCabins();
  const first = estate(floor, 3);
  const shell = first.body.geometry;
  const [tyre, glass, needle] = first.streetMeshes();
  const released = vi.fn(),
    indicators = vi.fn();
  shell.addEventListener('dispose', released);
  needle.geometry.addEventListener('dispose', indicators);
  cabins.keep(3);
  cabins.keep(3);
  cabins.afterRefresh();
  first.controls(0.62, 0.91);
  first.dent(2.4, 0.15, 0.65);
  expect(first.body.geometry).not.toBe(shell);
  first.dispose();
  expect(indicators).toHaveBeenCalledOnce();
  expect(released).not.toHaveBeenCalled();
  const next = estate(floor, 3);
  cabins.keep(3);
  cabins.afterRefresh();
  expect(next.body.geometry).toBe(shell);
  expect(next.door).not.toBe(first.door);
  expect(next.door.rotation.y).toBe(0);
  expect(next.streetMeshes()[0].geometry).toBe(tyre.geometry);
  expect(next.streetMeshes()[1].material).toBe(glass.material);
  expect(next.streetMeshes()[2].geometry).not.toBe(needle.geometry);
  next.dispose();
  expect(released).not.toHaveBeenCalled();
  cabins.afterRefresh();
  expect(released).toHaveBeenCalledOnce();
  cabins.dispose();
  expect(released).toHaveBeenCalledOnce();
});

it('releases the last reserved cabin on exit without invalidating a car in use', () => {
  const cabins = trafficCabins();
  const car = estate(floor, 1);
  const van = estate(floor, 3);
  const idle = vi.fn(),
    taken = vi.fn();
  car.body.geometry.addEventListener('dispose', taken);
  van.body.geometry.addEventListener('dispose', idle);
  cabins.keep(1);
  cabins.keep(3);
  van.dispose();
  cabins.dispose();
  expect(idle).toHaveBeenCalledOnce();
  expect(taken).not.toHaveBeenCalled();
  car.dispose();
  expect(taken).toHaveBeenCalledOnce();
});

it('reserves the first three road bodies before the first traveller and frees unused styles', () => {
  const cabins = trafficCabins();
  for (const slot of [0, 1, 2]) cabins.keep(slot);
  const old = estate(floor, 1);
  const next = estate(floor, 0);
  const unused = vi.fn(), retained = vi.fn();
  old.body.geometry.addEventListener('dispose', unused);
  next.body.geometry.addEventListener('dispose', retained);
  old.dispose();
  expect(unused).not.toHaveBeenCalled();
  cabins.afterRefresh();
  expect(unused).toHaveBeenCalledOnce();
  next.dispose();
  expect(retained).not.toHaveBeenCalled();
  cabins.dispose();
  expect(retained).toHaveBeenCalledOnce();
});
