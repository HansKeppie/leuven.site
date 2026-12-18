import { afterEach, expect, it, vi } from 'vitest';
import { GameAudio } from '../../../web/src/game/audio.ts';
import { prepareOutput } from '../../../web/src/game/audioOutput.ts';

afterEach(() => vi.unstubAllGlobals());

function output() {
  let finish!: () => void;
  let reject!: () => void;
  const device = new Promise<void>((ok, fail) => {
    finish = ok;
    reject = fail;
  });
  const calls = vi.fn();
  const close = vi.fn(async () => {});
  const connect = vi.fn(() => device);
  class Context {
    constructor(options: unknown) {
      calls(options);
    }
    get sinkId() {
      return '';
    }
    setSinkId(id: string) {
      expect(id).toBe('');
      return connect();
    }
    close = close;
  }
  vi.stubGlobal('AudioContext', Context);
  return { calls, close, connect, finish, reject };
}

it('opens only the default device on navigation and keeps its context for playback', async () => {
  const mock = output();
  const request = prepareOutput()!;
  expect(mock.calls).toHaveBeenCalledWith({ sampleRate: 48000, sinkId: { type: 'none' } });
  expect(mock.connect).toHaveBeenCalledOnce();
  mock.finish();
  expect(await request.ready).toBeInstanceOf(AudioContext);
  expect(mock.close).not.toHaveBeenCalled();
});
it('leaves the ordinary constructor path available if routing is absent or unsupported', () => {
  vi.stubGlobal('AudioContext', class {});
  expect(prepareOutput()).toBeUndefined();
  vi.stubGlobal(
    'AudioContext',
    class {
      get sinkId() {
        return '';
      }
      setSinkId() {}
      constructor() {
        throw new Error('Unsupported option');
      }
    },
  );
  expect(prepareOutput()).toBeUndefined();
});
it('closes a rejected connection exactly once before the ordinary constructor is used', async () => {
  const mock = output();
  const request = prepareOutput()!;
  mock.reject();
  expect(await request.ready).toBeUndefined();
  request.cancel();
  expect(mock.close).toHaveBeenCalledOnce();
});
it('shares an in-flight connection and never starts sound after the map opens', async () => {
  const mock = output();
  const audio = new GameAudio();
  const starts = [audio.unlock(true), audio.unlock(true), audio.unlock()];
  expect(mock.calls).toHaveBeenCalledOnce();
  audio.dispose();
  mock.finish();
  await Promise.all(starts);
  expect(mock.close).toHaveBeenCalledOnce();
  expect(mock.calls).toHaveBeenCalledOnce();
  expect(audio.audible).toBe(false);
});
it('respects mute before startup and while the device is opening', async () => {
  const mock = output();
  const audio = new GameAudio();
  audio.setMuted(true);
  await audio.unlock(true);
  await audio.unlock();
  expect(mock.calls).not.toHaveBeenCalled();
  audio.setMuted(false);
  const started = audio.unlock(true);
  audio.setMuted(true);
  mock.finish();
  await started;
  expect(mock.close).toHaveBeenCalledOnce();
  expect(audio.audible).toBe(false);
  audio.dispose();
});
