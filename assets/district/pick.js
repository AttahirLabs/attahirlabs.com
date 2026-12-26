// A small independent action at the far rack. The stock checker reaches for
// the near carton, checks its label, then sets it back on the shelf.
import * as T from '../commerce/vendor/three.module.min.js';
import { std, add, box, vec, step, basic } from './kit.js';
import { pairIK, shadowMap, bone } from './anatomy.js';
import { front, face, segment, orient, skinned, volume, rows, move } from './fitting.js';
import { spline } from './journey.js';
import { bakeSet } from './merge.js';
// Anatomy and the carton live in metres, prior to miniaturisation. Let the
// hips and chest follow the weight as the hands rotate the label into view.
const stockAnkle = (side) => vec(side * 0.135, 0.093, 0.106 * side);
export function checkPose(t) {
  const f = (((t - 2.5) % 9.2) + 9.2) % 9.2;
  const lean = spline(f, [
    [0, 0.01],
    [1.1, 0.2],
    [1.83, 0.39],
    [2.54, 0.18],
    [3.57, 0.015],
    [4.88, 0.047],
    [5.81, 0.08],
    [6.68, 0.36],
    [7.4, 0.33],
    [8.53, 0.03],
    [9.2, 0.01],
  ]);
  const reach = step(0.5, 1.89, f) * (1 - step(7.31, 8.41, f));
  const draw = step(2.03, 3.37, f) * (1 - step(5.64, 6.99, f));
  const lift = step(1.92, 2.45, f) * (1 - step(6.82, 7.2, f));
  const turn = step(2.82, 3.97, f) * (1 - step(5.12, 6.56, f));
  const weigh = spline(f, [
    [0, -0.1],
    [1.23, 0.6],
    [2.78, 0.37],
    [3.86, -0.73],
    [5.86, -0.16],
    [6.41, 0.47],
    [7.5, 0.3],
    [9.2, -0.1],
  ]);
  const hips = vec(0.042 * weigh, 0.891 - 0.077 * lean, 0.059 * lean);
  const turnToward = step(2.31, 3.2, f) * (1 - step(5.06, 6.03, f));
  const chest = new T.Quaternion().setFromEuler(
    new T.Euler(lean, -0.34 * turn + 0.103 * weigh, -0.044 * weigh, 'YXZ'),
  );
  const focus = new T.Euler(
    0.151 + 0.338 * turnToward + 0.27 * lean + 0.037 * Math.sin(2.76 * t),
    -0.438 * turnToward + (0.144 - 0.102 * turnToward) * Math.sin(t * 1.14),
    0.075 * weigh,
  );
  const parcel = vec(
    -0.132 * draw,
    1.29 + 0.044 * lift + 0.009 * turn * Math.sin(t * 4.34),
    0.699 - 0.228 * draw,
  );
  const tilt = new T.Quaternion().setFromEuler(new T.Euler(0.268 * turn, -0.419 * turn, 0.083 * turn));
  const sides = [-1, 1].map((i) => {
    const sock = stockAnkle(i);
    const hip = hips.clone().add(vec(i * 0.09, 0, 0));
    const knee = pairIK(hip, sock, hip.clone().add(vec(0.041 * i, -0.43, 0.72)), 0.413, 0.41);
    const shoulder = vec(i * 0.198, 0.442, 0)
      .applyQuaternion(chest)
      .add(hips);
    const corner = vec(i * 0.161, -0.043, -0.029)
      .applyQuaternion(tilt)
      .add(parcel);
    const wrist = vec(0.168 * i, 1.065 + 0.042 * i, 0.186 + 0.047 * i).lerp(corner, reach);
    // Reach around the two outside corners, clear the shelf, then close on the carton.
    const arc = 4 * reach * (1 - reach);
    wrist.x += 0.064 * arc * i;
    wrist.y += 0.094 * arc;
    const elbow = pairIK(shoulder, wrist, shoulder.clone().add(vec(i * 0.22, -0.51, -0.16)), 0.326, 0.319);
    const close = step(1.46, 1.908, f) * (1 - step(7.26, 7.8, f));
    const handTurn = new T.Quaternion()
      .setFromEuler(new T.Euler(0.05 + 0.12 * i, 0.075 * i, 0.1 * i))
      .slerp(tilt, step(0.08, 0.74, reach));
    const curl = new T.Quaternion()
      .setFromEuler(new T.Euler(0.27, -0.22 * i, -0.04 * i))
      .slerp(new T.Quaternion(), step(0.12, 0.77, reach));
    return { sock, hip, knee, shoulder, elbow, wrist, corner, handTurn, close, curl };
  });
  return { sides, chest, focus, hips, parcel, tilt, reach, draw, lift, turn, lean, weigh };
}

// Coordinates are relative to the palm heel. The four pads close gently on
// the side of the carton. The thumb rises ahead of the index as the arm lifts.
const fingers = [
  [0.02, 0.132, 0.01],
  [0.003, 0.142, 0.01],
  [-0.014, 0.134, 0.0094],
  [-0.029, 0.112, 0.008],
];
export function fingerPositions(limb, side) {
  const { wrist, handTurn, curl, close } = limb;
  const view = handTurn.clone().multiply(curl);
  return fingers.map(([y, length, radius]) => {
    const tip = vec(-0.007 * side, y, length - 0.006)
      .applyQuaternion(view)
      .add(wrist);
    tip.x += side * 0.008 * (1 - close);
    return { tip, radius };
  });
}
function handMesh(group, mat, side) {
  const pieces = [],
    base = vec();
  const cut = (sections, light = 1) => {
    const point = (u, v, d) => vec(side * d * 0.001, v * 0.001, u * 0.001);
    const g = volume(
      sections.map(([u, y, z, h, r]) => [u, y - h, u, y + h, z, r]),
      point,
      (p) => {
        const f = p.line / (sections.length - 1);
        p.U = 321 - p.x * 0.51 + p.u * 4;
        p.V = 496 - 0.22 * p.y + 3.7 * p.s;
        p.light = light * (0.72 + 0.28 * p.s) * (0.94 + 0.06 * Math.sin(14 * f));
      },
      16,
      2,
    );
    pieces.push(g);
  };
  cut([
    [-21, -1, 2, 12, 10],
    [1, -1, 4, 23, 17],
    [23, 1, 5, 31, 17],
    [50, 1, 4, 34, 16],
    [71, -1, 1, 33, 14],
    [84, -2, -1, 25, 9],
  ]);
  for (const [j, [y, length, radius]] of fingers.entries()) {
    const end = length * 1000,
      h = radius * 1000,
      v = y * 1000;
    cut(
      [
        [54, v, 6, 7, 7],
        [74, v, 2, h, h],
        [87, v + 1, 0, h * 0.98, h],
        [end - 20, v + 2, -3, h * 0.95, h * 0.86],
        [end - 9, v + 1, -6, h * 0.83, 8],
        [end - 3, v, -7, h * 0.6, 6],
        [end, v, -7, 1, 1],
      ],
      1.19 - 0.081 * j,
    );
  }
  cut(
    [
      [15, 14, 5, 10, 9],
      [27, 25, 4, 14, 13],
      [42, 35, 0, 14, 12],
      [56, 48, -3, 11, 11],
      [66, 55, -4, 10, 10],
      [73, 58, -6, 8, 8],
      [78, 59, -6, 1, 1],
    ],
    1.17,
  );
  const shape = { mesh: new T.BufferGeometry(), weight: [] },
    indices = [],
    coords = [],
    uv = [],
    colors = [];
  for (const g of pieces) {
    for (const i of g.mesh.index.array) indices.push(i + shape.weight.length);
    shape.weight.push(...g.weight);
    coords.push(...g.mesh.attributes.position.array);
    uv.push(...g.mesh.attributes.uv.array);
    colors.push(...g.mesh.attributes.color.array);
    g.mesh.dispose();
  }
  for (const [k, data, n] of [
    ['position', coords, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ]) {
    shape.mesh.setAttribute(k, new T.Float32BufferAttribute(data, n));
  }
  shape.mesh.setIndex(indices);
  const flex = skinned(group, mat, shape, (t, x) => {
    const a = step(37, 118, x);
    return [1 - a, a];
  });
  return ({ wrist, handTurn, close, curl }) => {
    const press = wrist.clone();
    press.x += side * 0.008 * (1 - close);
    flex(bone(base, handTurn, wrist), bone(base, handTurn.clone().multiply(curl), press));
  };
}
export function stockCheck(scene, back, atlas) {
  // Only the old figure's footprint needs the continuation of the upper and lower shelves.
  back.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
      float shelfArea=smoothstep(822.,849.,px.x)*(1.-smoothstep(905.,924.,px.x))*smoothstep(261.,283.,px.y)*(1.-smoothstep(481.,502.,px.y));
      vec3 aisle=texture2D(map, vec2((939.+(px.x-875.)*.66)/1672.,vMapUv.y)).rgb;
      float side=1.-smoothstep(838.,851.,px.x);
      vec3 carton=texture2D(map,vec2((812.+(px.x-844.)*.59)/1672.,vMapUv.y)).rgb;
      vec3 newAisle=mix(aisle,carton,side);
      diffuseColor.rgb=mix(diffuseColor.rgb,newAisle,shelfArea);
    `,
    );
  };
  const group = new T.Group();
  scene.add(group);
  group.scale.setScalar(40.3);
  group.position.set(-11.8, -14.9, -373.2);
  group.rotation.y = -1.965;
  const navy = std(0x182029),
    tan = std(0x8c582f),
    ivory = std(0xc1aa89),
    rubber = std(0x211d15);
  const pack = new T.Group();
  group.add(pack);
  box(pack, tan, 0, 0, 0, 0.294, 0.17, 0.212);
  box(pack, ivory, 0.146, 0.021, 0.001, 0.005, 0.083, 0.105);
  box(pack, ivory, 0, 0.086, 0, 0.041, 0.003, 0.213);
  box(pack, ivory, 0, 0.065, -0.107, 0.041, 0.046, 0.002);
  for (let j = 0; j < 7; j++) box(pack, navy, 0.15, 0.016, -0.029 + 0.01 * j, 0.002, 0.04, 0.004);
  box(pack, ivory, 0, 0.0868, 0.023, 0.101, 0.002, 0.079);
  for (let j = 0; j < 7; j++) box(pack, navy, -0.031 + j * 0.006, 0.088, 0.027, 0.003, 0.001, 0.026);
  bakeSet(pack);
  const limbs = [],
    cast = shadowMap();
  const contact = add(
    group,
    new T.PlaneGeometry(1.45, 0.317),
    basic(cast, { transparent: true, opacity: 0.74, depthWrite: false }),
    0.002,
    0.008,
    0.042,
  );
  contact.rotation.y = 1.965;
  const s = add(
    group,
    new T.PlaneGeometry(1.075, 0.86),
    basic(cast, { transparent: true, opacity: 0.78, depthWrite: false }),
    0,
    0.007,
    0.043,
  );
  s.rotation.x = -Math.PI * 0.5;

  const rack = new T.Group();
  group.add(rack);
  box(rack, tan, 0.04, 1.187, 0.89, 0.81, 0.036, 0.404);
  box(rack, navy, 0.04, 1.175, 0.658, 0.86, 0.045, 0.035);
  box(rack, ivory, -0.24, 1.176, 0.633, 0.135, 0.033, 0.009);
  const frame = std(0x69391f);
  box(rack, frame, 0.02, 1.151, 1.02, 0.86, 0.064, 0.424);
  for (let side of [-1, 1]) {
    box(rack, navy, side * 0.412, 1.12, 0.79, 0.053, 2.24, 0.055);
    box(rack, frame, side * 0.412, 0.14, 0.79, 0.088, 0.28, 0.093);
    for (let i = 0; i < 9; i++)
      box(rack, rubber, side * 0.435, 0.181 + 0.212 * i, 0.792, 0.009, 0.051, 0.016);
    box(rack, navy, side * 0.412, 0.028, 0.79, 0.121, 0.056, 0.136);
    const pad = add(
      group,
      new T.PlaneGeometry(0.523, 0.131),
      basic(cast, { transparent: true, depthWrite: false, opacity: 0.81 }),
      side * 0.412,
      0,
      0.785,
    );
    pad.rotation.y = 1.965;
  }
  for (const level of [0.12, 0.63, 1.171, 1.771]) {
    box(rack, navy, 0, level - 0.033, 0.92, 0.87, 0.041, 0.404);
    box(rack, ivory, 0.424, level - 0.01, 0.908, 0.016, 0.035, 0.071);
  }
  for (const y of [0.12, 0.63, 1.771]) {
    box(rack, frame, 0, y, 0.93, 0.835, 0.062, 0.391);
    for (let k = 0; k < 2; k++) {
      box(rack, tan, 0.34 * k - 0.177, y + 0.195, 1.01, 0.315, 0.32, 0.297);
      box(rack, ivory, 0.34 * k - 0.177, y + 0.254, 0.855, 0.042, 0.195, 0.02);
    }
  }
  bakeSet(rack);
  const cartonShadow = add(
    group,
    new T.PlaneGeometry(0.506, 0.312),
    basic(cast, { transparent: true, depthWrite: false, opacity: 0.86 }),
    0,
    1.2054,
    0.783,
  );
  cartonShadow.rotation.x = -Math.PI / 2;

  // The checker turns slightly away. Make the back of his vest continue around
  // both shoulders and keep his two feet on the floor during the weight shift.
  const mat = front(atlas, 0xd6c5b6);
  const pt = (x, y, d = 0) => vec(d / 860, (1504 - y) / 860, (560 - x) / 860);
  const base = pt(560, 739),
    crown = pt(514, 213, 5);
  const shirt = segment(
    group,
    mat,
    pt,
    rows([
      [223, 541, 607, 0, 47],
      [256, 527, 654, 0, 114],
      [300, 491, 681, 0, 177],
      [361, 463, 692, 0, 184],
      [440, 437, 693, 0, 190],
      [499, 423, 694, 0, 188],
      [578, 414, 694, 0, 197],
      [687, 406, 686, 0, 191],
      [718, 426, 663, 0, 177],
      [723, 506, 612, 0, 113],
      [725, 540, 563, 0, 13],
    ]),
    (p) => {
      // Continue the reflective bands and woven canvas across his back, away from the arm.
      const v = p.y,
        u = p.u,
        crease = Math.sin(u * 14 + 0.013 * v);
      if (v < 266) {
        p.U = 574 + 67 * u;
        p.V = 354 + 1.38 * (v - 216);
      } else if (v < 594) {
        const stripe = (v >= 299 && v < 329) || (v >= 470 && v < 509);
        p.U = stripe ? 626 + 60 * u : 621 + 63 * u;
        p.V =
          (stripe
            ? 519 + (v >= 470 ? v - 470 : v - 299) * 0.76
            : 561 + (0.5 - 0.5 * Math.cos((v - 267) * 0.052)) * 57) +
          2.5 * crease;
        p.light *= (1 - 0.14 * Math.pow(u, 3)) * (0.98 + 0.05 * crease + 0.023 * Math.cos(41 * u));
      } else {
        p.V = Math.min(709, 595 + (v - 594) * 0.92);
        p.U = 427 + 239 * u;
      }
      if (v > 382 && v < 669) p.light *= 0.925 + 0.075 * Math.cos(26 * u);
    },
    56,
    6,
  );
  const throat = segment(
    group,
    mat,
    pt,
    rows([
      [145, 501, 583, 0, 42],
      [194, 502, 593, 0, 72],
      [266, 514, 598, 0, 62],
      [296, 525, 594, 0, 25],
    ]),
    (p) => {
      p.U = 555 + 0.47 * (p.x - 549);
      p.V = 196 + 0.31 * (p.y - 211);
    },
  );
  const read = face(
    group,
    mat,
    pt,
    [
      [23, 490, 507, 0, 6],
      [36, 455, 541, 0, 61],
      [62, 426, 573, 0, 90],
      [103, 405, 596, 0, 97],
      [140, 423, 591, 0, 93],
      [172, 435, 590, 0, 86],
      [191, 435, 579, 0, 85],
      [207, 435, 563, 0, 79],
      [232, 451, 526, 0, 60],
      [251, 462, 501, 0, 33],
      [265, 476, 489, 0, 4],
    ],
    { eyes: [[455, 175, 12, 5, -1]], nose: [434, 189, 11, 15, 7], mouth: [468, 226, 10] },
    (p) => {
      // Keep the curls on the crown inside the hairline at the rear of the head.
      if (p.y < 115 && p.x > 510) p.U -= Math.min(20, (p.x - 510) * 0.24);
    },
  );
  const belt = segment(
    group,
    mat,
    pt,
    rows([
      [685, 449, 652, 0, 149],
      [726, 431, 668, 0, 162],
      [790, 447, 653, 0, 155],
      [865, 473, 638, 0, 119],
      [885, 501, 590, 0, 70],
    ]),
    (p) => {
      p.V = Math.max(733, p.V);
    },
  );
  for (const i of [-1, 1]) {
    const spt = (x, y, d) => vec(i * 0.09 + d / 860, (1504 - y) / 860, (560 - x) / 860 + i * 0.106);
    const rest = [spt(560, 739, 0), spt(538, 1114, 0), spt(560, 1424, 0)];
    const leg = skinned(
      group,
      mat,
      volume(
        rows([
          [713, 476, 669, 0, 77],
          [744, 484, 652, 0, 95],
          [817, 478, 645, 0, 94],
          [935, 477, 640, 0, 88],
          [1007, 491, 635, 0, 86],
          [1084, 494, 641, 0, 83],
          [1137, 503, 644, 0, 79],
          [1208, 507, 647, 0, 74],
          [1275, 513, 646, 0, 72],
          [1322, 513, 648, 0, 67],
          [1382, 518, 649, 0, 68],
          [1406, 525, 644, 0, 61],
        ]),
        spt,
        (p) => {
          p.V = Math.min(Math.max(p.V, 735), 1383);
          p.light *= i > 0 ? 1 : 0.69;
        },
        24,
        2,
      ),
      (t) => {
        const f = step(0.37, 0.68, t);
        return [1 - f, f];
      },
    );
    const shoe = segment(
      group,
      mat,
      spt,
      rows([
        [1369, 535, 624, 0, 46],
        [1407, 504, 647, 0, 70],
        [1436, 484, 652, 0, 76],
        [1461, 431, 655, 0, 73],
        [1487, 425, 643, 0, 70],
        [1498, 471, 631, 0, 52],
        [1503, 496, 595, 0, 35],
      ]),
      (p) => {
        p.light *= i > 0 ? 1 : 0.65;
      },
    );
    shoe(new T.Matrix4().makeTranslation(stockAnkle(i).x - i * 0.09, 0, 0));
    const spot = add(
      group,
      new T.PlaneGeometry(0.5, 0.128),
      basic(cast, { transparent: true, depthWrite: false, opacity: 0.93 }),
      stockAnkle(i).x,
      0,
      0.057 + i * 0.106,
    );
    spot.rotation.y = 1.965;
    const armPt = (x, y, d) => pt(x, y, d * i);
    const A = armPt(598, 355, 168),
      B = armPt(552, 561, 167),
      C = armPt(332, 506, 163);
    const mapped = (x, y, d, p) => {
      // Sleeve and forearm have different amounts of foreshortening in the portrait.
      const v = armPt(x, y, d),
        leg = p.q[4] < 0;
      const a = leg ? B : A,
        b = leg ? C : B,
        r = b.clone().sub(a),
        u = v.clone().sub(a).dot(r) / r.lengthSq();
      if (leg) v.x = (2 * i * 161) / 860 + v.x;
      return v.addScaledVector(r, u * ((leg ? 0.319 : 0.326) / r.length() - 1));
    };
    const sleeve = segment(
      group,
      mat,
      mapped,
      rows([
        [293, 581, 603, 166, 11],
        [317, 550, 645, 166, 48],
        [357, 539, 666, 166, 67],
        [426, 542, 659, 168, 65],
        [470, 541, 649, 168, 58],
        [511, 534, 630, 168, 52],
        [554, 515, 608, 168, 48],
        [585, 529, 594, 168, 38],
        [593, 556, 577, 168, 4],
      ]),
      null,
      20,
      3,
    );
    const arm = segment(
      group,
      mat,
      mapped,
      [
        [568, 508, 579, 589, -163, 32],
        [528, 508, 547, 589, -163, 45],
        [466, 516, 483, 578, -163, 42],
        [404, 508, 422, 559, -163, 36],
        [361, 495, 368, 545, -163, 28],
        [336, 484, 337, 534, -163, 22],
        [319, 481, 318, 526, -161, 20],
        [312, 496, 309, 516, -161, 10],
      ],
      null,
      32,
      4,
    );
    const grip = handMesh(group, mat, i);
    const E = B.clone().add(
      B.clone()
        .sub(A)
        .normalize()
        .multiplyScalar(0.326 - B.distanceTo(A)),
    );
    const W = C.clone().add(
      C.clone()
        .sub(B)
        .normalize()
        .multiplyScalar(0.319 - C.distanceTo(B)),
    );
    limbs.push((joints) => {
      const { hip, knee, sock, shoulder, elbow, wrist } = joints;
      grip(joints);
      leg(orient(rest[0], rest[1], hip, knee), orient(rest[1], rest[2], knee, sock));
      sleeve(orient(A, E, shoulder, elbow));
      arm(orient(B, W, elbow, wrist));
    });
  }
  return (p, t) => {
    group.visible = p < 0.923;
    if (!group.visible) return;
    const a = checkPose(t);
    const body = bone(base, a.chest, a.hips);
    shirt(body);
    throat(body);
    belt(new T.Matrix4().makeTranslation(...a.hips.clone().sub(base).toArray()));
    const focus = a.focus.clone();
    focus.x -= 0.218;
    read(
      bone(crown, new T.Quaternion().setFromEuler(focus), move(body, crown)),
      t + 1.74,
      a.turn,
      0.28 * a.turn,
    );
    cartonShadow.material.opacity = 0.86 * (1 - a.lift * 0.58) * (1 - a.draw);
    pack.position.copy(a.parcel);
    pack.quaternion.copy(a.tilt);
    for (let i = 0; i < 2; i++) limbs[i](a.sides[i]);
  };
}
