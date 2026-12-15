import type { WeatherLike } from '../engine/sky.ts';
import { U } from '../engine/env.ts';

const date = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Brussels',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function streetDay(at: number) {
  const key = date.format(at),
    day = Date.parse(key) / 86400000;
  const month = Number(key.slice(5, 7)),
    dow = (day + 4) % 7;
  return { day, month, dow, key };
}
export function activityLevels(at: number, hour: number, rain: number) {
  const calendar = streetDay(at);
  const { month, dow, key } = calendar;
  const christmas = key >= '2026-12-03' && key <= '2026-12-20';
  const friday = dow === 5 && key !== '2026-12-25' && key !== '2027-01-01';
  const market = christmas
    ? 'open'
    : !friday || hour < 6 || hour >= 15
      ? null
      : hour >= 7 && hour < 13
        ? 'open'
        : 'crates';
  const winter = month === 12 || month <= 2;
  const dark = hour < (winter ? 8 : 6) || hour >= (winter ? 17 : 21);
  const palette = winter ? '#d4ebf9' : month < 6 ? '#afcf86' : month < 9 ? '#e7c25a' : '#d48245';
  return { ...calendar, hour, rain, dark, market, palette };
}
export type Rhythm = ReturnType<typeof activityLevels>;
export function moisture(wet: number, rain: number, dt: number) {
  return wet + (rain - wet) * (1 - Math.exp(-dt / (rain > wet ? 2 : 210)));
}
export function rainLevel(w: WeatherLike) {
  if (w.wx === 'snow' || (w.snowMmH ?? 0) > 0) return 0;
  return Math.min(
    1,
    (w.precipMmH ?? 0) > 0 ? 0.5 + (w.precipMmH ?? 0) * 0.13 : w.wx === 'rain' || w.wx === 'thunder' ? 0.5 : 0,
  );
}
const preset = { visibilityM: 31000, windMps: 2 };
const clear = { ...preset, cloud: 0.12 };
const showers = { ...preset, cloud: 0.5 };
const rain = { ...preset, cloud: 0.86 };

export function streetConditions(mode: string, local?: WeatherLike) {
  // Both the local weather adapter and the map previews provide cloud cover.
  // A zero reading is valid. An empty snapshot must not look like live data.
  if (mode === 'live' && local && Number.isFinite(local.cloud)) return { conditions: local, missing: false };
  const conditions = mode === 'rain' ? rain : mode === 'auto' ? showers : clear;
  return { conditions, missing: mode === 'live' };
}

export function streetWeather() {
  let wet = U.uWet.value,
    last = -1,
    levels = activityLevels(Date.now(), 12, 0);
  return {
    update(at: number, hour: number, dt: number, intensity: number) {
      const rain = Math.round(intensity * 20) / 20;
      const tick = Math.floor(at / 60000);
      if (last !== tick || rain !== levels.rain || hour !== levels.hour) {
        levels = activityLevels(at, hour, rain);
        last = tick;
      }
      wet = moisture(wet, rain, dt);
      U.uWet.value = wet;
      return levels;
    },
  };
}
