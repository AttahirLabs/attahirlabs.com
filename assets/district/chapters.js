// Time is a distance coordinate on the camera track. The window display
// and the storefront film can move independently of that track.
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
    enter: [5.52, 7.46],
    explain: [11.63, 14.21],
    demo: [18.19, 19.39],
    leave: [23.66, 24.66],
  },
  {
    id: 'shelflife',
    name: 'ShelfLife',
    title: 31.3,
    example: 37.85,
    enter: [26.45, 29.25],
    explain: [33.2, 34.62],
    demo: [34.62, 36.02],
    leave: [40.16, 41.82],
  },
  {
    id: 'tariffshield',
    name: 'TariffShield',
    title: 45.94,
    example: 52.51,
    enter: [41.82, 43.72],
    explain: [47.62, 48.97],
    demo: [48.97, 50.36],
    leave: [54.48, 56.17],
  },
  {
    id: 'storechronicle',
    name: 'StoreChronicle',
    title: 60.29,
    example: 66.86,
    enter: [56.17, 58],
    explain: [61.9, 63.32],
    demo: [63.32, 64.72],
    leave: [71, 72],
  },
];
export function chapter(q) {
  const s = atPosition(q);
  const i = s < 26.45 ? 0 : s < 41.82 ? 1 : s < 56.17 ? 2 : 3;
  const at = stops[i];
  const intro = fade(...at.enter, s) * (1 - fade(...at.explain, s));
  const example = fade(...at.demo, s) * (1 - fade(...at.leave, s));
  const storefront = 1 - fade(0.37, 2.37, s);
  const studio = fade(15.27, 18.94, s) * (1 - fade(24.05, 26.45, s));
  return { s, i, at, intro, example, storefront, studio };
}

export const varieties = { M: 'Matcha', S: 'Sencha', L: 'Longjing' };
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
