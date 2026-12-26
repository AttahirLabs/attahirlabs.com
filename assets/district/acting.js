// The three shopkeepers work to their own clocks. The camera is never their time source.
import * as T from '../commerce/vendor/three.module.min.js';
import { clamp, step, vec } from './kit.js';
import { spline } from './journey.js';
import { at, move, axes, orient, delta } from './fitting.js';
import { pairIK } from './anatomy.js';
import { cast } from './cast.js';
export const pt = axes(512, 1250);
const mod = (t, n) => ((t % n) + n) % n;
const tick = (t, lo, peak, end) => step(lo, peak, t) * (1 - step(peak, end, t));
const cues = [
  // Read the tin and turn it. The pads follow the rim until the wrist releases it.
  {
    lift: [
      [0, -0.21],
      [0.7, 0.04],
      [1.72, 0.89],
      [2.36, 1],
      [3.14, 0.95],
      [4.19, 0.68],
      [5.03, 0.85],
      [5.77, 0.83],
      [6.49, 0.22],
      [7.31, -0.25],
      [8, -0.21],
    ],
    tilt: [
      [0, -0.34],
      [0.94, -0.47],
      [1.8, -0.1],
      [2.32, 0.03],
      [3.33, 0.09],
      [4.13, 0.67],
      [4.84, 0.63],
      [5.44, -0.25],
      [6.21, -0.06],
      [7.49, -0.45],
      [8, -0.34],
    ],
    eyes: [
      [0, -0.48],
      [0.51, -0.48],
      [0.68, 0.13],
      [1.79, 0.11],
      [1.92, 0.43],
      [2.83, 0.46],
      [3.02, -0.65],
      [4.33, -0.62],
      [4.5, 0.41],
      [5.15, 0.36],
      [5.28, 0.09],
      [6.13, 0.08],
      [6.32, -0.48],
      [8, -0.48],
    ],
  },
  // Turn the parcel to read the label, settle the weight into the right hand.
  {
    lift: [
      [0, 0.06],
      [0.46, -0.18],
      [1.42, 0.78],
      [2.53, 0.93],
      [2.98, 0.88],
      [4.32, 0.49],
      [4.87, 0.59],
      [5.78, 0.14],
      [6.25, -0.13],
      [7.61, 0.02],
      [8, 0.06],
    ],
    tilt: [
      [0, -0.69],
      [0.94, -0.18],
      [1.65, 0.41],
      [2.21, 0.67],
      [3.05, 0.38],
      [3.82, -0.82],
      [4.59, -0.73],
      [5.48, 0.59],
      [6.01, 0.18],
      [7.36, -0.78],
      [8, -0.69],
    ],
    eyes: [
      [0, -0.3],
      [0.67, -0.42],
      [0.82, 0.71],
      [1.73, 0.69],
      [1.88, 0.31],
      [2.89, 0.34],
      [3.04, -0.76],
      [3.81, -0.79],
      [3.94, 0.05],
      [4.62, 0.04],
      [4.78, 0.65],
      [5.67, 0.57],
      [5.84, -0.31],
      [6.45, -0.3],
      [6.61, 0.04],
      [7.24, 0.04],
      [7.38, -0.3],
      [8, -0.3],
    ],
  },
  // Read, scroll, compare two entries and make a deliberate tap.
  {
    lift: [
      [0, -0.13],
      [0.96, 0.34],
      [1.53, 0.38],
      [2.52, 0.73],
      [3.53, 0.71],
      [4.62, 0.08],
      [5.45, 0.19],
      [6.29, 0.11],
      [7.59, -0.25],
      [8, -0.13],
    ],
    tilt: [
      [0, 0],
      [1.01, -0.54],
      [1.84, -0.46],
      [2.8, 0.2],
      [4.08, 0.23],
      [4.97, -0.42],
      [6.25, 0.31],
      [7.5, 0.04],
      [8, 0],
    ],
    eyes: [
      [0, 0.3],
      [0.29, 0.27],
      [0.46, -0.72],
      [1.24, -0.4],
      [1.36, 0.71],
      [2.41, 0.69],
      [2.58, -0.51],
      [3.53, -0.31],
      [3.72, 0.65],
      [4.5, 0.3],
      [4.61, -0.25],
      [5.08, -0.27],
      [5.24, 0.37],
      [6.44, 0.26],
      [6.52, -0.64],
      [7.43, -0.55],
      [7.59, 0.3],
      [8, 0.3],
    ],
  },
];
const offset = [-0.62, -0.1, 0.35];
export function activity(name, t, amount = 1) {
  const data = cast[name],
    n = data.id,
    f = mod(t + offset[n], 8),
    cue = cues[n];
  const lift = spline(f, cue.lift),
    turn = spline(f, cue.tilt),
    seek = spline(f, cue.eyes),
    look = spline(mod(f - 0.245, 8), cue.eyes),
    load = spline(mod(f - 0.18, 8), cue.lift);
  const breath = 5 * Math.sin(1.67 * t + n * 0.86) + 1.32 * Math.sin(3.26 * t);
  const pulse = Math.sin(2.65 * t - 0.13) * 0.65 + Math.sin(t * 0.92) * 0.35;
  const weight = 11 * Math.sin(0.75 * t + n * 0.42) + 5.7 * turn;
  const shift = vec(weight, breath - 2.85 * lift, 3.8 * lift);
  const body = at(
    pt(...data.chest),
    [0.007 * breath + 0.012 * load, 0.04 * turn + 0.015 * look, -0.012 * turn - 0.007 * pulse],
    shift,
  );
  const neck = pt(...data.chin),
    pivot = move(body, neck);
  const angles = [
    0.046 - 0.112 * lift + 0.027 * load + 0.009 * pulse,
    0.078 * look + 0.087 * turn + 0.016 * pulse,
    -0.049 * turn - 0.031 * lift + 0.012 * Math.cos(2.14 * t + n),
  ];
  const lean = vec(4.8 * look + 3.4 * pulse, 7.8 * lift + 1.1 * breath - 4.4 * turn, 8.1 * turn + 6 * load);
  const face = at(neck, angles, delta(pivot, neck).add(lean)).multiply(new T.Matrix4());
  const v = pt(...data.hinge);
  const movement = [
    [
      [0.079 * lift + 0.024 * turn, -0.27 * turn, -0.098 * turn + 0.016 * load],
      [0.64 * weight + 31 * turn + 3 * pulse, 82 * lift + breath, 20 * turn + 2 * pulse],
    ],
    [
      [0.14 * turn - 0.056 * load, 0.28 * turn, 0.145 * turn + 0.041 * lift],
      [0.72 * weight + 28 * turn, 66 * lift + breath, 22 * turn + 5 * load],
    ],
    [
      [0.132 * lift - 0.074 * turn, 0.15 * turn + 0.022 * pulse, 0.092 * turn - 0.052 * load],
      [0.61 * weight + 22 * turn + 1.7 * pulse, 42 * lift + breath + 1.5 * pulse, 18 * load - 10 * turn],
    ],
  ][n];
  const prop = at(
    v,
    movement[0].map((x) => x * amount),
    vec(...movement[1]).multiplyScalar(amount),
  );
  const tap = Math.max(
    tick(f, 0.92, 1.08, 1.35),
    tick(f, 3.73, 3.95, 4.31),
    tick(f, 4.41, 4.57, 4.92),
    tick(f, 6.79, 6.97, 7.19),
  );
  const scroll = tick(f, 1.99, 2.62, 3.41),
    twist = tick(f, 1.86, 3.07, 4.45) - 0.72 * tick(f, 4.49, 5.47, 6.38);
  const slip = n === 0 ? tick(f, 0.17, 0.73, 1.59) + tick(f, 5.48, 6.17, 7.19) : 0;
  const peel = at(
    pt(493, 793, 338),
    [0, 0.159 * twist * amount, -0.043 * twist * amount],
    vec(-19 * slip + 4.5 * twist, 16 * slip, 3.7 * slip).multiplyScalar(amount),
  );
  const gesture = at(
    pt(458, 817, 355),
    [0.12 * scroll, -0.09 * scroll, 0.085 * (1 - tap)],
    vec(29 * scroll + 5.2 * seek, 27 * (1 - tap) + 64 * scroll, 2 * scroll - 6 * tap),
  );
  const grip = n === 0 ? prop.clone().multiply(peel) : n === 2 ? prop.clone().multiply(gesture) : prop;
  const arms = data.arms.map(({ a, b, c }, i) => {
    const A = pt(...a),
      B = pt(...b),
      C = pt(...c),
      hand = i === 0 ? grip : prop;
    const start = move(body, A),
      target = move(hand, C);
    const guide = B.clone().addScaledVector(delta(start, A), 0.43).addScaledVector(delta(target, C), 0.48);
    guide.y += 4.6 * load;
    const elbow = pairIK(start, target, guide, A.distanceTo(B), C.distanceTo(B));
    const upper = orient(A, B, start, elbow),
      fore = orient(B, C, elbow, target);
    return {
      upper,
      fore,
      hand,
      elbow,
      wrist: target,
      shoulder: start,
      gap: Math.max(move(upper, B).distanceTo(elbow), move(fore, C).distanceTo(target)),
    };
  });
  return {
    f,
    seek,
    look,
    lift,
    turn,
    breath,
    load,
    tap,
    scroll,
    twist,
    slip,
    body,
    face,
    prop,
    arms,
    hinge: move(prop, v),
    weight,
  };
}
