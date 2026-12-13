export type Tier = 'mini' | 'low' | 'medium' | 'high';
export const TIERS: Tier[] = ['mini', 'low', 'medium', 'high'];
export interface Settings {
  /** cap on canvas pixels per CSS pixel */ dpr: number;
  /** internal render budget in pixels; above it the scene renders smaller and is sharpened up to the display */ maxPx: number;
  minScale: number;
  ao: boolean;
  refl: boolean;
  samples: number;
  shadow: number;
  city: number;
  budget: number;
  drops: number;
  dof: number;
}
// The same city, scenery, lighting and weather on every device. Only pixel
// budgets, sampling and the resolution of the shadow texture vary.
const scene = { city: 1, budget: 480e6, ao: true, refl: true, dof: 1, drops: 9000 };
export const SETTINGS: Record<Tier, Settings> = {
  high: { ...scene, dpr: 2, maxPx: 4.2e6, minScale: 0.65, samples: 4, shadow: 4096 },
  medium: { ...scene, dpr: 2, maxPx: 2.4e6, minScale: 0.6, samples: 2, shadow: 2048 },
  low: { ...scene, dpr: 1.5, maxPx: 1.2e6, minScale: 0.55, samples: 0, shadow: 1536 },
  mini: { ...scene, dpr: 1, maxPx: 0.62e6, minScale: 0.5, samples: 0, shadow: 1024 },
};
export const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
/** A starting guess only; the frame loop corrects it within seconds. */
export function guessTier(gpu: string): Tier | 'software' {
  const g = gpu.toLowerCase(),
    mem = (navigator as any).deviceMemory ?? 8,
    cores = navigator.hardwareConcurrency ?? 4;
  if (/swiftshader|llvmpipe|softpipe|basic render|software/.test(g)) return 'software';
  if (isPhone()) return /adreno \(tm\) (7[3-9]|8)|apple gpu|immortalis|xclipse/.test(g) && mem >= 6 ? 'low' : 'mini';
  if (/rtx|gtx|radeon (rx|pro)|geforce|quadro|\barc\b.*[ab]\d{3}|apple m\d/.test(g))
    return /mx\d{3}|gt \d{3}|gtx (7|9)\d0m/.test(g) ? 'medium' : 'high';
  if (/intel.*(hd graphics|uhd)|mali|adreno|videocore/.test(g) || cores <= 4 || mem <= 4) return 'low';
  return 'medium'; // Iris Xe, integrated Radeon, masked strings
}
