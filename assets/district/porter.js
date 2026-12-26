import * as T from '../commerce/vendor/three.module.min.js';
import { vec, add, basic, clamp, step, mix } from './kit.js';
import { shadowMap, pairIK, bone } from './anatomy.js';
import {
  front,
  axes,
  rows,
  face,
  volume,
  skinned,
  segment,
  at,
  orient,
  move,
  turn,
  delta,
  lerpPt,
} from './fitting.js';
import { walk } from './walk.js';

const ratio = 1.075;
export function walkAt(t) {
  let cycles = (t * ratio) / walk.time;
  const cycle = Math.floor(cycles),
    ph = (cycles - cycle) * (walk.poses.length - 1);
  const k = Math.min(walk.poses.length - 2, Math.floor(ph)),
    u = ph - k;
  const joints = {};
  walk.ids.forEach((s, j) => {
    const values = [0, 1, 2].map(
      (d) => mix(walk.poses[k][j * 3 + d], walk.poses[k + 1][j * 3 + d], u) / 1000,
    );
    joints[s] = vec(...values);
    joints[s].z += cycle * 1.3;
  });
  return joints;
}

// One stride every 2 steps. The planted reference is fixed in metres until toe-off.
// Rolling first about the heel and then the toe hinge avoids dragging the sole.
export function footPose(j, side, t) {
  const r = side === 'r';
  const f = (t * ratio) / walk.time - (r ? 0.5 : 0),
    lap = Math.floor(f),
    phase = (f - lap) * 40;
  const idx = '_' + side;
  const ankle = j['foot' + idx],
    ball = j['ball' + idx],
    tip = j['ball_leaf' + idx];
  const w = step(21, 26, phase) * (1 - step(35, 40, phase));
  const contact = phase > 33 ? phase - 40 : phase;
  const floorZ = 0.2664 + (lap + (phase > 33 ? 1 : 0)) * 1.3 + (r ? 0.65 : 0);
  const trackX = r ? -0.0895 : 0.0895;
  const slope = Math.max(-0.47, Math.min(1.14, Math.atan2(ankle.y - ball.y, ball.z - ankle.z) - 0.538));

  const pred = -0.457 * (1 - step(0, 5, contact)) + 0.425 * step(8, 20.3, contact);
  const pitch = mix(pred, slope, w);
  const toe = mix(
    Math.min(pitch, 0),
    Math.max(-0.49, Math.min(1.04, Math.atan2(ball.y - tip.y, tip.z - ball.z))),
    w,
  );
  const roll = Math.sin(pitch);
  const offset = mix(-0.051, 0.148, step(4.5, 8, contact));
  const z = mix(floorZ + offset * (1 - Math.cos(pitch)), ankle.z - Math.sin(pitch) * 0.103, w);
  const x = mix(trackX, ankle.x, w);
  const minY = Math.max(-0.051 * roll, 0.148 * roll, 0.148 * roll + 0.088 * Math.sin(toe));
  const lift = Math.max(0, ankle.y - 0.103 * Math.cos(pitch) - minY) * w;
  const y = minY + lift;
  const boot = vec(x, y, z);
  const joint = vec(x, y - 0.148 * roll, z + 0.148 * Math.cos(pitch));
  const sole = vec(x, y + 0.103 * Math.cos(pitch), z + 0.103 * roll);
  const heel = vec(x, y + 0.051 * roll, z - 0.051 * Math.cos(pitch));
  const toeTip = vec(x, joint.y - 0.088 * Math.sin(toe), joint.z + 0.088 * Math.cos(toe));
  return { boot, sole, heel, joint, toeTip, pitch, toe, phase, lift };
}

// A loaded walk in profile. Forward is -X and the hip nearest the viewer is +Z.
// Project the new tailoring onto the baked motion in metres. The original strides
// and the pivots under the leather soles are unchanged.
const pt = axes(528, 1530, 1 / 864);
const stage = (p) => vec(-p.z, p.y, p.x);
const belt = pt(532, 776),
  chest = pt(544, 396),
  neck = pt(515, 209, 1);
const parcel = pt(293, 603);
function fitArm(side) {
  const shoulder = pt(585, 364, side * 132),
    elbow = pt(595, 590, side * 162),
    wrist = pt(373, 673, side > 0 ? 181 : -137);
  const upper = shoulder.distanceTo(elbow),
    lower = elbow.distanceTo(wrist);
  return (coat, carry, pulse) => {
    // Solve both elbows from the moving shoulders to the grip on the rigid parcel.
    const A = move(coat, shoulder),
      B = move(carry, wrist);
    const E = pairIK(A, B, A.clone().add(vec(0.187, -0.22, 0.08 * side)), upper, lower);
    const sleeve = orient(shoulder, elbow, A, E, 0.023 * pulse * side);
    const fore = orient(elbow, wrist, E, B, -0.022 * pulse * side);
    const error = Math.max(move(fore, wrist).distanceTo(B), move(sleeve, elbow).distanceTo(E));
    return { sleeve, fore, A, B, E, error };
  };
}
const nearGrip = fitArm(1),
  farGrip = fitArm(-1);
export function porterPose(sec) {
  const t = sec - 4.16,
    j = walkAt(t),
    f = (t * 2 * Math.PI * ratio) / walk.time,
    pulse = Math.sin(f - 0.42);
  const gaze = Math.exp(-((t + 0.51) ** 2) / 0.1);
  const hips = stage(j.pelvis);
  const waist = at(belt, [0, -0.06 * Math.cos(f - 0.13), 0.023 * Math.sin(f + 0.14)], delta(hips, belt));
  const lift = lerpPt(stage(j.spine_02), stage(j.spine_03), 0.655);
  const pivot = lift.clone().add(vec(0.005, 0.084, 0.006 * pulse));
  const coat = at(
    chest,
    [-0.022 * pulse, 0.055 * Math.cos(f - 0.61), 0.026 * Math.cos(2 * f - 0.63) - 0.024],
    delta(pivot, chest),
  );
  const base = move(coat, neck);
  const skull = at(
    neck,
    [
      -0.023 * Math.sin(f + 0.35),
      -0.037 + 0.133 * Math.exp(-((t - 0.33) ** 2) / 0.14),
      0.172 * gaze + 0.022 * Math.cos(2 * f - 0.45) - 0.028,
    ],
    delta(base, neck).add(vec(-0.013 * Math.cos(f - 0.24), 0.011 * Math.sin(2 * f - 0.22), 0.003)),
  );
  const crate = pivot
    .clone()
    .add(delta(parcel, chest))
    .add(
      vec(
        -0.008 - 0.019 * gaze + 0.006 * Math.sin(2 * f - 0.73),
        -0.01 * Math.cos(2 * f - 0.3) + 0.012 * gaze,
        0.009 * pulse,
      ),
    );
  const carry = at(
    parcel,
    [0.033 * pulse, 0.046 * Math.cos(f - 0.52), 0.025 * Math.cos(2 * f - 0.87) + 0.053 * gaze],
    delta(crate, parcel),
  );
  const near = nearGrip(coat, carry, pulse),
    far = farGrip(coat, carry, pulse);
  const legs = ['l', 'r'].map((side) => {
    const contact = footPose(j, side, t),
      ankle = stage(contact.sole),
      hip = stage(j['thigh_' + side]);
    const knee = stage(j['calf_' + side]);
    // The hip, leg and boot share the actual ankle pivot on every frame.
    return { hip, knee, ankle, contact };
  });
  return {
    t,
    j,
    waist,
    coat,
    skull,
    carry,
    hips,
    crate,
    legs,
    pulse,
    gaze,
    ...near,
    far,
    error: Math.max(near.error, far.error),
  };
}
function trousers(group, mat, near) {
  const sign = near ? 1 : -1;
  // Both legs have independent stitching and folds. Fabric on the far leg
  // continues behind the near thigh, including when the knee passes the pocket.
  const scans = near
    ? [
        [742, 448, 646],
        [798, 416, 636],
        [868, 367, 594],
        [934, 350, 544],
        [993, 333, 505],
        [1023, 322, 487],
        [1051, 314, 476],
        [1088, 303, 452],
        [1120, 299, 431],
        [1149, 306, 417],
        [1181, 290, 405],
        [1204, 276, 396],
        [1241, 259, 378],
        [1284, 244, 357],
        [1325, 212, 339],
        [1360, 207, 317],
        [1398, 184, 293],
        [1436, 184, 279],
      ]
    : [
        [741, 493, 666],
        [798, 493, 663],
        [867, 500, 661],
        [920, 510, 677],
        [965, 523, 681],
        [1007, 546, 694],
        [1034, 560, 699],
        [1069, 580, 718],
        [1103, 600, 749],
        [1138, 623, 777],
        [1178, 657, 799],
        [1212, 682, 815],
        [1256, 707, 839],
        [1302, 736, 878],
        [1346, 760, 907],
        [1388, 789, 894],
      ];
  const r0 = near ? pt(539, 767, 79) : pt(566, 764, -78),
    r1 = near ? pt(384, 1099, 78) : pt(661, 1080, -77),
    r2 = near ? pt(237, 1412, 77) : pt(854, 1360, -79);
  const mapping = (x, y, z, p) => {
    const k = step(0.445, 0.555, p.t);
    const tangent = lerpPt(delta(r1, r0).normalize(), delta(r2, r1).normalize(), k);
    const ortho = vec(-tangent.y, tangent.x, 0).normalize();
    let v = lerpPt(r0, r1, Math.min(1, p.t * 2));
    if (p.t > 0.5) v = lerpPt(r1, r2, (p.t - 0.5) * 2);
    const radius = (p.q[5] / 864) * (0.65 + 0.35 * step(0, 0.19, p.t));
    // Extend the hems over each rotating ankle.
    if (p.t > 0.89) v.addScaledVector(tangent, 0.042 * step(0.89, 1, p.t));
    if (p.t < 0.1) v.addScaledVector(tangent, -0.011 * (1 - step(0, 0.1, p.t)));
    const pleat =
      (0.0016 + 0.0031 * Math.sin(y * 0.035)) *
      (1.15 + 0.4 * Math.sin(5 * p.u)) *
      Math.sin(y * 0.31 + p.u * 5);
    v.addScaledVector(ortho, -p.c * (radius + pleat));
    v.z += p.s * (radius * 0.85 + pleat);
    if (p.t < 0.15) v.z *= 0.84 + 0.16 * step(0, 0.15, p.t);
    return v;
  };
  const g = volume(
    scans.map(([y, l, r], i) => {
      const rad = i === 0 ? 72 : i === 1 ? 101 : i < 4 ? 100 : Math.max(56, (r - l) * 0.448);
      return [l, y, r, y, sign * 80, rad];
    }),
    mapping,
    (p) => {
      const { x, y } = p;
      if (!near && y < 961) {
        p.U = 552 + p.u * 82;
        p.V = 821 + p.t * 205;
      }
      if (y < 823) p.V = 822 + Math.abs(y - 822) * 0.22;
      if (y > 1360) p.V = 1360 - 0.44 * (y - 1360);
      if (!near && y > 1360) p.U = 794 + p.u * 45;
      if (near && y > 1360) p.U = 240 + p.u * 60;
      if (near && y > 1321 && y <= 1360) p.U = Math.max(x, 232);
      p.light *= near ? 1 : 0.69;
    },
    32,
    3,
  );
  const skin = skinned(group, mat, g, (t) => {
    const calf = step(0.386, 0.63, t);
    return [1 - calf, calf];
  });
  return ({ hip, knee, ankle }) => {
    skin(orient(r0, r1, hip, knee), orient(r1, r2, knee, ankle));
  };
}
function shoe(group, mat) {
  // Cross sections run down the welt from heel to toe. Texture the top and heel
  // from the lit shoe and let the toe hinge about the ball instead of the ankle.
  const sole = [
    [-0.051, 0.005, 0.066, 0.013, 277, 1514, 276, 1461],
    [-0.047, 0.0, 0.123, 0.04, 274, 1514, 272, 1430],
    [-0.026, 0.0, 0.162, 0.056, 258, 1516, 260, 1421],
    [0.001, 0.0, 0.168, 0.061, 234, 1512, 238, 1410],
    [0.029, 0.0, 0.158, 0.064, 216, 1509, 217, 1412],
    [0.048, 0.006, 0.14, 0.064, 201, 1500, 201, 1406],
    [0.084, 0.008, 0.111, 0.066, 175, 1498, 176, 1412],
    [0.115, 0.004, 0.096, 0.067, 151, 1495, 155, 1422],
    [0.148, 0.0, 0.089, 0.068, 129, 1488, 134, 1426],
    [0.186, 0.0, 0.083, 0.061, 100, 1475, 102, 1423],
    [0.219, 0.003, 0.065, 0.05, 73, 1456, 79, 1431],
    [0.235, 0.01, 0.046, 0.026, 60, 1451, 69, 1432],
    [0.236, 0.024, 0.026, 0.003, 60, 1449, 64, 1440],
  ];
  const scan = sole.map(([z, b, a, d, x, y, u, v]) => [x, y, u, v, z, d]);
  const sample = (x, y, z, p) => {
    const a = Math.min(sole.length - 2, Math.floor(p.line)),
      f = p.line - a;
    const edge = (i) => mix(sole[a][i], sole[a + 1][i], f);
    return vec(-edge(0), mix(edge(1), edge(2), p.u), p.s * edge(3));
  };
  const g = volume(scan, sample, null, 24, 3);
  const bend = skinned(group, mat, g, (t) => {
    const b = step(0.6, 0.735, t);
    return [1 - b, b];
  });
  return ({ contact: f }) => {
    bend(
      bone(vec(), turn(0, 0, f.pitch), stage(f.boot)),
      bone(vec(-0.148, 0, 0), turn(0, 0, f.toe), stage(f.joint)),
    );
  };
}
function pack(group, mat) {
  const w = 0.27,
    h = 0.173,
    d = 0.231;
  const panel = (corners, uv, level = 1) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        corners.flatMap((a) => a),
        3,
      ),
    );
    geo.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        uv.flatMap(([x, y]) => [x / 1024, 1 - y / 1536]),
        2,
      ),
    );
    geo.setAttribute('color', new T.Float32BufferAttribute(Array(12).fill(level), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return add(group, geo, mat);
  };
  const a = w / 2,
    b = h / 2,
    c = d / 2;
  const front = [
    [-a, b, c],
    [a, b, c],
    [a, -b, c],
    [-a, -b, c],
  ];
  const back = front.map(([x, y, z]) => [x, y, -z]);
  const ends = [
    [213, 534],
    [408, 545],
    [400, 674],
    [207, 673],
  ];
  panel(front, ends);
  panel(back, ends, 0.8);
  for (const [i, j, uv, k] of [
    [
      0,
      1,
      [
        [194, 527],
        [380, 537],
        [405, 543],
        [213, 533],
      ],
      1.07,
    ],
    [
      3,
      2,
      [
        [211, 565],
        [401, 580],
        [402, 596],
        [211, 589],
      ],
      0.47,
    ],
    [
      0,
      3,
      [
        [189, 528],
        [178, 661],
        [208, 672],
        [214, 534],
      ],
      1,
    ],
    [
      1,
      2,
      [
        [333, 555],
        [326, 662],
        [231, 662],
        [235, 548],
      ],
      0.76,
    ],
  ])
    panel([back[i], back[j], front[j], front[i]], uv, k);
}
export function crossing(scene, map) {
  const actor = new T.Group();
  scene.add(actor);
  actor.scale.setScalar(94);
  actor.position.set(0, -129.98, -89.4);
  const mat = front(map),
    fabric = front(map);
  const suit = volume(
    rows([
      [212, 523, 581, 0, 42],
      [241, 487, 609, 0, 90],
      [283, 459, 639, 0, 125],
      [354, 437, 662, 0, 144],
      [427, 417, 672, 0, 145],
      [531, 402, 684, 0, 148],
      [554, 401, 687, 0, 148],
      [575, 401, 688, 0, 148],
      [598, 397, 690, 0, 148],
      [623, 396, 693, 0, 145],
      [643, 394, 693, 0, 145],
      [682, 387, 692, 0, 147],
      [706, 387, 693, 0, 152],
      [766, 389, 698, 0, 191],
      [786, 390, 688, 0, 182],
      [797, 410, 677, 0, 174],
      [806, 480, 630, 0, 161],
      [810, 511, 611, 0, 42],
    ]),
    pt,
    (p) => {
      if (p.x > 497 && p.y > 308 && p.y < 648) {
        const k = step(497, 548, p.x) * step(308, 373, p.y);
        p.U = mix(p.x, 468 + (p.x - 497) * 0.15, k);
        p.light *= 1 - 0.22 * k;
      }
      if (p.y > 531 && p.y < 699) {
        const fold = Math.sin(p.u * 13),
          stripe = p.y < 588;
        p.V = (stripe ? 552 + (p.y - 531) * 0.57 : 697 + 0.46 * (p.y - 588)) + fold * 2.7;
        p.U = stripe ? 429 + p.u * 103 : 423 + p.u * 192;
        p.light *= (1 - 0.22 * p.u) * (1 + 0.057 * fold - 0.045 * Math.cos(29 * p.u));
      }
      if (p.y >= 693 && p.y < 721) p.V = 714;
      if (p.y > 772) p.V = 771 - 0.51 * (p.y - 772);
    },
    44,
    4,
  );
  const uniform = skinned(actor, mat, suit, (t, x, y) => {
    let q = step(424, 765, y);
    return [1 - q, q];
  });
  const seat = segment(
    actor,
    mat,
    pt,
    rows([
      [736, 446, 622, 0, 69],
      [771, 408, 644, 0, 106],
      [808, 405, 653, 0, 113],
      [851, 398, 638, 0, 120],
      [888, 418, 595, 0, 106],
      [910, 463, 552, 0, 62],
      [918, 515, 520, 0, 2],
    ]),
    (p) => {
      p.V = Math.max(814, p.V);
      p.light *= 0.78;
    },
  );
  const collar = segment(
    actor,
    mat,
    pt,
    rows([
      [156, 508, 548, 0, 40],
      [199, 457, 560, 0, 75],
      [239, 459, 564, 0, 84],
      [277, 487, 549, 0, 52],
      [289, 521, 524, 0, 3],
    ]),
    (p) => {
      p.U = 505 + 0.59 * (p.x - 506);
      p.V = 201 + 0.38 * (p.y - 210);
      p.light *= 0.77;
    },
  );
  const facePose = face(
    actor,
    mat,
    pt,
    [
      [10, 455, 492, -4, 6],
      [29, 419, 528, -5, 71],
      [70, 386, 560, -6, 103],
      [106, 369, 570, -6, 109],
      [126, 374, 570, 0, 107],
      [156, 383, 566, 0, 100],
      [177, 377, 560, 0, 96],
      [192, 375, 548, 0, 96],
      [203, 388, 539, 0, 82],
      [223, 400, 498, 0, 65],
      [241, 408, 463, 0, 46],
      [251, 420, 445, 0, 20],
      [255, 429, 434, 0, 3],
    ],
    { eyes: [[406, 153, 12, 4, -1]], nose: [386, 183, 14, 16, 9], mouth: [407, 212, 16] },
  );
  const brim = segment(
    actor,
    mat,
    pt,
    rows([
      [82, 381, 411, 12, 9],
      [96, 344, 453, 12, 55],
      [105, 310, 465, 12, 81],
      [115, 303, 456, 12, 82],
      [126, 311, 406, 12, 76],
      [135, 316, 372, 11, 47],
      [146, 330, 358, 6, 5],
    ]),
  );
  const sleeve = skinned(
    actor,
    mat,
    volume(
      rows([
        [292, 576, 592, 138, 8],
        [311, 552, 632, 144, 44],
        [351, 524, 655, 157, 60],
        [398, 523, 661, 166, 68],
        [462, 531, 655, 176, 66],
        [511, 546, 660, 178, 62],
        [555, 549, 663, 177, 60],
        [595, 589, 646, 176, 37],
        [610, 620, 642, 176, 9],
      ]),
      pt,
      null,
      36,
      4,
    ),
    (t, x, y) => {
      const b = step(297, 425, y);
      return [1 - b, b];
    },
  );
  const arm = skinned(
    actor,
    mat,
    volume(
      [
        [555, 567, 637, 607, 175, 31],
        [530, 579, 634, 624, 174, 39],
        [494, 603, 579, 649, 174, 43],
        [461, 619, 515, 668, 178, 37],
        [426, 633, 458, 678, 180, 33],
        [395, 645, 412, 688, 184, 27],
        [365, 646, 380, 697, 184, 27],
        [348, 640, 356, 707, 184, 26],
        [311, 635, 326, 718, 182, 24],
        [283, 651, 291, 713, 178, 22],
        [264, 672, 258, 700, 170, 17],
        [238, 674, 229, 688, 159, 10],
        [210, 672, 205, 676, 140, 2],
      ],
      pt,
      (p) => {
        if (p.line > 7.1 && p.y < 672) p.V = 675 + p.u * 18;
      },
      32,
      4,
    ),
    (t, x, y, z, line) => {
      let b = step(4, 6, line),
        a = (1 - step(0, 1.9, line)) * 0.43;
      return [a, 1 - b - a, b];
    },
  );
  const thumb = segment(actor, mat, pt, [
    [378, 654, 363, 686, 181, 14],
    [343, 642, 335, 681, 199, 21],
    [314, 634, 303, 656, 197, 13],
    [292, 633, 288, 648, 197, 11],
    [269, 632, 265, 645, 190, 8],
    [264, 634, 264, 639, 187, 2],
  ]);
  const parcelNode = new T.Group();
  actor.add(parcelNode);
  pack(parcelNode, fabric);
  const cast = shadowMap();
  const spot = (w, d, o) => {
    const m = add(
      actor,
      new T.PlaneGeometry(w, d),
      basic(cast, { transparent: true, opacity: o, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const bodyShade = spot(0.92, 0.83, 0.72);
  const legs = [true, false].map((near) => ({
    leg: trousers(actor, mat, near),
    boot: shoe(actor, mat),
    spot: spot(0.5, 0.21, 0.91),
  }));
  const farUpper = skinned(
    actor,
    mat,
    volume(
      rows([
        [301, 573, 599, -137, 10],
        [362, 534, 650, -153, 62],
        [490, 545, 654, -168, 58],
        [591, 567, 638, -174, 33],
        [604, 595, 601, -175, 3],
      ]),
      pt,
    ),
    (t, x, y) => {
      const b = step(297, 425, y);
      return [1 - b, b];
    },
  );
  const farUnder = skinned(
    actor,
    mat,
    volume(
      [
        [554, 568, 635, 615, -166, 32],
        [495, 603, 557, 647, -156, 37],
        [408, 641, 449, 675, -145, 34],
        [363, 651, 380, 695, -137, 31],
        [335, 664, 341, 705, -127, 26],
        [251, 676, 264, 694, -111, 14],
        [221, 673, 225, 684, -98, 3],
      ],
      pt,
      (p) => {
        if (p.line > 4.5 && p.y < 672) p.V = 675 + p.u * 18;
      },
    ),
    (t, x, y, z, line) => {
      const b = step(2, 3.5, line),
        a = 0.43 * (1 - step(0, 1.5, line));
      return [a, 1 - b - a, b];
    },
  );
  return (p, sec) => {
    actor.visible = Math.abs(((sec - 4.16) * 1.3 * ratio) / walk.time) < 2.68 && p < 0.748;
    if (!actor.visible) return;
    const {
      waist,
      coat,
      skull,
      carry,
      sleeve: el,
      fore,
      far,
      hips,
      crate,
      A,
      B,
      E,
      legs: feet,
      gaze,
      error,
    } = porterPose(sec);
    uniform(coat, waist);
    seat(waist);
    collar(coat);
    brim(skull);
    facePose(skull, sec + 0.8, -gaze, 0.25 * gaze);
    sleeve(coat, el);
    arm(el, fore, carry);
    thumb(carry);
    farUpper(coat, far.sleeve);
    farUnder(far.sleeve, far.fore, carry);
    parcelNode.position.copy(crate);
    parcelNode.quaternion.setFromRotationMatrix(carry);
    bodyShade.position.set(hips.x - 0.061, 0.001, hips.z);
    const beam = Math.exp(-(((94 * hips.x + 43) / 93) ** 2));
    mat.color.setRGB(0.635 + 0.33 * beam, 0.604 + 0.25 * beam, 0.59 + 0.19 * beam);
    fabric.color.copy(mat.color);
    for (let k = 0; k < 2; k++) {
      legs[k].leg(feet[k]);
      legs[k].boot(feet[k]);
      const f = feet[k].contact,
        a = stage(f.sole),
        b = stage(f.joint),
        shadow = legs[k].spot;
      shadow.position.set((a.x + b.x) * 0.5, 0.002, a.z);
      shadow.material.opacity = 0.92 * (1 - clamp(f.lift / 0.145));
    }
    actor.updateMatrixWorld();
    return {
      origin: actor.position.toArray(),
      parcel: crate.clone().applyMatrix4(actor.matrixWorld).toArray(),
      gripError: error,
      contacts: globalThis.__MC_VERIFY__
        ? feet.map(({ contact }, i) => ({
            side: i ? 'r' : 'l',
            shoe: contact,
            arm: [A.distanceTo(E), B.distanceTo(E)],
          }))
        : null,
      j: hips.toArray(),
    };
  };
}
