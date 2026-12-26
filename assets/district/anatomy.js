import * as T from '../commerce/vendor/three.module.min.js';
import { vec, add, clamp, step, mix } from './kit.js';
// World mm and UV reference. Each centimetre on the knitted jumper is about 6.9 image samples.
// Joint centres and surfaces are in the same right handed space as the bench.
// A single reference photograph provides the albedo on the camera-facing side of each solid.
export const unit = 0.145;
export const centre = vec(836, 470.5, 0);
export function position(x, y, z = 0) {
  const perspective = 1 - z / 1120;
  return vec(1060 + (x - 1060) * perspective - centre.x, centre.y - 580 - (y - 580) * perspective, z);
}
export function world(p) {
  return vec(p.x * unit, 18 + p.y * unit, -232 + p.z * unit);
}
export function local(p) {
  return vec(p.x / unit, (p.y - 18) / unit, (p.z + 232) / unit);
}
export function uvAt(x, y) {
  return [x / 1672, 1 - y / 941];
}
const up = vec(0, 1, 0),
  front = vec(0, 0, 1);
export function align(a, b, from, to) {
  return new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(), to.clone().sub(from).normalize());
}
export function bone(base, q, to) {
  return new T.Matrix4()
    .makeRotationFromQuaternion(q)
    .setPosition(to.clone().sub(base.clone().applyQuaternion(q)));
}
export function pairIK(base, end, pole, l1, l2) {
  const d = end.clone().sub(base),
    len = Math.max(0.001, d.length());
  d.divideScalar(len);
  const bend = pole.clone().sub(base);
  bend.addScaledVector(d, -d.dot(bend)).normalize();
  const a = (len * len + l1 * l1 - l2 * l2) / (2 * len);
  return base
    .clone()
    .addScaledVector(d, Math.min(a, l1))
    .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
}
// Rounded limb section curves, with local control over compression and shape at joints.
export function loft(rows, span = 32, steps = 3, adjust = null) {
  const pos = [],
    colors = [],
    uv = [],
    indices = [],
    weight = [],
    n = (rows.length - 1) * steps;
  for (let j = 0; j <= n; j++) {
    const k = Math.min(rows.length - 2, Math.floor(j / steps)),
      u = j / steps - k;
    const A = rows[Math.max(0, k - 1)],
      B = rows[k],
      C = rows[k + 1],
      D = rows[Math.min(rows.length - 1, k + 2)];
    const q = B.map(
      (b, i) =>
        b +
        0.5 * u * (C[i] - A[i] + u * (2 * A[i] - 5 * b + 4 * C[i] - D[i] + u * (3 * (b - C[i]) + D[i] - A[i]))),
    );
    const [x0, y0, x1, y1, z, r] = q;
    for (let i = 0; i < span; i++) {
      const theta = (i * Math.PI * 2) / span,
        c = Math.cos(theta),
        s = Math.sin(theta);
      let x = mix(x0, x1, 0.5 + c * 0.5),
        y = mix(y0, y1, 0.5 + c * 0.5),
        depth = z + s * r;
      const pt = {
        x,
        y,
        z: depth,
        U: x,
        V: y,
        k: j / n,
        cos: c,
        sin: s,
        light: (0.46 + 0.54 * step(-0.35, 0.48, s)) * (1 - 0.095 * c),
      };
      if (adjust) adjust(pt);
      const w = position(pt.x, pt.y, pt.z);
      weight.push([j / n, pt.x, pt.y, pt.z]);
      pos.push(w.x, w.y, w.z);
      uv.push(...uvAt(pt.U, pt.V));
      colors.push(pt.light, pt.light, pt.light);
      if (j < n) {
        const a = j * span + i,
          b = j * span + ((i + 1) % span);
        indices.push(a, b, a + span, a + span, b, b + span);
      }
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return { mesh, weight };
}
export function horizontal(rows) {
  return rows.map(([y, l, r, z, d]) => [l, y, r, y, z, d]);
}
export function part(group, geometry, material) {
  const m = add(group, geometry.mesh, material);
  m.matrixAutoUpdate = false;
  return function pose(matrix) {
    m.matrix.copy(matrix);
    m.matrixWorldNeedsUpdate = true;
  };
}
// Linear blend skinning around actual joint axes. Radii and lengths are defined in the rest pose.
export function bind(group, geometry, mat, weights) {
  const mesh = add(group, geometry.mesh, mat);
  const joints = geometry.weight.map(([k, x, y, z]) => weights(k, x, y, z));
  const positions = geometry.mesh.getAttribute('position');
  const rest = positions.array.slice();
  positions.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const base = vec(),
    point = vec(),
    temp = vec();
  return (...transforms) => {
    for (let j = 0; j < joints.length; j++) {
      base.fromArray(rest, 3 * j);
      point.set(0, 0, 0);
      for (let i = 0; i < joints[j].length; i++) {
        const w = joints[j][i];
        if (w > 0) point.addScaledVector(temp.copy(base).applyMatrix4(transforms[i]), w);
      }
      positions.setXYZ(j, point.x, point.y, point.z);
    }
    positions.needsUpdate = true;
  };
}
// Narrow rigid solids for the articulated assistant. A tube can taper and slope without its foot sliding.
export function tapered(rings, side = 14) {
  const verts = rings.map(([y, r]) => new T.Vector2(r, y));
  return new T.LatheGeometry(verts, side);
}
export function shadowMap(size = 96) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const fall = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.5);
  fall.addColorStop(0, 'rgba(19,5,0,.99)');
  fall.addColorStop(0.32, 'rgba(22,6,0,.69)');
  fall.addColorStop(0.63, 'rgba(30,9,0,.24)');
  fall.addColorStop(1, 'rgba(38,12,0,0)');
  g.fillStyle = fall;
  g.fillRect(0, 0, size, size);
  const tx = new T.CanvasTexture(cv);
  tx.colorSpace = T.SRGBColorSpace;
  return tx;
}
export function elliptical(parent, material, x, y, z, rx, ry, rz, segments = 20) {
  const m = add(parent, new T.SphereGeometry(1, segments, Math.ceil(segments * 0.67)), material, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
export function span(parent, material, r1, r2, side = 16) {
  const m = add(
    parent,
    tapered(
      [
        [-0.074, 0.01 * r1],
        [-0.045, 0.77 * r1],
        [0.04, r1],
        [0.175, 1.04 * r1],
        [0.75, r2 * 1.05],
        [0.956, r2],
        [1.044, 0.74 * r2],
        [1.071, 0.01 * r2],
      ],
      side,
    ),
    material,
  );
  const d = vec();
  return (a, b) => {
    d.copy(b).sub(a);
    m.position.copy(a);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(up, d.normalize());
    return m;
  };
}
// A flexible, tapered braided cord whose ends share transforms with the fingers and the tag.
export function strand(parent, material, radius = 0.16, length = 32, sides = 7) {
  const geo = new T.BufferGeometry();
  const verts = new T.BufferAttribute(new Float32Array((length + 1) * sides * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const normals = new T.BufferAttribute(new Float32Array(verts.count * 3), 3).setUsage(T.DynamicDrawUsage);
  const uv = [],
    idx = [];
  for (let i = 0; i <= length; i++)
    for (let j = 0; j < sides; j++) {
      uv.push(j / (sides - 1), i / length);
      if (i < length) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        idx.push(a, b, a + sides, a + sides, b, b + sides);
      }
    }
  geo.setAttribute('position', verts);
  geo.setAttribute('normal', normals);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = add(parent, geo, material);
  mesh.frustumCulled = false;
  const bezier = new T.CatmullRomCurve3(),
    pts = Array.from({ length: length + 1 }, () => vec()),
    u = vec(),
    v = vec(),
    t = vec(),
    n = vec();
  return (points) => {
    bezier.points = points;
    for (let i = 0; i <= length; i++) bezier.getPoint(i / length, pts[i]);
    for (let i = 0; i <= length; i++) {
      t.copy(pts[Math.min(i + 1, length)])
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (!i) u.crossVectors(Math.abs(t.z) > 0.93 ? up : front, t).normalize();
      v.crossVectors(t, u).normalize();
      u.crossVectors(v, t).normalize();
      for (let k = 0; k < sides; k++) {
        const a = (2 * Math.PI * k) / sides,
          j = i * sides + k;
        n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
        const r = radius * (1 + 0.045 * Math.sin(i * 2.5 + 3 * a));
        verts.setXYZ(j, pts[i].x + n.x * r, pts[i].y + n.y * r, pts[i].z + n.z * r);
        normals.setXYZ(j, n.x, n.y, n.z);
      }
    }
    verts.needsUpdate = normals.needsUpdate = true;
  };
}
