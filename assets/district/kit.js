import * as T from '../commerce/vendor/three.module.min.js';
export const clamp = (x) => Math.max(0, Math.min(1, x)),
  mix = (a, b, t) => a + (b - a) * t,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const vec = (x, y, z) => new T.Vector3(x, y, z);
let seed = 33;
export const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export function paint(w, h, fn, mask = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  fn(g, w, h);
  const map = new T.CanvasTexture(c);
  if (!mask) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function cut(w, h, paths) {
  return paint(
    w,
    h,
    (g, w, h) => {
      g.fillStyle = 'black';
      g.fillRect(0, 0, w, h);
      for (let d of paths) {
        g.fillStyle = d.startsWith('!') ? 'black' : 'white';
        g.fill(new Path2D(d.replace('!', '')), 'evenodd');
      }
    },
    true,
  );
}
export function add(where, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  where.add(o);
  o.position.set(x, y, z);
  return o;
}
const cube = new T.BoxGeometry(1, 1, 1);
export function box(where, mat, x, y, z, w, h, d) {
  const o = add(where, cube, mat, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function std(color, opts = {}) {
  return new T.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}
export const basic = (map, opts = {}) => new T.MeshBasicMaterial({ map, ...opts });
export function grain(g, w, h, n, k) {
  // Limit expensive canvas fill calls without changing downstream seeded placement.
  const stride = n > 30000 ? 5 : 2;
  for (let i = 0; i < n; i++) {
    if (i % stride) {
      for (let j = 0; j < 6; j++) rand();
      continue;
    }
    g.fillStyle = 'rgba(' + (rand() < 0.5 ? '52,20,4' : '255,251,244') + ',' + rand() * k + ')';
    g.fillRect(rand() * w, rand() * h, rand() * 2 + 0.4, rand() * 1.4 + 0.4);
  }
}
