import { spline } from './journey.js';

// All four subjects share a counter and one perspective camera. A small shift
// of the projection centre frames the product without stretching it at the edge.
export const stride = 206;
export const counter = -45;
export const sweaterWidth = 105;
export const knitX = 22;
export const knitY = counter + (650 - 388) * (sweaterWidth / 1080);
export const knitZ = -219;

export function shopCamera(width, height, landing) {
  const portrait = width <= height;
  const ratio = width / height;
  const streetWidth = portrait
    ? Math.min(1.095 * width, 0.646 * height)
    : Math.min(0.646 * width, 1.3 * height);
  const entrance = (1440 * height) / streetWidth;
  const rad = Math.PI / 180;
  const field = (span, tall) => Math.max(tall, span / ratio);
  const h = portrait ? field(130, 154) : field(216, 123);
  const wide = portrait ? field(128, 169) : field(210, 127);
  const demo = landing || {
    x: portrait ? 0.5 : 0.713,
    y: portrait ? 0.5 : 0.41,
    w: portrait ? Math.min(0.86 * width, 0.46 * height) : Math.min(width * 0.37, height * 0.74),
  };
  const fit = (sweaterWidth * height) / demo.w;
  const cx = portrait ? 0.5 : 0.721;
  const cy = portrait ? 0.677 : 0.536;
  const lower = portrait ? 0.721 : 0.536;
  const aim = knitX,
    y = knitY,
    z = knitZ;
  const macro = field(38, 52);
  // Time, vertical field, focus x/y/z, image position, yaw, pitch, roll and FOV.
  const marks = [
    [0.24, entrance, -384, -14, 0, portrait ? 0.5 : 0.735, portrait ? 0.69 : 0.509, 0, 0, 0, 42],
    [
      1.35,
      entrance * 0.88,
      -352,
      -8,
      0,
      portrait ? 0.522 : 0.709,
      portrait ? 0.667 : 0.51,
      -1.2,
      0.29,
      -0.1,
      42,
    ],
    [
      2.72,
      portrait ? 1090 : 810,
      -202,
      6,
      -35,
      portrait ? 0.552 : 0.655,
      portrait ? 0.6 : 0.51,
      -3.7,
      1,
      -0.34,
      42.8,
    ],
    [3.94, portrait ? 598 : 427, -58, 7, -98, 0.552, 0.514, -3.1, 2.2, -0.21, 43],
    [
      5.25,
      portrait ? 377 : 247,
      4,
      -5,
      -172,
      portrait ? 0.512 : 0.572,
      portrait ? 0.58 : 0.51,
      1.6,
      4.95,
      0.21,
      40,
    ],
    [6.82, h * 1.144, aim - 4, y + 3, z - 5, cx, cy, 5.6, 7.3, 0.28, 36.3],
    [8.55, h * 1.018, aim - 1, y + 1, z, cx, cy, 3.5, 6.3, 0, 35.6],
    [11.64, h * 0.945, aim, y, z, cx, cy, -2.4, 4.5, -0.2, 34.8],
    [
      13.61,
      Math.sqrt(h * macro) * 0.97,
      aim,
      y,
      z,
      portrait ? 0.5 : 0.602,
      portrait ? 0.58 : 0.51,
      -4.1,
      2.4,
      -0.25,
      34.3,
    ],
    [15.43, macro, aim, y, z, 0.5, 0.5, -0.35, 0.58, 0, 33],
    [15.82, macro * 1.035, aim, y, z, 0.5, 0.5, 0.17, 0.42, 0, 33],
    [
      17.33,
      Math.sqrt(fit * macro) * 1.08,
      aim,
      y,
      z,
      0.5 + (demo.x - 0.5) * 0.64,
      0.5 + (demo.y - 0.5) * 0.64,
      0.5,
      0.2,
      0.12,
      34,
    ],
    [18.62, fit, aim, y, z, demo.x, demo.y, 0, 0, 0, 35],
    [24.56, fit, aim, y, z, demo.x, demo.y, 0, 0, 0, 35],
  ];
  for (let i = 1; i < 4; i++) {
    const x = knitX + i * stride;
    const mid = [0, 27.12, 41.82, 56.17][i];
    const approach = [0, 35.93, 51.3, 65.65][i];
    const hold = [0, 39.21, 53.59, 68.38][i];
    const productY = [0, -14, -4, -15][i];
    const distance = [0, 1, 1.013, 1.06][i];
    const frame = wide * distance;
    const detail = portrait
      ? Math.max([0, 108, 113, 125][i] / ratio, 157)
      : Math.max([0, 182, 184, 206][i] / ratio, [0, 108, 108, 109][i]);
    const lead = [0, -5, 4, 7][i],
      end = [0, -5, 6, 10][i];
    const across = portrait ? Math.max(h * 1.302, 210) : Math.max(h * 1.38, 170);
    const sign = i === 2 ? -1 : 1;
    marks.push(
      [
        mid,
        across,
        x - stride * 0.5,
        0,
        -211,
        portrait ? 0.5 : 0.563,
        portrait ? 0.627 : 0.5,
        -3,
        8.2,
        -0.36,
        39.2,
      ],
      [mid + 2.58, frame * 1.073, x + lead - 3, productY + 2, -218, cx, cy, -6.7 * sign, 7.8, -0.28, 36.8],
      [mid + 5.72, frame * 0.996, x + lead, productY, -218, cx, cy, 1.6 * sign, 6.9, 0.09, 35.7],
      [approach, detail * 1.026, x + end, productY - 1, -215, cx, lower, 6.1 * sign, 5.72, 0.1, 34.2],
      [hold, detail, x + end + 1, productY - 2, -215, cx, lower, 1.8 * sign, 5.52, 0.04, 34],
    );
    if (i === 3)
      marks.push([70, detail * 0.984, x + end + 2, productY - 2, -215, cx, lower, -2.8, 5.95, 0, 34.1]);
  }
  const keys = Array.from({ length: 9 }, (_, j) =>
    marks.map((a) => [a[0], j === 0 ? Math.log(a[1]) : a[j + 1]]),
  );
  const lens = marks.map((a) => [a[0], a[10]]);
  return (s) => {
    const [logH, ax, ay, az, u, v, pan, pitch, spin] = keys.map((k) => spline(s, k));
    const field = Math.exp(logH),
      fov = spline(s, lens);
    const dist = field / (2 * Math.tan((rad * fov) / 2)),
      yaw = pan * rad,
      tilt = pitch * rad;
    return {
      field,
      dist,
      fov,
      ax,
      ay,
      az,
      u,
      v,
      yaw,
      tilt,
      roll: spin * rad,
      x: ax + dist * Math.sin(yaw) * Math.cos(tilt),
      y: ay + dist * Math.sin(tilt),
      z: az + dist * Math.cos(yaw) * Math.cos(tilt),
    };
  };
}
