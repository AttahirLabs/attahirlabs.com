// The shop windows are fixed to the arcade. Only the lens and trolley move.
// Each metre is 1000 units on this part of the track. Pitch/yaw in degrees.
import { matchField } from './chapters.js';
import { spline } from './journey.js';
import { step, mix } from './kit.js';
export const span = 3800,
  offset = 298;
const rad = Math.PI / 180;
const centres = [30.05, 44.4, 58.75];
export function shopCamera(width, height) {
  const phone = width <= height,
    ratio = width / height;
  const home = phone ? Math.max(2625, 1210 / ratio) : Math.max(1745, 2120 / ratio);
  const h = mix(1.0, 0.974, step(1.6, 2.15, ratio)) * home;
  const close = phone ? h * 0.989 : h * 0.903;
  // Near-square tablets start closer than portrait phones. Keep the first pull
  // proportional to the actual field at the printed letter.
  const tin = matchField(ratio);
  const rim = phone ? Math.min(221, tin * 1.77) : 116;
  const reserve = phone ? step(795, 644, height) : 0;
  const Y = phone ? 984 + (h - 2625) * 0.11 + 28 * reserve : 630,
    low = phone ? 1134 + (h - 2625) * 0.15 + 30 * reserve : 578;
  const axis = (field, seat) => (phone ? seat * 0.12 : -Math.min(4000, field * ratio) * 0.201 + seat * 0.42);
  const marks = [
    // time, field, x,y,z to look at, yaw, pitch, roll, FOV, focus weight on the item
    [24, matchField(ratio), -8, 306, 393.5, 0, 0, 0, 27, 1],
    [25.93, matchField(ratio), -8, 306, 393.5, 0, 0, 0, 27, 1],
    [26.36, rim, -8, 306, 393.5, -2.6, 0.5, 1.03, 27.84, 1],
    [26.97, phone ? Math.min(409, rim * 2.37) : 242, -9, 313, 385, -5.4, 1.85, 2.38, 29.8, 1],
    [27.59, phone ? 705 : 565, axis(405, 27), 390, 354, -6.6, 2.77, 1.82, 32.2, 0.98],
    [28.44, h * 0.822, axis(h * 0.8, 26), mix(419, Y, 0.78), 210, -4.2, 4.1, 0.69, 34.9, 0.61],
  ];
  for (const [j, t] of centres.entries()) {
    const x = span * j;
    const hand = [-10, 0, 55][j];
    const sign = [1, -1, 1][j];
    // Let the returning paper label clear the playback rail in the last window.
    const shopLow = low - (j === 2 && phone ? mix(115, 79, reserve) : 0);
    marks.push(
      [t, h * 1.043, x + axis(h * 1.043, -21), Y + 9, 187, -3.7 * sign, 4, -0.15, 35.6, 0.24],
      [t + 3.38, h * 0.998, x + axis(h, 7), Y, 198, 1.2 * sign, 2.57, -0.03, 34.8, 0.31],
      [
        t + 5.64,
        close * 1.045,
        x + axis(close * 1.045, hand - 24),
        shopLow + 19,
        246,
        5.2 * sign,
        2.3,
        0.19,
        33,
        0.69,
      ],
      [t + 9.14, close, x + axis(close, hand + 13), shopLow, 253, 3.1 * sign, 3.7, 0.12, 31.85, 0.75],
    );
    if (j < 2) {
      marks.push(
        [
          t + 10.32,
          close * 0.985,
          x + axis(close, 61) + 56,
          low - 28,
          280,
          0.97 * sign,
          4.4,
          0.04,
          32.31,
          0.92,
        ],
        [
          t + 11.53,
          h * 0.94,
          x + span * 0.444 + axis(h, 0) * 0.37,
          Y - (phone ? 160 : 70),
          409,
          -6.88,
          6.72,
          -1.29,
          37.2,
          0.91,
        ],
        [t + 12.73, h * 1.146, x + span * 0.93 + axis(h, 0), Y + 69, 246, -4.71, 4.8, -0.36, 37.72, 0.55],
      );
    } else {
      marks.push([
        70,
        close * 0.993,
        x + axis(close, hand + 28),
        shopLow + 5,
        259,
        2.13,
        4,
        0.07,
        31.67,
        0.7,
      ]);
    }
  }
  const keys = Array.from({ length: 10 }, (_, i) =>
    marks.map((a) => [a[0], i === 0 ? Math.log(a[1]) : a[i + 1]]),
  );
  return (s) => {
    const [hf, dx, ay, az, yt, pt, rt, fov, rack] = keys.map((track) => spline(s, track));
    const field = Math.exp(hf),
      dist = field / (2 * Math.tan(0.5 * rad * fov));
    const ax = offset + dx,
      yaw = yt * rad,
      tilt = pt * rad;
    const x = ax + dist * Math.sin(yaw) * Math.cos(tilt),
      y = ay + dist * Math.sin(tilt),
      z = az + dist * Math.cos(yaw) * Math.cos(tilt);
    return { field, fov, dist, x, y, z, ax, ay, az, roll: rt * rad, rack, tilt, yaw, phone };
  };
}
