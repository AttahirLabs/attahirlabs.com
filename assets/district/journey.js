// One continuous dolly. Positions mark optical beats, independent of scroll speed.
// Cubic Hermite interpolation uses clamped monotone derivatives, including on unequal intervals.
const mix = (a, b, t) => a + (b - a) * t;
const RAD = Math.PI / 180;
export function spline(x, keys) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (x > keys[i + 1][0]) i++;
  const h = (i) => keys[i + 1][0] - keys[i][0];
  const m = (i) => (keys[i + 1][1] - keys[i][1]) / h(i);
  const slope = (i) => {
    if (i === 0 || i === n - 1) return keys[i][2] ?? 0;
    if (keys[i][2] != null) return keys[i][2];
    const a = m(i - 1),
      b = m(i);
    if (a * b <= 0) return 0;
    const w1 = 2 * h(i) + h(i - 1),
      w2 = h(i) + 2 * h(i - 1);
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const d = h(i),
    f = (x - keys[i][0]) / d,
    g = 1 - f;
  return mix(keys[i][1], keys[i + 1][1], f * f * (3 - 2 * f)) + d * f * g * (g * slope(i) - f * slope(i + 1));
}
export const shotDuration = 18;
const timeline = [
  [0, 0],
  [0.75, 0.004],
  [2.4, 0.099],
  [4, 0.237],
  [5.75, 0.38],
  [7.38, 0.481],
  [8.45, 0.517],
  [9.8, 0.548],
  [10.8, 0.602],
  [11.86, 0.662],
  [12.75, 0.689],
  [14.04, 0.782],
  [14.98, 0.846],
  [15.47, 0.875],
  [16.42, 0.933],
  [17.39, 0.991],
  [17.62, 1],
  [18, 1],
];
export const atSecond = (seconds) => spline(seconds, timeline);
export function atPosition(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 17.62;
  let lo = 0,
    hi = 17.62;
  for (let i = 0; i < 22; i++) {
    const t = (hi + lo) * 0.5;
    if (atSecond(t) < p) lo = t;
    else hi = t;
  }
  return (lo + hi) * 0.5;
}
// Values are vertical field height at the cotton tag, focal length expressed by vertical field of view,
// desired target point on the focal surface, and the position of the trolley relative to that point.
// Aiming at this point preserves a mathematically exact final alignment for the DOM lettering.
export function path(width, height) {
  const phone = width <= height,
    aspect = width / height;
  const sw = phone ? Math.min(1.095 * width, 0.646 * height) : Math.min(0.646 * width, 1.3 * height);
  const origin = (1440 * height) / sw;
  const opening = origin + 231 * (2 * Math.tan(21 * RAD));
  const framing = phone
    ? Math.min(269, Math.max(210, 100 / aspect))
    : Math.min(168, Math.max(127, 238 / aspect));
  const cx = phone ? 36 : -16,
    cy = phone ? 18 + 0.164 * framing : 18 + Math.min(7, Math.max(0, (aspect - 1.83) * 8));
  const homeX = -384 + (phone ? 0 : -0.235 * origin * aspect),
    homeY = -14 + (phone ? 0.19 : 0.009) * origin;
  const macro = phone ? Math.max(18.4, 13.6 / aspect) : Math.max(17.9, 14.8 / aspect),
    fill = Math.max(6.7, 4.6 / aspect);

  const lens = [
    [0, 42],
    [0.22, 41.2],
    [0.332, 44.6],
    [0.404, 43.2],
    [0.52, 39.8],
    [0.635, 37.6],
    [0.73, 38.1],
    [0.815, 42],
    [1, 42],
  ];
  const h0 = framing;
  const heights = [
    [0, opening],
    [0.13, phone ? 1190 : 948],
    [0.215, phone ? 745 : 568],
    [0.317, phone ? 445 : 355],
    [0.382, phone ? 354 : 262],
    [0.457, h0 * 1.14],
    [0.51, h0 * 1.016],
    [0.554, h0 * 0.967],
    [0.609, h0 * 0.75],
    [0.655, phone ? 120 : 86],
    [0.692, phone ? 96 : 67],
    [0.743, phone ? 55 : 37.6],
    [0.788, macro * 1.11],
    [0.808, macro * 0.97],
    [0.853, fill * 1.103],
    [0.875, fill],
    [1, fill],
  ].map(([x, y]) => [x, Math.log(y)]);
  const aimX = [
    [0, homeX],
    [0.103, phone ? -276 : -531],
    [0.2, phone ? -96 : -220],
    [0.281, phone ? -32 : -69],
    [0.35, phone ? 5 : -20],
    [0.408, phone ? 26 : -12],
    [0.48, cx - (phone ? 1.3 : 1.8)],
    [0.55, cx + 1.4],
    [0.608, phone ? 38.1 : 4.5],
    [0.655, phone ? 36 : 26],
    [0.699, 32.7],
    [0.745, 30.8],
    [0.813, 30.17],
    [1, 30.17],
  ];
  const aimY = [
    [0, homeY],
    [0.135, phone ? 126 : 45],
    [0.223, phone ? 48 : 27],
    [0.297, phone ? 27 : 16],
    [0.365, phone ? 33 : 15.3],
    [0.462, cy + 1.8],
    [0.523, cy],
    [0.562, cy - 2.3],
    [0.613, phone ? 29 : 9],
    [0.664, phone ? 3.7 : 1.3],
    [0.688, -3.2],
    [0.735, -10.4],
    [0.799, -14.24],
    [0.878, -14.24 - Math.max(0, fill * 0.46 - 3.49)],
    [1, -14.24 - Math.max(0, fill * 0.46 - 3.49)],
  ];
  const pan = [
    [0, 0],
    [0.102, -2.2],
    [0.204, -6.1],
    [0.28, -4.7],
    [0.355, 1.65],
    [0.421, 4.25],
    [0.48, 1.38],
    [0.563, -2.24],
    [0.647, -4.7],
    [0.715, -2.6],
    [0.8, 0],
    [1, 0],
  ];
  const pitch = [
    [0, 0],
    [0.16, phone ? 2.2 : 1.2],
    [0.269, 2.5],
    [0.377, -0.94],
    [0.464, -0.42],
    [0.545, 0.51],
    [0.656, 4.8],
    [0.733, 2.12],
    [0.807, 0],
    [1, 0],
  ];
  const roll = [
    [0, 0],
    [0.13, -0.24],
    [0.258, -0.59],
    [0.348, 0.02],
    [0.408, 0.34],
    [0.527, -0.1],
    [0.664, -0.41],
    [0.74, 0.15],
    [0.806, 0],
  ];
  return (p) => {
    let fov = spline(p, lens);
    const field = Math.exp(spline(p, heights));
    const ax = spline(p, aimX),
      ay = spline(p, aimY);
    const yaw = spline(p, pan) * RAD,
      tilt = spline(p, pitch) * RAD;
    const distance = field / (2 * Math.tan((fov * RAD) / 2));
    const x = ax + distance * Math.sin(yaw) * Math.cos(tilt),
      y = ay + distance * Math.sin(tilt),
      z = -231 + distance * Math.cos(yaw) * Math.cos(tilt);
    return { x, y, z, ax, ay, dist: distance, field, fov, roll: spline(p, roll) * RAD };
  };
}

// The same route has a second track above the crossing. Choose the height
// before passing the shelves, then hold it when the visitor stops scrolling.
const ramp = (lo, hi, x) => {
  const u = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return u * u * (3 - 2 * u);
};
export function crane(p, y, clearance, z) {
  const up = ramp(0.312, 0.48, p),
    down = 1 - ramp(-159, -83, z);
  return Math.min(75, Math.max(0, 98 - y)) * clearance * up * (1 - down);
}
export function crossingCue() {
  let seconds = 0,
    clearance = 0,
    committed = false,
    previous = 0;
  return (p, dt, reset = false) => {
    // Re-stage only while the exterior plate conceals the walk.
    if (reset || p < 0.014) {
      seconds = 0;
      clearance = 0;
      committed = false;
      previous = 0;
    }
    // On the approach the porter is waiting behind the right door jamb.
    // The visitor can come to a stop, move quickly, or reverse. Once visible,
    // only elapsed time advances a step. No fast-forward and no backpedalling.
    if (p <= 0.055 && !committed) {
      seconds = atPosition(p);
    } else {
      if (!committed) {
        committed = true;
        seconds =
          Math.abs(atPosition(p) - atPosition(previous) - dt) < 0.002
            ? atPosition(p) - dt
            : atPosition(0.055) - dt;
      }
      if (p >= 0.307 && seconds < 2.1) {
        seconds = 8;
        clearance = 0;
      } else seconds += Math.max(0, dt);
    }
    // Select a track while their height is still identical. The normal
    // 18-second take clears the lens to the left.
    if (p < 0.307) clearance = 1 - ramp(4.28, 4.73, seconds);

    if (p >= 0.748) {
      seconds = Math.max(seconds, 8);
      clearance = 0;
    }
    previous = p;
    return { seconds, clearance };
  };
}
