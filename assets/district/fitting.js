// One metre for warehouse staff and one modelling unit per millimetre for the shops.
// Rounded cross sections with photographic surface coordinates in a 1024 x 1536 atlas.
// A section carries independent endpoints so elbows, wrists and collars can turn.
import * as T from '../commerce/vendor/three.module.min.js';
import { vec, add, basic, step, mix, clamp } from './kit.js';
import { part, bind, bone } from './anatomy.js';

export const turn = (a, b, c) => new T.Quaternion().setFromEuler(new T.Euler(a, b, c, 'YXZ'));
export const still = new T.Matrix4();
export const at = (center, angles, shift = vec()) => bone(center, turn(...angles), center.clone().add(shift));
export const oval = (x, y, a, b, w, h) => Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2));
export const move = (matrix, v) => v.clone().applyMatrix4(matrix);
export const rows = (items) => items.map(([y, l, r, z, d]) => [l, y, r, y, z, d]);
export const front = (atlas, tint = 0xffffff) =>
  basic(atlas, { color: tint, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide });
export const lerpPt = (a, b, t) => a.clone().lerp(b, t);
export const delta = (a, b) => a.clone().sub(b);
export const axes =
  (ox, oy, unit = 1) =>
  (x, y, z = 0) =>
    vec((x - ox) * unit, (oy - y) * unit, z * unit);

// Fit a closed surface through either a set of body scans or a set of joint-space rings.
// The near half has a broad, softly rounded profile. Darker return faces close the volume.
export function volume(points, point, alter = null, n = 36, steps = 3) {
  const samples = [],
    pos = [],
    tex = [],
    light = [],
    ix = [];
  const N = (points.length - 1) * steps;
  for (let j = 0; j <= N; j++) {
    const i = Math.min(points.length - 2, Math.floor(j / steps)),
      a = j / steps - i;
    const A = points[Math.max(0, i - 1)],
      B = points[i],
      C = points[i + 1],
      D = points[Math.min(points.length - 1, i + 2)];
    const q = B.map(
      (v, s) =>
        v +
        0.5 *
          a *
          (C[s] - A[s] + a * (2 * A[s] - 5 * v + 4 * C[s] - D[s] + a * (3 * (v - C[s]) + D[s] - A[s]))),
    );
    for (let k = 0; k < n; k++) {
      const o = (2 * Math.PI * k) / n,
        c = Math.cos(o),
        s = Math.sin(o),
        u = 0.5 - 0.5 * c;
      const x = mix(q[0], q[2], u),
        y = mix(q[1], q[3], u);
      const p = {
        x,
        y,
        z: q[4] + s * q[5],
        U: x,
        V: y,
        light: 0.46 + 0.54 * step(-0.28, 0.29, s),
        u,
        s,
        c,
        line: i + a,
        q,
        t: j / N,
      };
      if (alter) alter(p);
      let e = point(p.x, p.y, p.z, p);
      pos.push(e.x, e.y, e.z);
      tex.push(p.U / 1024, 1 - p.V / 1536);
      samples.push([p.t, x, y, p.z, p.line, s, u]);
      light.push(p.light, p.light, p.light);
      const l = j * n + k,
        r = j * n + ((k + 1) % n);
      if (j < N) ix.push(l, l + n, r, l + n, r + n, r);
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
  mesh.setAttribute('color', new T.Float32BufferAttribute(light, 3));
  mesh.setIndex(ix);
  mesh.computeVertexNormals();
  return { mesh, weight: samples };
}
export function anchored(group, material, geometry) {
  const place = part(group, geometry, material);
  return (m) => place(m);
}
export function skinned(group, mat, shape, fn) {
  let i = 0;
  return bind(group, shape, mat, () => fn(...shape.weight[i++]));
}
// Joint alignment keeps a stable section under the sleeve. The twist is defined in object space.
export function orient(a, b, c, d, twist = 0) {
  const dir = delta(d, c).normalize(),
    q = new T.Quaternion().setFromUnitVectors(delta(b, a).normalize(), dir);
  if (twist) q.premultiply(new T.Quaternion().setFromAxisAngle(dir, twist));
  return bone(a, q, c);
}
export const segment = (parent, mat, point, spec, alter, n = 40, steps = 3) =>
  anchored(parent, mat, volume(spec, point, alter, n, steps));

export function blink(t, phase = 0) {
  let z = (t + phase + 33.36) % 11.12;
  const pulse = (a, w) => step(a, a + 0.073 * w, z) * (1 - step(a + 0.096 * w, a + 0.219 * w, z));
  return Math.max(pulse(0.56, 1), pulse(3.55, 0.9), pulse(7.14, 1.07), pulse(9.37, 1));
}
// Sub-pixel lid closure, eyes looking ahead of the action, cheek tension and a loose hairline.
// The vertices carry the expression. The UVs stay fixed to the skin except for the moving pupils.
export function face(group, material, pt, rings, features, fit = null) {
  const { eyes, nose, mouth, chin } = features;
  const shape = volume(
    rows(rings),
    pt,
    (p) => {
      if (fit) fit(p);
      const f = step(-0.03, 0.37, p.s);
      if (nose)
        p.z +=
          f *
          (nose[4] * oval(p.x, p.y, ...nose) +
            0.38 * nose[4] * oval(p.x, p.y, nose[0], nose[1] - nose[3], nose[2] * 0.7, nose[3] * 1.91));
      for (const [x, y, w] of eyes) p.z -= f * 0.56 * w * oval(p.x, p.y, x, y, w * 1.2, w * 0.66);
      if (mouth) p.z += f * mouth[2] * 0.32 * oval(p.x, p.y, mouth[0], mouth[1], mouth[2], mouth[2] * 0.53);
      if (chin) p.z += f * chin[4] * oval(p.x, p.y, ...chin);
    },
    160,
    7,
  );
  const head = anchored(group, material, shape),
    pos = shape.mesh.attributes.position,
    uv = shape.mesh.attributes.uv;
  const rest = pos.array.slice(),
    baseUV = uv.array.slice();
  // Follow the fitted local axes. The profile of the stockroom picker faces +X.
  const origin = pt(0, 0, 0),
    ux = pt(1, 0, 0).sub(origin),
    uy = origin.clone().sub(pt(0, 1, 0)),
    uz = pt(0, 0, 1).sub(origin);
  pos.setUsage(T.DynamicDrawUsage);
  uv.setUsage(T.DynamicDrawUsage);
  const factors = [];
  shape.weight.forEach(([, x, y, z, line, s], i) => {
    if (s <= 0) return;
    const a = eyes[0],
      b = eyes[1],
      eye = b && Math.abs(b[0] - x) < Math.abs(x - a[0]) ? b : a;
    const [cx, cy, w, h, fall = 0] = eye,
      u = (x - cx) / w,
      v = (y - cy - fall * u) / h;
    const blinkA = clamp(1 - u * u) ** 1.1,
      lid = Math.exp(-((v + 0.62) ** 2) * 0.58) * blinkA,
      iris = oval(u, v, 0, 0.21, 0.63, 0.76),
      fold = oval(u, v, 0, -0.55, 0.87, 1.36),
      brow = oval(u, v, 0, -4.8, 1.07, 1.55);
    const smile = mouth
      ? oval(x, y, mouth[0] - mouth[2], mouth[1], mouth[2] * 0.37, mouth[2] * 0.32) +
        oval(x, y, mouth[0] + mouth[2], mouth[1], mouth[2] * 0.37, mouth[2] * 0.32)
      : 0;
    const loose = step(eyes[0][1], rings[0][0], y);
    if (Math.max(lid, iris, fold, brow, smile, loose) < 0.003) return;
    factors.push({ i, h, lid, iris, fold, brow, smile, loose: h * loose * loose, side: eye === a ? -1 : 1 });
  });
  return (matrix, time, look, tension = 0) => {
    const left = blink(time),
      right = blink(time, 0.007),
      air = 0.35 * Math.sin(time * 4.1) + 0.13 * Math.sin(7.3 * time);
    for (const { i, h, lid, iris, fold, brow, smile, loose, side } of factors) {
      const closed = side < 0 ? left : right;
      const dx = loose * air * 0.46 + smile * side * tension * h * 0.27,
        dy =
          h *
          (smile * tension * 0.39 +
            brow * (0.31 * tension + 0.16 * side * look - 0.26 * closed) -
            0.83 * lid * closed),
        dz = 0.24 * h * lid * closed + loose * air * 0.33;
      pos.setXYZ(
        i,
        rest[i * 3] + dx * ux.x + dy * uy.x + dz * uz.x,
        rest[i * 3 + 1] + dx * ux.y + dy * uy.y + dz * uz.y,
        rest[i * 3 + 2] + dx * ux.z + dy * uy.z + dz * uz.z,
      );
      uv.setXY(
        i,
        baseUV[i * 2] - (0.55 * iris * h * look * (1 - closed)) / 1024,
        baseUV[i * 2 + 1] + (fold * closed * 0.62 * h) / 1536,
      );
    }
    pos.needsUpdate = uv.needsUpdate = true;
    head(matrix);
  };
}
