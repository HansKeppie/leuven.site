import { expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { closeUpCamera, type CloseUp } from '../../../web/src/engine/closeUp.ts';
import { U } from '../../../web/src/engine/env.ts';

const sample = (camera: PerspectiveCamera) => [
  camera.fov,
  camera.aspect,
  camera.zoom,
  ...camera.position.toArray(),
  ...camera.getWorldDirection(new Vector3()).toArray(),
  ...camera.projectionMatrix.elements,
];

function setup(width = 375, height = 760) {
  const street = new PerspectiveCamera(72, width / height, 0.06, 2300);
  street.position.set(1, 2, 3);
  street.rotation.set(0.19, 1.31, 0, 'YXZ');
  street.updateMatrixWorld(true);
  const source = { width, height } as HTMLCanvasElement;
  const drawImage = vi.fn();
  const target = { width: 900, height: 450, getContext: () => ({ drawImage }) } as unknown as HTMLCanvasElement;
  const uniform = { value: 3 };
  const complete = vi.fn();
  const shot: CloseUp = {
    x: 4,
    y: 5,
    z: 6,
    yaw: 1.55,
    pitch: -0.42,
    halfHeight: 0.22,
    variant: { uniform, value: -1 },
    target,
    complete,
  };
  return { street, source, drawImage, uniform, complete, shot };
}

it.each([
  [375, 760],
  [1440, 900],
  [1920, 720],
])('holds the same crop in %i by %i and leaves the street view untouched', (w, h) => {
  const { street, source, drawImage, shot, uniform, complete } = setup(w, h);
  const before = sample(street);
  const render = closeUpCamera();
  render(street, source, shot, (camera) => {
    expect(camera).not.toBe(street);
    expect(camera.position.toArray()).toEqual([4, 5, 6]);
    expect(camera.aspect).toBe(street.aspect);
    expect(Math.tan((camera.fov * Math.PI) / 360)).toBeCloseTo(0.22 * Math.max(1, 2 / street.aspect));
    expect(uniform.value).toBe(-1);
    expect(sample(street)).toEqual(before);
  });
  const a = Math.min(w, 2 * h);
  expect(drawImage).toHaveBeenCalledWith(source, expect.closeTo((w - a) / 2), expect.closeTo((h - a / 2) / 2),
      expect.closeTo(a), expect.closeTo(a / 2), 0, 0, 900, 450);
  expect(uniform.value).toBe(3);
  expect(complete).toHaveBeenCalledWith(true);
  expect(sample(street)).toEqual(before);
});

it('restores the shader and pixel size on render failure and permits a retry after a lost canvas', () => {
  const { street, source, drawImage, shot, uniform, complete } = setup();
  const before = sample(street);
  const px = U.uPx.value;
  const capture = closeUpCamera();
  expect(() =>
    capture(street, source, shot, () => {
      throw Error('interrupted');
    }),
  ).toThrow('interrupted');
  expect(uniform.value).toBe(3);
  expect(U.uPx.value).toBe(px);
  expect(complete).not.toHaveBeenCalled();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    drawImage.mockImplementationOnce(() => {
      throw Error('lost context');
    });
    capture(street, source, shot, () => {});
    expect(complete).toHaveBeenLastCalledWith(false);
    expect(uniform.value).toBe(3);
    capture(street, source, shot, () => {});
    expect(complete).toHaveBeenLastCalledWith(true);
    expect(sample(street)).toEqual(before);
  } finally {
    warn.mockRestore();
  }
});

it('keeps an indoor layer local to one photograph even if drawing it fails', () => {
  const { street, source, shot } = setup();
  const render = closeUpCamera();
  street.layers.enable(2);
  for (const layer of [7, 0]) {
    expect(() =>
      render(street, source, { ...shot, layer }, (camera) => {
        expect(camera.layers.mask).toBe(1 << layer);
        expect(street.layers.mask).toBe(5);
        throw Error('interrupted');
      }),
    ).toThrow('interrupted');
    render(street, source, shot, (camera) => expect(camera.layers.mask).toBe(5));
  }
});

it('bounds indoor clues without shortening the player view or the next outdoor photograph', () => {
  const { street, source, shot } = setup();
  const render = closeUpCamera();
  const original = street.projectionMatrix.clone();
  for (const far of [3, 20, undefined, 3100]) {
    render(street, source, { ...shot, far }, (camera) => {
      const expected = Math.min(far ?? street.far, street.far);
      expect(camera.far).toBe(expected);
      expect(new Vector3(0, 0, -expected).applyMatrix4(camera.projectionMatrix).z).toBeCloseTo(1, 6);
      expect(street.projectionMatrix).toEqual(original);
      expect(street.far).toBe(2300);
    });
  }
});
