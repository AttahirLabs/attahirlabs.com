// Seconds are a spatial coordinate, measured along a single rail. Pose time
// is independent so the shopkeepers can work while the camera is at rest.
import { spline, atSecond as approach } from './journey.js';
const clamp = (n) => Math.max(0, Math.min(1, n));
const fade = (lo, hi, t) => {
  const u = clamp((t - lo) / (hi - lo));
  return u * u * (3 - 2 * u);
};
export const shotDuration = 70;
export const atSecond = (s) => clamp(s / shotDuration);
export const atPosition = (q) => clamp(q) * shotDuration;
export const stops = [
  {
    id: 'stockclearance',
    name: 'StockClearance',
    title: 8.93,
    example: 21.5,
    enter: [5.92, 7.25],
    explain: [11.84, 13.34],
    demo: [18.47, 19.65],
    leave: [24.28, 25.04],
  },
  {
    id: 'shelflife',
    name: 'ShelfLife',
    title: 31.3,
    example: 37.85,
    enter: [28.31, 29.33],
    explain: [33.71, 34.55],
    demo: [34.55, 35.4],
    leave: [40.06, 40.91],
  },
  {
    id: 'tariffshield',
    name: 'TariffShield',
    title: 45.94,
    example: 52.51,
    enter: [42.74, 43.85],
    explain: [48.06, 48.9],
    demo: [48.9, 49.75],
    leave: [54.41, 55.26],
  },
  {
    id: 'storechronicle',
    name: 'StoreChronicle',
    title: 60.29,
    example: 66.86,
    enter: [57.09, 58.2],
    explain: [62.41, 63.25],
    demo: [63.25, 64.1],
    leave: [71, 72],
  },
];
// The old doorway timing stays on the walking cycle. The rail slows to let
// the clearance introduction read, then meets the knot on the second pull.
const entry = [
  [4, 0.237],
  [5.75, 0.38],
  [7.29, 0.478],
  [8.55, 0.501],
  [10.28, 0.522],
  [11.85, 0.544],
  [13.06, 0.603],
  [14.09, 0.662],
  [14.93, 0.689],
  [16.19, 0.782],
  [17.17, 0.846],
  [17.66, 0.875],
  [18.61, 0.933],
  [19.58, 0.991],
  [19.81, 1],
];
export function stockTime(s) {
  return s <= 5.75 ? approach(s) : s < 19.81 ? spline(s, entry) : 1;
}
export function chapter(q) {
  const s = atPosition(q);
  const i = s < 26 ? 0 : s < 41.82 ? 1 : s < 56.17 ? 2 : 3;
  const at = stops[i];
  const intro = fade(...at.enter, s) * (1 - fade(...at.explain, s));
  const example = fade(...at.demo, s) * (1 - fade(...at.leave, s));
  const p = stockTime(s);
  const push = fade(24.38, 26.48, s);
  const page = 1 - fade(25.68, 25.91, s);
  const next = s < at.enter[1] - 0.44 ? 0 : s < at.demo[1] - 0.36 ? 1 : 2;
  const jump = next < 2 ? at : stops[i + 1];
  const label = next === 1 ? 'Try example' : (jump?.name ?? 'All apps');
  const cue = jump ? atSecond(next === 1 ? jump.example : jump.title) : 'apps';
  return {
    s,
    i,
    p,
    at,
    intro,
    example,
    push,
    page,
    label,
    cue,
    shop: s > 23.85,
    narration: s < 5.75 ? 'Storefront' : at.name + (s >= at.explain[1] ? ' example' : ''),
  };
}

export const varieties = { M: 'Matcha', S: 'Sencha', L: 'Longjing' };
export const matchField = (ratio) => Math.max(63, 60 / ratio);
export const typeHeight = (207 * 148) / 768;
export function teaPick(count) {
  const order = Number(count);
  if (![6, 12, 18, 30].includes(order)) return null;
  const a = Math.min(12, order);
  return { a, b: order - a, order };
}
export function margin(quote) {
  const fee = Number(quote);
  if (![8, 12, 16].includes(fee)) return null;
  const gross = 80 - 40 - fee;
  // Round up in cents to meet the 40% target even for repeating decimals.
  const cents = Math.ceil(((40 + fee) * 10000) / (100 - 40));
  return { fee, gross, percent: (100 * gross) / 80, target: cents / 100 };
}
export function review(price) {
  const current = Number(price);
  if (![35, 36].includes(current)) return null;
  return { current, recorded: 36, previous: 48, changed: current !== 36 };
}
