import { expect, it, vi } from 'vitest';
import { PageSound, paperBuffer, paperMotion } from '../../../web/src/game/pageSound.ts';

function mockAudio() {
  const nodes: any[] = [];
  const param = () => ({ value: 0, setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const ctx = {
    currentTime: 0,
    createBuffer(_channels: number, n: number, hz: number) {
      const samples = new Float32Array(n);
      return { duration: n / hz, getChannelData: () => samples };
    },
    createBufferSource() {
      const node = {
        start: vi.fn(),
        stop: vi.fn(),
        playbackRate: param(),
        connect: (n: unknown) => n,
        disconnect: vi.fn(),
      };
      nodes.push(node);
      return node;
    },
    createGain: () => ({ gain: param(), connect: (n: unknown) => n, disconnect: vi.fn() }),
    createStereoPanner: () => ({ pan: param(), connect: (n: unknown) => n, disconnect: vi.fn() }),
  };
  return { nodes, ctx, output: { context: ctx } as unknown as GainNode };
}
it('whispers faster as the leaf moves and mirrors the pan at any refresh rate', () => {
  const slow = paperMotion(0.013, 1 / 30);
  for (const fps of [30, 60, 120]) {
    const a = paperMotion(4 / fps, 1 / fps),
      b = paperMotion(-4 / fps, 1 / fps);
    expect(a.pan).toBeLessThan(0);
    expect(a.pan).toBe(-b.pan);
    expect(a.rate).toBeCloseTo(1.09);
    expect(a.rate).toBeGreaterThan(slow.rate);
    expect(a.gain).toBeGreaterThan(slow.gain);
    expect(b.gain).toBeCloseTo(a.gain);
  }
  expect(paperMotion(0, 0).gain).toBe(0);
  expect(paperMotion(1, 0).gain).toBeLessThan(0.25);
});
it('generates two short mono buffers with silent endpoints and a softer landing', () => {
  const { output } = mockAudio();
  const level = (impact: boolean) => {
    const data = paperBuffer(output.context, impact).getChannelData(0);
    expect(Math.abs(data[0]) + Math.abs(data[data.length - 1])).toBe(0);
    expect(Math.max(...data.map(Math.abs))).toBeLessThan(1);
    return Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
  };
  const landing = level(true);
  expect(landing).toBeGreaterThan(0.014);
  expect(landing).toBeLessThan(level(false) * 0.55);
});
it('reverses a single sheet, fades on hold, taps once, and stops even during a fold', () => {
  const sound = new PageSound(),
    { nodes, ctx, output } = mockAudio();
  sound.update(output, 0, 0.01, true);
  expect(nodes.length).toBe(0);
  sound.update(output, 0.12, 0.02, false);
  ctx.currentTime = 0.02;
  sound.update(output, -0.03, 0.02, false);
  expect(nodes.length).toBe(1);
  expect(nodes[0].stop.mock.calls.at(-1)[0]).toBeCloseTo(0.19);
  ctx.currentTime = 0.43;
  sound.update(output, 0, 0.016, false);
  expect(nodes.length).toBe(1);
  sound.update(output, -0.03, 0.02, false);
  expect(nodes[1].buffer).toBe(nodes[0].buffer);
  sound.update(output, 0, 0.02, true);
  sound.update(output, 0, 0.02, true);
  expect(nodes.length).toBe(3);
  expect(nodes[2].loop).toBe(false);
  sound.stop();
  expect(nodes[2].stop).toHaveBeenCalledWith();
  expect(nodes[1].stop).toHaveBeenCalledWith();
  sound.update(output, -1, 0, true);
  expect(nodes.length).toBe(4);
  expect(nodes[3].loop).toBe(false);
  sound.update(undefined, 0.4, 0.016, false);
  expect(nodes[3].stop).toHaveBeenCalledWith();
});
