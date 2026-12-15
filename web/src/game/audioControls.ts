import { h } from '../ui/dom.ts';
import type { GameAudio } from './audio.ts';

export function audioControls(audio: GameAudio) {
  const panel = h('div', { class: 'street-audio-panel' });
  for (const [channel, label] of [
    ['effects', 'Effects'],
    ['ambience', 'Ambience'],
  ] as const) {
    const value = Math.round(audio.levels[channel] * 100);
    const slider = h('input', {
      type: 'range',
      min: 0,
      max: 100,
      step: 1,
      value,
      'aria-label': label + ' volume',
    });
    const output = h('output', {}, value + '%');
    slider.oninput = () => {
      const percent = slider.valueAsNumber;
      output.value = percent + '%';
      slider.setAttribute('aria-valuetext', output.value);
      audio.setLevel(channel, percent / 100);
    };
    slider.onchange = () => {
      void audio
        .unlock()
        .then(() => {
          if (channel === 'effects') audio.footstep('left', 2, 'street');
        })
        .catch(() => {});
    };
    panel.append(h('label', {}, h('span', {}, label), output, slider));
  }
  const bus = h('input', { type: 'checkbox', checked: audio.busChimes });
  bus.onchange = () => {
    audio.setBusChimes(bus.checked);
    if (bus.checked) void audio.unlock().catch(() => {});
  };
  panel.append(h('label', { class: 'street-audio-mute' }, bus, 'Bus stop chime'));
  const muted = h('input', { type: 'checkbox', checked: audio.muted });
  muted.onchange = () => {
    audio.setMuted(muted.checked);
    if (!muted.checked) void audio.unlock().catch(() => {});
  };
  panel.append(h('label', { class: 'street-audio-mute' }, muted, 'Mute all'));
  return h('details', { class: 'street-audio' }, h('summary', {}, 'Sound'), panel);
}
