// All of the static solids share a small palette. Bake each model matrix and
// bucket the triangle ranges by material. Preserve alpha sorting for decals.
import * as T from '../commerce/vendor/three.module.min.js';
export function bakeSet(parent, filter = () => true) {
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert();
  const bundles = new Map(),
    old = [];
  parent.traverse((m) => {
    if (!m.isMesh || !filter(m) || [].concat(m.material).some((a) => a.transparent)) return;
    const g = m.geometry,
      all = g.attributes;
    if (!all.normal || !all.uv || !all.position) return;
    const M = new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld),
      N = new T.Matrix3().getNormalMatrix(M);
    const apply = new T.Vector3();
    const parts = Array.isArray(m.material)
      ? g.groups
      : [{ materialIndex: 0, start: 0, count: g.index?.count ?? all.position.count }];
    for (const { materialIndex, start, count } of parts) {
      const mat = Array.isArray(m.material) ? m.material[materialIndex] : m.material;
      if (!bundles.has(mat)) bundles.set(mat, { verts: [], normals: [], uv: [], indices: [] });
      const { verts, normals, uv, indices } = bundles.get(mat);
      const cache = new Map();
      for (let u = start; u < start + count; u++) {
        const k = g.index?.getX(u) ?? u;
        if (!cache.has(k)) {
          cache.set(k, verts.length / 3);
          apply.fromBufferAttribute(all.position, k).applyMatrix4(M);
          verts.push(apply.x, apply.y, apply.z);
          apply.fromBufferAttribute(all.normal, k).applyNormalMatrix(N);
          normals.push(apply.x, apply.y, apply.z);
          uv.push(all.uv.getX(k), all.uv.getY(k));
        }
        indices.push(cache.get(k));
      }
    }
    old.push(m);
  });
  for (const o of old) o.removeFromParent();
  for (const [mat, { verts, normals, uv, indices }] of bundles) {
    const g = new T.BufferGeometry();
    for (const [key, field, n] of [
      ['position', verts, 3],
      ['normal', normals, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(field, n));
    g.setIndex(indices);
    g.computeBoundingSphere();
    parent.add(new T.Mesh(g, mat));
  }
}
