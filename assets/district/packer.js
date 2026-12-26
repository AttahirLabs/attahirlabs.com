import { facialRig } from './expression.js';
import * as T from '../commerce/vendor/three.module.min.js';
import { add, basic, vec, clamp, mix, step, std } from './kit.js';
import {
  position as pt,
  world,
  unit,
  loft,
  horizontal,
  align,
  pairIK,
  bone,
  part,
  bind,
  shadowMap,
  elliptical,
} from './anatomy.js';
import { restA, restB } from './gesture.js';

// Fitted solid sections, measured on the reference pose. Front UVs are calibrated to the warm desk light.
// Hidden parts of the shirt use a continuation of the cloth under the collar, wrists and cuff.
const torso = [
  [254, 1172, 1177, -178, 2],
  [265, 1119, 1218, -176, 28],
  [278, 1064, 1256, -173, 53],
  [296, 1024, 1302, -171, 75],
  [321, 1021, 1337, -165, 89],
  [356, 1034, 1345, -164, 94],
  [403, 1046, 1330, -163, 90],
  [445, 1046, 1323, -163, 95],
  [487, 1052, 1325, -166, 85],
  [513, 1061, 1321, -170, 87],
  [536, 1054, 1312, -169, 89],
  [558, 1048, 1307, -167, 87],
  [584, 1047, 1318, -174, 89],
  [615, 1041, 1318, -181, 90],
  [656, 1020, 1325, -183, 95],
  [700, 1011, 1334, -186, 103],
  [782, 1009, 1329, -196, 106],
  [820, 1021, 1321, -193, 97],
  [843, 1054, 1300, -197, 82],
];
const skull = [
  [88, 1191, 1206, -94, 6],
  [90, 1171, 1234, -94, 23],
  [105, 1147, 1271, -97, 50],
  [118, 1130, 1288, -100, 69],
  [137, 1116, 1303, -105, 83],
  [161, 1110, 1308, -108, 96],
  [184, 1101, 1306, -108, 100],
  [201, 1096, 1301, -105, 100],
  [214, 1103, 1298, -104, 97],
  [226, 1118, 1292, -104, 89],
  [241, 1119, 1280, -100, 83],
  [252, 1119, 1270, -96, 79],
  [262, 1120, 1262, -94, 75],
  [272, 1123, 1250, -94, 72],
  [283, 1125, 1244, -95, 69],
  [298, 1131, 1234, -90, 61],
  [312, 1138, 1219, -86, 50],
  [322, 1144, 1203, -82, 37],
  [332, 1150, 1185, -75, 22],
  [337, 1160, 1174, -66, 10],
  [338, 1167, 1170, -60, 1],
];
const bun = [
  [36, 1240, 1243, -131, 2],
  [42, 1219, 1268, -131, 25],
  [56, 1201, 1284, -131, 41],
  [76, 1193, 1297, -129, 51],
  [92, 1193, 1292, -130, 53],
  [107, 1205, 1286, -141, 52],
  [115, 1220, 1272, -142, 54],
  [127, 1243, 1252, -141, 11],
];
// Each cross section tours the upper arm, elbow, forearm and wrist. The sections turn with the limb.
const sleeveA = [
  [1053, 286, 1074, 299, -160, 8],
  [1029, 292, 1074, 330, -147, 22],
  [1013, 310, 1061, 385, -138, 35],
  [996, 337, 1057, 423, -136, 44],
  [988, 360, 1052, 442, -129, 49],
  [980, 373, 1046, 454, -119, 50],
  [968, 391, 1036, 470, -116, 49],
  [952, 421, 1020, 479, -105, 48],
  [943, 429, 1017, 488, -100, 44],
  [938, 444, 1014, 496, -96, 46],
  [930, 454, 1007, 506, -90, 50],
  [918, 478, 1000, 512, -86, 49],
  [916, 497, 996, 524, -85, 47],
  [922, 515, 992, 531, -81, 42],
  [947, 529, 974, 541, -79, 20],
];
// The wrist, palm and three outer fingers share the forearm's actual rings.
// A single surface carries the shirt-light falloff through to the knuckles.
const palmA = [
  [930, 508, 951, 476, -58, 13],
  [931, 520, 963, 476, -53, 24],
  [940, 537, 980, 482, -41, 34],
  [952, 548, 987, 490, -34, 36],
  [966, 556, 998, 506, -25, 34],
  [974, 562, 1010, 522, -17, 29],
  [978, 570, 1023, 531, -10, 28],
  [980, 580, 1034, 535, -4, 30],
  [986, 590, 1043, 544, -2, 33],
  [995, 601, 1031, 562, 1, 31],
  [1003, 605, 1034, 571, 0, 27],
  [1011, 607, 1038, 581, 0, 21],
  [1023, 610, 1041, 593, 0, 17],
  [1033, 613, 1045, 604, 0, 13],
  [1040, 614, 1045, 610, 1, 6],
  [1043, 614, 1044, 613, 1, 0.5],
];
const sleeveB = [
  [1275, 292, 1297, 300, -166, 11],
  [1264, 324, 1330, 318, -169, 32],
  [1259, 365, 1354, 343, -165, 49],
  [1268, 400, 1363, 376, -154, 49],
  [1272, 428, 1370, 403, -143, 50],
  [1275, 452, 1374, 436, -134, 49],
  [1273, 482, 1368, 474, -122, 51],
  [1270, 500, 1366, 496, -115, 51],
  [1264, 510, 1375, 512, -101, 53],
  [1269, 525, 1377, 527, -93, 54],
  [1271, 537, 1371, 539, -85, 51],
  [1270, 549, 1374, 555, -83, 54],
  [1272, 554, 1367, 575, -82, 48],
  [1273, 558, 1359, 586, -82, 45],
  [1282, 563, 1343, 591, -78, 37],
  [1306, 579, 1324, 591, -75, 18],
];
const palmB = [
  [1350, 567, 1354, 597, -67, 20],
  [1339, 558, 1346, 607, -61, 26],
  [1324, 552, 1335, 614, -57, 32],
  [1304, 549, 1314, 618, -48, 36],
  [1280, 554, 1291, 621, -38, 35],
  [1250, 563, 1261, 622, -30, 32],
  [1213, 565, 1222, 618, -20, 29],
  [1194, 564, 1202, 617, -12, 28],
  [1180, 563, 1185, 621, -5, 28],
  [1167, 566, 1172, 631, 1, 30],
  [1151, 564, 1159, 639, 3, 32],
  [1138, 575, 1148, 639, 4, 30],
  [1124, 583, 1136, 640, 4, 27],
  [1111, 593, 1120, 637, 4, 25],
  [1103, 604, 1109, 637, 5, 20],
  [1097, 611, 1100, 633, 5, 15],
  [1093, 618, 1096, 631, 5, 7],
  [1092, 625, 1091, 626, 5, 0.5],
];
const headJoint = pt(1195, 284, -102),
  neck = pt(1185, 321, -145),
  spine = pt(1180, 643, -180);
const shoulderA = pt(1052, 322, -145),
  elbowA = pt(955, 488, -84),
  wristA = pt(993, 539, -10);
const shoulderB = pt(1311, 347, -153),
  elbowB = pt(1332, 567, -81),
  wristB = pt(1184, 591, -9);
const localZ = vec(0, 0, 1);
const copyMat = (map) => basic(map, { side: T.DoubleSide, vertexColors: true });
const square = (x) => x * x;
const round = (x, y, cx, cy, sx, sy) => Math.exp(-square((x - cx) / sx) - square((y - cy) / sy));
function fitShirt(pt) {
  let { x, y } = pt;
  if (y < 323 && x > 1090 && x < 1286) {
    // Continue the left and right panels toward the high rear collar.
    const side = x > 1183;
    const offset = side ? x - 1183 : 1183 - x;
    if (offset < 54) {
      pt.U = side ? 1252 + (54 - offset) * 0.24 : 1106 - (54 - offset) * 0.23;
      pt.V = 321 + (y - 298) * 0.38;
      pt.light *= 0.76;
    } else if (y < 290 || (x > 1242 && x < 1260) || (x > 1104 && x < 1130)) {
      pt.U = side ? 1268 + (offset - 83) * 0.33 : 1105 - (offset - 83) * 0.32;
      pt.V = side ? 314 + (y - 290) * 0.48 : 296 + (y - 284) * 0.37;
    }
  }
  if (y > 543) {
    const a = clamp((y - 539) / 19);
    pt.V = mix(y, 539 - 12 * Math.sin((y - 556) * 0.042) - 0.17 * (y - 564), a);
    pt.U = Math.max(1065, Math.min(1260, x));
    pt.light *= 1 - 0.5 * step(539, 610, y);
  }
  if (x < 1071 && y < 434) pt.U = Math.max(1065, x);
  if (x < 1073 && y >= 434) {
    pt.U = Math.max(1067 + (1076 - x) * 0.16, pt.U);
    pt.light *= 0.84 - 0.38 * (1 - step(1037, 1068, x));
  }
  if (y > 628 && x < 1142) {
    pt.U = Math.max(1103, pt.U);
    pt.V = 492 + 0.13 * (y - 628);
    pt.light *= 0.62;
  }
  if (x > 1259 && y >= 368) pt.U = 1260 - (x - 1260) * 0.28;
  if (x > 1110 && x < 1258 && y >= 323 && y < 338 && pt.V < 345) {
    const left = x < 1176;
    if ((left && x > 1127 + (y - 292) * 0.63) || (!left && x < 1241 - (y - 292) * 1.18)) {
      pt.U = 1179 + 0.25 * (x - 1183);
      pt.V = 349 + 0.36 * (y - 314);
      pt.light *= 0.72;
    }
  }
  pt.z += 6 * round(x, y, 1160, 460, 90, 130);
}
function fitHead(p) {
  const { x, y } = p;
  const face = step(184, 238, y);
  p.z +=
    Math.max(0, p.sin) *
    face *
    (23 * round(x, y, 1158, 290, 16, 27) +
      8 * round(x, y, 1165, 311, 27, 14) +
      15 * round(x, y, 1159, 331, 27, 11) +
      6 * round(x, y, 1135, 278, 14, 21) +
      8 * round(x, y, 1213, 300, 24, 23) -
      5 * round(x, y, 1209, 274, 21, 11));
  p.light = 1 - 0.59 * (1 - step(-0.54, 0.22, p.sin));
}
function fitSkin(p, A, row) {
  const palm = step(A ? 4.1 : 6.2, A ? 7.7 : 8.5, row);
  const { x, y } = p;
  if (A) {
    const leftEdge = 944 + 37 * step(536, 562, y);
    const foreTop = 985 + (y - 499) * 0.724;
    p.U = mix(Math.min(foreTop, Math.max(x, leftEdge)), x, palm);
    p.V = Math.max(y, mix(486, x < 1026 ? 540 : 532, palm));
    p.V -= 6.6 * step(534, 557, y) * (1 - step(561, 579, y)) * (1 - step(974, 992, x));
    p.U = Math.max(p.U, 942 + 40 * step(536, 564, p.V));
  } else {
    const edge = 569 - 18 * step(1240, 1315, x) + 22 * step(1321, 1360, x);
    const handTop = 568 + 0.25 * Math.min(45, Math.max(1153 - x, 0));
    const foreY = Math.min(615 - 0.3 * Math.max(x - 1305, 0), Math.max(edge, y));
    // Keep the index shadow on the index. When it lifts, the middle finger
    // exposes fresh skin along the side.
    const nextFinger = 596.5 - 0.835 * (x - 1131);
    const pad = Math.max(0, nextFinger - y);
    p.V = mix(foreY, Math.max(y, handTop), palm) + pad * (1 - step(1132, 1148, x));
  }
  const curl = step(A ? 7.5 : 9, A ? 11 : 13, row);
  p.z += 4.2 * Math.sin(x * 0.341 + y * 0.148) * curl * Math.max(0, p.sin);
  p.light *= 1 - palm * 0.12 * (1 - step(0.05, 0.42, p.sin));
}

// Fingers have independent knuckles and middle joints. Bind the raised index
// to the pinch, keep neighbouring fingers slightly curled, then release in stages.
const indexLeft = [
  [1024, 540, 1036, 538, 15, 4],
  [1023, 544, 1041, 541, 18, 9],
  [1023, 552, 1046, 548, 21, 10.8],
  [1025, 560, 1049, 556, 21, 11.4],
  [1029, 570, 1051, 566, 20, 11.6],
  [1033, 581, 1053, 575, 19, 12],
  [1037, 590, 1056, 584, 18, 12],
  [1041, 599, 1058, 594, 18, 11],
  [1045, 608, 1059, 603, 17, 10],
  [1048, 615, 1059, 611, 15, 8],
  [1050, 619, 1058, 615, 15, 4],
  [1053, 621, 1056, 620, 14, 0.7],
];
const indexRight = [
  [1150, 571, 1156, 583, 20, 4],
  [1144, 565, 1154, 590, 21, 10],
  [1136, 565, 1145, 593, 22, 11.1],
  [1127, 570, 1134, 596, 21, 11.2],
  [1117, 579, 1122, 601, 20, 12],
  [1109, 588, 1114, 608, 19, 10],
  [1099, 598, 1107, 616, 18, 10],
  [1090, 605, 1097, 623, 18, 9],
  [1084, 612, 1091, 629, 17, 8],
  [1080, 617, 1086, 629, 16, 7],
  [1077, 621, 1082, 628, 15, 5],
  [1077, 623, 1078, 624, 15, 0.7],
];
function fingers(group, mat, side) {
  const A = side < 0;
  const axis = A ? vec(0.95, 0.28, 0).normalize() : vec(-0.58, -0.815, 0).normalize();
  const profile = A ? palmA : palmB;
  const rings = profile.length - 1;
  const surface = loft(profile, 40, 4, (p) => fitSkin(p, A, p.k * rings));
  const other = bind(group, surface, mat, (k, x, y) => {
    const row = k * rings;
    const wrist = step(A ? 3.7 : 5.1, A ? 7 : 9, row);
    const u = step(A ? 6.4 : 8.5, A ? 14 : 16, row);
    const edge = A ? step(1003, 1033, x) : 1 - step(619, 634, y);
    return [1 - wrist, wrist * (1 - u), wrist * u * (1 - edge), wrist * u * edge];
  });
  const index = bind(
    group,
    loft(A ? indexLeft : indexRight, 26, 4, (p) => {
      p.light = 0.74 + 0.26 * step(-0.16, 0.34, p.sin);
      p.z += 2 * step(0.3, 0.82, p.k) * Math.max(p.sin, 0);
      // Protect the side of the finger at the string.
      if (A && p.y >= 599) p.U = Math.min(1058, p.x);
      if (A && p.y < 546) p.V = Math.max(p.V, 538 + (p.x - 1025) * 0.44);
      if (!A && p.y < 577) p.V = Math.max(p.V, 570 + (1153 - p.x) * 0.239);
      if (!A && p.x < 1087) p.U = Math.max(1081, p.x);
    }),
    mat,
    (k) => {
      const bend = step(0.27, 0.57, k),
        tip = step(0.62, 0.87, k);
      return [1 - bend, bend - tip, tip];
    },
  );
  const root = A ? pt(1029, 545, 20) : pt(1146, 580, 20);
  const knuckle = A ? pt(1040, 578, 18) : pt(1114, 598, 18);
  const last = A ? pt(1050, 600, 17) : pt(1098, 613, 17);
  const outer = A ? pt(1003, 563, 15) : pt(1154, 603, 15);
  const around = (pivot, theta, vector = localZ) =>
    bone(pivot, new T.Quaternion().setFromAxisAngle(vector, theta), pivot);
  return (forearm, c, contact, bend) => {
    const f = 1 - contact;
    const soften = step(0.08, 1, f);
    // The pad stays fixed while loaded. Finger movement is concentrated in recovery.
    const open = c.clone().multiply(around(root, -side * 0.046 * soften));
    const middle = open.clone().multiply(around(knuckle, -side * 0.067 * soften));
    const distal = middle
      .clone()
      .multiply(around(last, -side * 0.066 * soften))
      .multiply(around(last, 0.161 * soften, axis));
    index(open, middle, distal);
    const sweep = side * (0.088 * f + 0.033 * bend);
    const pinky = c
      .clone()
      .multiply(around(outer, sweep))
      .multiply(around(outer, -0.102 * f - 0.041 * bend, axis));
    const ring = c
      .clone()
      .multiply(around(outer, 0.395 * sweep))
      .multiply(around(outer, -0.044 * f, axis));
    other(forearm, c, pinky, ring);
    return (A ? restA : restB).clone().applyMatrix4(distal);
  };
}

function makeBody(scene, map) {
  const group = new T.Group();
  group.position.set(0, 18, -232);
  group.scale.setScalar(unit);
  scene.add(group);
  const skin = copyMat(map),
    shirt = copyMat(map);
  const billow = bind(group, loft(horizontal(torso), 50, 4, fitShirt), shirt, (k, x, y) => {
    const weight = step(305, 718, y);
    return [weight, 1 - weight];
  });
  const nape = part(
    group,
    loft(
      horizontal([
        [258, 1154, 1221, -139, 23],
        [282, 1143, 1235, -138, 48],
        [325, 1149, 1235, -132, 46],
        [354, 1156, 1215, -141, 35],
        [404, 1165, 1176, -150, 10],
      ]),
      28,
      3,
      (p) => {
        p.U = 1189 + 0.36 * (p.x - 1185);
        p.V = 355 + 0.19 * (p.y - 305);
        p.light *= 0.64;
      },
    ),
    skin,
  );
  const head = facialRig(group, loft(horizontal(skull), 128, 7, fitHead), skin);
  const bunPart = part(group, loft(horizontal(bun), 42, 4), skin);
  // Loose twisted strands are actual tubes which lift away from the silhouette.
  const hairs = new T.Group();
  group.add(hairs);
  hairs.matrixAutoUpdate = false;
  const strandColors = [0x351f1a, 0x643921, 0x925229, 0x4b2816, 0xb26733];
  for (let i = 0; i < 16; i++) {
    const ij = i % 4,
      sgn = i % 2 === 1 ? 1 : -1,
      high = i >= 9;
    let points = high
      ? [
          [1242 + sgn * 30, 73, -95],
          [1242 + sgn * (38 + ij * 5), 57 + ij, -102],
          [1241 + sgn * (26 + ij * 8), 36 + ij * 6, -126],
          [1242 + sgn * 9, 30 + ij * 4, -135],
          [1246 - sgn * 23, 48 + ij * 4, -91],
        ]
      : sgn < 0
        ? [
            [1137, 155, -80],
            [1111, 184 + ij * 3, -74],
            [1096 - ij * 3, 212 + ij * 2, -74],
            [1092 + ij * 5, 236, -80],
            [1106 - ij, 249 + ij * 3, -80],
            [1104 + ij, 261 + ij * 2, -94],
          ]
        : [
            [1277, 167, -65],
            [1293 + ij * 5, 188, -70],
            [1302 + ij * 4, 211, -81],
            [1292 + ij * 2, 244, -81],
            [1290 + ij * 4, 259, -95],
            [1277 + ij * 2, 278, -108],
          ];
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => pt(x, y, z + ij * 2)));
    add(
      hairs,
      new T.TubeGeometry(path, 23, 0.39 + ij * 0.074, 5, false),
      basic(null, { color: strandColors[i % 5] }),
    );
  }
  const upperA = bind(
    group,
    loft(sleeveA, 34, 5, (p) => {
      const u = step(0.525, 0.78, p.k);
      p.U = mix(p.U, 973 + (p.x - 957) * 0.59, u);
      p.V = mix(p.V, 446 + (p.y - 490) * 0.244, u);
      p.light *= 1 - 0.44 * u;
    }),
    shirt,
    (k) => {
      const b = step(0.027, 0.33, k),
        d = step(0.58, 0.86, k) * 0.34;
      return [1 - b, b - d, d];
    },
  );
  const upperB = bind(
    group,
    loft(sleeveB, 40, 4, (p) => {
      const u = step(0.57, 0.84, p.k);
      p.U = mix(p.U, 1327 + (p.x - 1327) * 0.68, u);
      p.V = mix(p.V, 518 + (p.y - 550) * 0.22, u);
      p.light *= 1 - 0.29 * u;
    }),
    shirt,
    (k) => {
      const b = step(0.025, 0.34, k),
        d = step(0.6, 0.87, k) * 0.32;
      return [1 - b, b - d, d];
    },
  );
  const palmA = fingers(group, skin, -1);
  const palmB = fingers(group, skin, 1);
  const thumbA = part(
    group,
    loft(
      horizontal([
        [545, 1030, 1034, 0, 4],
        [560, 1036, 1052, 3, 10],
        [571, 1038, 1059, 3, 10],
        [582, 1044, 1060, 4, 11],
        [591, 1048, 1061, 4, 9],
        [598, 1052, 1064, 4, 7],
        [604, 1055, 1065, 6, 6],
        [606, 1059, 1062, 6, 1],
      ]),
      24,
      4,
      (p) => {
        p.U = Math.min(1058.5, p.x);
        p.light *= 0.868;
      },
    ),
    skin,
  );
  const thumbB = part(
    group,
    loft(
      [
        [1143, 572, 1142, 590, -8, 9],
        [1124, 577, 1130, 599, -8, 11],
        [1111, 589, 1115, 600, -9, 11],
        [1098, 598, 1102, 613, 0, 8],
        [1091, 603, 1098, 616, 1, 7],
        [1088, 606, 1094, 616, 2, 5],
        [1087, 610, 1088, 612, 3, 1],
      ],
      20,
      4,
      (p) => {
        p.V = Math.max(572 + (1144 - p.x) * 0.76, p.V);
        p.light *= 0.82;
      },
    ),
    skin,
  );
  // soft shadows on the actual ribbing, following both wrists independently
  const shade = shadowMap();
  function shadow(w, h) {
    const mat = basic(shade, { transparent: true, depthWrite: false, opacity: 0.63 });
    const m = add(scene, new T.PlaneGeometry(w, h), mat);
    m.renderOrder = 1;
    return (end, free) => {
      const o = world(end);
      m.position.set(o.x + 0.56, -6.74 + 0.45 * clamp((end.y + 155) / 31), -231.972);
      const gap = clamp((end.y + 159) / 49);
      m.material.opacity = 0.75 - gap * 0.56;
      m.scale.x = 1 + gap * 0.17;
      m.visible = group.visible;
    };
  }
  const shadeA = shadow(16, 7.1),
    shadeB = shadow(20, 7.2);
  const rest = new T.Matrix4();
  const transform = (Q, pivot, centre) => bone(pivot, Q, centre);
  function driveArm(
    origin,
    elbow,
    wrist,
    pinch,
    requested,
    turn,
    shift,
    torso,
    arm,
    hand,
    thumb,
    side,
    contact,
  ) {
    const sh = origin.clone().applyMatrix4(torso);
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(0.055 * shift, 0.12 * side * shift, turn, 'ZXY'),
    );
    const dest = requested.clone(),
      w = wrist.clone().sub(pinch).applyQuaternion(rotation).add(dest);
    const pole = elbow.clone().add(vec((side === 1 ? 1 : -1) * Math.abs(turn) * 20, -3 * shift, -17 * shift));
    const e = pairIK(sh, w, pole, origin.distanceTo(elbow), elbow.distanceTo(wrist));
    const a = bone(origin, align(origin, elbow, sh, e), sh);
    const b = bone(elbow, align(elbow, wrist, e, w), e);
    const c = bone(pinch, rotation, dest);
    arm(torso, a, b);
    const pad = hand(b, c, contact, shift);
    const tip = side === 1 ? pt(1145, 580, -7) : pt(1034, 553, -4);
    const fold = new T.Quaternion().setFromAxisAngle(localZ, -side * (1 - contact) * 0.18);
    thumb(c.clone().multiply(bone(tip, fold, tip)));
    return [sh.distanceTo(e), e.distanceTo(w), pad.distanceTo(dest)];
  }
  const apply = (p, t, g) => {
    group.visible = p < 0.923;
    if (!group.visible) {
      shadeA(g.aHand, g.free);
      shadeB(g.bHand, g.free);
      return;
    }
    const pivot = spine.clone().add(vec(g.shift * 0.49, 0, 0));
    const chestQ = new T.Quaternion().setFromEuler(
      new T.Euler(
        0.018 * g.down + 0.009 * g.breath,
        0.027 * g.look - 0.025 * g.pull,
        -0.0027 * g.shift,
        'ZXY',
      ),
    );
    const chest = transform(chestQ, spine, pivot);
    chest.elements[13] += g.lean * 0.61;
    const headPivot = headJoint.clone().applyMatrix4(chest);
    headPivot.add(vec(3 * g.look, -5 * g.down + 1.7 * g.breath, 4 * g.down));
    const headQ = new T.Quaternion()
      .setFromEuler(
        new T.Euler(
          0.084 * g.down - 0.058 * g.pull + 0.011 * Math.cos(1.5 * t),
          0.152 * g.look + 0.027 * g.breath,
          g.headTilt,
          'ZXY',
        ),
      )
      .premultiply(chestQ);
    const skullM = transform(headQ, headJoint, headPivot);
    const bunAnchor = pt(1242, 103, -144),
      bunQ = new T.Quaternion().setFromAxisAngle(
        localZ,
        0.019 * Math.sin(t * 3.3) + 0.043 * (g.tension - g.pull),
      );
    billow(rest, chest);
    nape(chest);
    head(skullM, t, g);
    bunPart(skullM.clone().multiply(bone(bunAnchor, bunQ, bunAnchor)));
    hairs.matrix.copy(skullM);
    hairs.matrixWorldNeedsUpdate = true;
    const lengthsA = driveArm(
      shoulderA,
      elbowA,
      wristA,
      restA,
      g.aHand,
      g.reachA,
      g.pull + g.free * 0.4,
      chest,
      upperA,
      palmA,
      thumbA,
      -1,
      g.attach,
    );
    const lengthsB = driveArm(
      shoulderB,
      elbowB,
      wristB,
      restB,
      g.bHand,
      g.reachB,
      g.back + g.free * 0.4,
      chest,
      upperB,
      palmB,
      thumbB,
      1,
      g.attach,
    );
    shadeA(g.aHand, g.free);
    shadeB(g.bHand, g.free);
    return { lengthsA, lengthsB };
  };
  return apply;
}
export { makeBody };
