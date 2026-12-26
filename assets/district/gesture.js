// Keyed in fractions of a second. The sampler is pure, so a suspended tab needs no physics catch-up.
// The second hand holds the tie against the collar while the first pulls the loose end.
import * as T from '../commerce/vendor/three.module.min.js';
import { vec, step } from './kit.js';
import { position as xyz, world } from './anatomy.js';
import { spline } from './journey.js';
export const restA = xyz(1057, 616, 15),
  restB = xyz(1079, 626, 16);
export const knot0 = vec(33.53, -5.59, -231.21);
const turn = (t) =>
  spline(t, [
    [0, 0.8],
    [0.65, 0.66],
    [1.46, 0.08],
    [2.04, -0.35],
    [2.65, -0.15],
    [3.57, 0.11],
    [4.14, -0.2],
    [5.05, -0.52],
    [5.68, -0.11],
    [6.63, 0.29],
    [7.15, -0.25],
    [7.55, -0.16],
    [8.86, 0.43],
    [9.7, 0.8],
    [10, 0.8],
  ]);
const dip = (t) =>
  spline(t, [
    [0, -0.68],
    [0.47, -0.56],
    [1.54, 0.35],
    [2.14, 0.84],
    [2.72, 0.25],
    [3.54, 0.42],
    [4.6, 0.94],
    [5.36, 0.09],
    [6.24, 0.2],
    [6.93, 0.76],
    [7.5, 0.33],
    [8.51, -0.34],
    [9.75, -0.68],
    [10, -0.68],
  ]);
// A brief preload and two distinct pulls followed by a press and release.
const draw = (t) =>
  spline(t, [
    [0, 0],
    [1.6, 0],
    [1.96, 0.08],
    [2.46, 0.4],
    [2.64, 0.43],
    [3.22, 0.05],
    [3.6, 0.02],
    [4.42, 0.51],
    [4.83, 0.68],
    [5.46, 0.22],
    [5.99, 0.045],
    [6.32, 0.1],
    [6.95, 0.83],
    [7.135, 1],
    [7.42, 0.6],
    [7.86, 0],
    [10, 0],
  ]);
const resist = (t) =>
  spline(t, [
    [0, 0],
    [1, 0],
    [2.1, 0.33],
    [2.64, 0.47],
    [3.68, 0.085],
    [4.46, 0.58],
    [4.95, 0.48],
    [5.44, 0.18],
    [6.52, 0.16],
    [7.22, 0.97],
    [7.52, 0.21],
    [7.99, 0.04],
    [8.32, 0],
    [10, 0],
  ]);
const grip = (t) =>
  spline(t, [
    [0, 0],
    [0.4, 0],
    [1.07, 0.19],
    [1.68, 1],
    [7.61, 1],
    [8.08, 0.41],
    [8.45, 0],
    [10, 0],
  ]);
const lateral = (t) =>
  spline(t, [
    [0, -66],
    [0.62, -48],
    [1.26, -15],
    [1.69, 1],
    [2.17, -6],
    [2.78, -5],
    [3.38, 4],
    [4, -3],
    [4.92, -10],
    [5.66, 1],
    [6.24, 7],
    [7, -1],
    [7.55, -6],
    [7.9, -9],
    [8.52, -41],
    [9.47, -69],
    [10, -66],
  ]);
const float = (t) =>
  spline(t, [
    [0, 19],
    [0.43, 37],
    [0.96, 47],
    [1.46, 14],
    [1.73, 0],
    [2.21, 6],
    [3.06, 4],
    [3.39, -1],
    [4.27, 4],
    [5.43, 9],
    [5.94, 3],
    [6.26, -2],
    [7.35, 6],
    [7.96, 2],
    [8.53, 27],
    [9.02, 30],
    [9.74, 17],
    [10, 19],
  ]);
const wrap = (v, n) => ((v % n) + n) % n;
const impulse = (t, start, w, k) => (t < start ? 0 : Math.sin((t - start) * w) * Math.exp(-(t - start) * k));
export function poseFor(p, t) {
  const phase = wrap(t - 4.48, 10),
    f = phase;
  const free = 1 - grip(f),
    pull = draw(f),
    back = resist(f),
    look = turn(f),
    down = dip(f);
  const hold = 1 - step(0.687, 0.77, p),
    release = 1 - hold;
  const aHand = restA.clone(),
    bHand = restB.clone();
  const ease = step(0, 1, free);
  const retract = step(7.9, 9.38, f) * (1 - step(9.38, 10, f));
  const pinchA = vec(
    lateral(f) - 32 * pull,
    float(f) + 46 * pull,
    6 * pull + 5 * free + 3.8 * Math.sin(f * 1.9) * grip(f),
  );
  const pinchB = vec(
    7 * back + 75 * free + 12 * retract + 4 * Math.sin(3 * f) * grip(f),
    -3 * back + 12 * free + 6 * retract + 2.75 * Math.cos(f * 2.7) * grip(f),
    4 * free - 2 * back,
  );
  aHand.add(pinchA);
  bHand.add(pinchB);
  aHand.lerp(restA.clone().add(vec(-86, 42, -8)), release);
  bHand.lerp(restB.clone().add(vec(103, 19, -2)), release);
  const breath = 0.55 * Math.sin(1.61 * t + 0.2) + 0.3 * Math.sin(2.25 * t + 2.1);
  const lag = wrap(f - 0.17, 10);
  const tension = draw(lag),
    anchor = resist(lag);
  const snap = impulse(f, 7.135, 14, 3.3) + 0.35 * impulse(f, 4.83, 15, 4) + 0.24 * impulse(f, 2.64, 16, 4);
  const turnTag = hold * (0.11 * pull + 0.04 * back - 0.08 * tension - 0.1 * snap);
  const knot = knot0
    .clone()
    .add(
      vec(
        (0.73 * anchor - 0.83 * pull - 0.22 * snap) * hold,
        (0.45 * pull + 0.17 * back - 0.105 * snap) * hold,
        (0.15 * pull + 0.14 * back) * hold,
      ),
    );
  const twist = -0.108 + turnTag + 0.08 * step(0.73, 0.9, p);
  const roty = -0.066 * (1 - step(0.74, 0.87, p)) + 0.067 * (pull - tension) * hold;
  const rotx = (0.085 * pull - 0.038 * snap) * hold;
  const lift = (0.54 * pull + 0.147 * back + 0.103 * snap) * hold;
  const tagPosition = vec(
    30.17 + hold * (0.71 * turnTag * 5.85 - 0.65 * pull + 0.3 * back - 0.47 * snap),
    -14.24 + lift,
    -231 + hold * (0.225 * pull + 0.15 * back),
  );
  const tagRotation = new T.Euler(rotx, roty, twist);
  const tagPoint = (x, y, z) => vec(x, y, z).applyEuler(tagRotation).add(tagPosition);
  // Blended control points stay inside the pads even during the fast draw.
  const knitA = knot.clone().add(vec(-1.6, 0.29, 0.045));
  const knitB = knot.clone().add(vec(1.63, -0.18, 0.043));
  const attach = step(0.32, 0.89, 1 - free) * hold;
  const endA = knitA.lerp(world(aHand).add(vec(-0.16, 0.16, 0)), attach);
  const endB = knitB.lerp(world(bHand).add(vec(0.22, 0.015, 0)), attach);
  return {
    f,
    down,
    look,
    pull,
    back,
    breath,
    snap,
    free,
    ease,
    attach,
    hold,
    release,
    tension,
    tagPosition,
    tagRotation,
    tagPoint,
    knot,
    endA,
    endB,
    aHand,
    bHand,
    shift: 7.2 * turn(wrap(f - 0.24, 10)) + 3 * Math.sin(t * 1.24 + 0.33) - 6.2 * tension,
    lean: 7 * dip(wrap(f - 0.27, 10)) - 1.8 * breath - 6 * anchor,
    headTilt: 0.083 * look + 0.045 * down + 0.019 * Math.sin(t * 2.31),
    reachA: 0.089 * pull - 0.082 * ease - 0.034 * look,
    reachB: -0.087 * back + 0.17 * ease + 0.042 * look,
  };
}
