import { driftClouds } from '../engine/streetClouds.ts';
import type { DirectionalLight, FogExp2, HemisphereLight } from 'three';
import { CITY } from '../../../shared/city.ts';
import type { StreetLightMode } from '../../../shared/game.ts';
import { U } from '../engine/env.ts';
import { applySky, sunMoon, sunPosition, phenology, type WeatherLike } from '../engine/sky.ts';
import { hourIn } from '../ui/dom.ts';

const local = new Intl.DateTimeFormat('en-GB', {
  timeZone: CITY.tz,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

function localAsUtc(at: number) {
  const parts = Object.fromEntries(local.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

export function streetSceneTime(mode: StreetLightMode, at: number) {
  if (mode === 'live') return at;
  if (mode === 'morning') return Date.UTC(new Date(at).getUTCFullYear(), 5, 21, 5, 36);
  if (mode === 'day') return Date.UTC(new Date(at).getUTCFullYear(), 6, 12, 12, 15);
  const localDay = Math.floor(localAsUtc(at) / 86_400_000) * 86_400_000;
  if (mode === 'dusk') {
    // Solve against the local solar elevation, including seasonal daylight changes.
    let low = localDay + 12 * 3600000,
      high = localDay + 24 * 3600000;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) * 0.5;
      if (sunMoon(mid).sun.alt > 2.4) low = mid;
      else high = mid;
    }
    return low;
  }
  const desired = localDay;
  const first = desired + (desired - localAsUtc(desired));
  // Resolve the offset at the preview hour, including days when the clocks change.
  return first + (desired - localAsUtc(first));
}

const streetNumbers = [
  U.uFogDen,
  U.uHaze,
  U.uTwilightMix,
  U.uNight,
  U.uLamps,
  U.uLeaf,
  U.uAutumn,
  U.uSpring,
  U.uGrass,
  U.uWet,
  U.uSnow,
  U.uCloud,
  U.uWave,
  U.uMoon,
  U.uHour,
];
const streetVectors = [
  U.uSunCol, U.uSkyCol, U.uGndCol, U.uFogCol, U.uSunDir, U.uHorizon, U.uZenith, U.uMoonDir,
  U.uSunDisc, U.uLowAir, U.uAfterglow, U.uRose,
];

export function streetSky(fog: FogExp2, sun: DirectionalLight, ambient: HemisphereLight) {
  const savedNumbers = streetNumbers.map((uniform) => uniform.value);
  const savedVectors = streetVectors.map((uniform) => uniform.value.clone());
  const savedWind = U.uWind.value.clone();
  // Project the visible disc between successive ephemeris samples. Do
  // not rebuild the street's shadow atlas on every intervening frame.
  const from = U.uSunDisc.value.clone(), to = from.clone();
  function trackSun(at: number) {
    U.uSunDisc.value.lerpVectors(from, to, (at - minute * 60_000) / 60_000).normalize();
  }
  const state = { time: Date.now(), night: 0, soft: 0.3, expo: 1.24 };
  let minute = -1,
    lastCloud = -1,
    lastRain = -1,
    lastDirection = -1,
    lastSpeed = -1;
  let previousMode: StreetLightMode | undefined;
  return {
    state,
    drift(dt: number, reduced: boolean) {
      const wind = U.uWind.value;
      driftClouds(U.uCloudDeck.value, wind.x, wind.y, lastSpeed, dt, U.uShower.value, reduced);
    },
    update(mode: StreetLightMode, at: number, weather?: WeatherLike) {
      const currentMinute = Math.floor(at / 60_000);
      const cloud = weather?.cloud ?? 0.26,
        rain = weather?.precipMmH ?? 0;
      const direction = weather?.windDir ?? 230, speed = weather?.windMps ?? 3;
      if (currentMinute === minute && mode === previousMode && cloud === lastCloud && rain === lastRain &&
          direction === lastDirection && speed === lastSpeed) {
        if (mode === 'live') trackSun(at);
        return false;
      }
      lastDirection = direction;
      lastSpeed = speed;
      lastCloud = cloud;
      lastRain = rain;
      minute = currentMinute;
      previousMode = mode;
      const time = (state.time = streetSceneTime(mode, currentMinute * 60_000));
      const { night } = applySky(
        time,
        weather ?? { cloud: 0.54 },
        weather
          ? {
              ...phenology(time),
              snow: Math.min(1, (weather.snowDepthM ?? 0) * 15 + (weather.wx === 'snow' ? 0.32 : 0)),
              wet: U.uWet.value,
            }
          : {
              leaf: 1,
              autumn: 0.48,
              spring: 0,
              grass: 1,
              snow: 0,
              wet: 0.57,
            },
      );
      if (mode === 'live') {
        from.copy(U.uSunDisc.value);
        sunPosition(time + 60_000, to);
        trackSun(at);
      }
      if (mode === 'dusk') {
        U.uLamps.value = 0.83;
        U.uHorizon.value.y *= 0.86;
        U.uHorizon.value.z *= 0.74;
        U.uFogCol.value.y *= 0.84;
        U.uFogCol.value.z *= 0.79;
      }
      U.uHour.value = hourIn(time);
      U.uSunCol.value.multiplyScalar(0.98);
      U.uSunCol.value.z *= 0.95;
      if (mode === 'day') {
        U.uZenith.value.set(0.09, 0.36, 0.91);
        U.uHorizon.value.set(0.52, 0.76, 0.98);
      }
      U.uZenith.value.x *= 0.72;
      U.uFogCol.value.x += 0.016 * night;
      U.uFogCol.value.y += 0.047 * night;
      U.uFogCol.value.z += 0.06 * night;
      // Diffuse sky fill keeps unlit streets navigable and makes warm fixtures stand out.
      U.uSkyCol.value.x += 0.093 * night;
      U.uSkyCol.value.y += 0.126 * night;
      U.uSkyCol.value.z += 0.167 * night;
      U.uGndCol.value.x += 0.049 * night;
      U.uGndCol.value.y += 0.055 * night;
      U.uGndCol.value.z += 0.068 * night;
      const mist = Math.max(0, Math.min(1, 1 - (weather?.visibilityM ?? 31000) / 15000));
      U.uHaze.value = 0.006 + 0.055 * night + 0.15 * mist;
      U.uFogDen.value = 0.00043 + 0.0007 * night + 0.003 * mist;
      fog.color.setRGB(U.uFogCol.value.x, U.uFogCol.value.y, U.uFogCol.value.z);
      fog.density = 0.00085 + 0.0013 * night + 0.003 * mist;
      sun.position.copy(U.uSunDir.value);
      const direct = U.uSunCol.value;
      const peak = Math.max(0.001, direct.x, direct.y, direct.z);
      sun.color.setRGB(direct.x / peak, direct.y / peak, direct.z / peak);
      sun.intensity = peak * 1.25;
      ambient.color.setRGB(0.8 - 0.36 * night, 0.9 - 0.36 * night, 1 - 0.27 * night);
      ambient.groundColor.setRGB(0.34 - 0.11 * night, 0.29 - 0.05 * night, 0.24 + 0.03 * night);
      ambient.intensity = 1.5 - 0.72 * night;
      state.night = night;
      state.soft = 0.28 + 0.11 * night;
      state.expo = 1.44 + 0.24 * night;
      return true;
    },
    restore() {
      streetNumbers.forEach((uniform, index) => {
        uniform.value = savedNumbers[index];
      });
      streetVectors.forEach((uniform, index) => {
        uniform.value.copy(savedVectors[index]);
      });
      U.uWind.value.copy(savedWind);
    },
  };
}
