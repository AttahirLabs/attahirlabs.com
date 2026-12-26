// Small expression shapes are bound to the front vertices. The eyelid follows
// the eye below it. A glance starts before the head turns toward the work.
import * as T from '../commerce/vendor/three.module.min.js';
import { step, vec, clamp, add, mix } from './kit.js';
import { spline } from './journey.js';
import { part } from './anatomy.js';

const square = (x) => x * x;
const oval = (x, y, a, b, w, h) => Math.exp(-square((x - a) / w) - square((y - b) / h));
const eyes = [
  { x: 1133.5, w: 22.4, outer: 255.2, inner: 265.6, rise: 4.15, high: 3.36, brow: 253.8 },
  { x: 1192, w: 30, outer: 276.6, inner: 278.3, rise: 6.3, high: 3.98, brow: 269.3 },
];
const arc = (e, u) => mix(e.outer, e.inner, u) + 4 * e.rise * u * (1 - u);
const mask = (u) => (u <= 0 || u >= 1 ? 0 : Math.pow(Math.sin(Math.PI * u), 0.83));

const glance = (f) =>
  spline(f, [
    [0, -0.66],
    [0.48, -0.67],
    [0.615, 0.36],
    [1.13, 0.32],
    [1.27, 0.03],
    [1.67, 0.02],
    [1.85, -0.34],
    [2.4, -0.28],
    [2.52, 0.56],
    [3.07, 0.53],
    [3.25, 0.14],
    [3.82, 0.12],
    [4.015, -0.5],
    [4.69, -0.46],
    [4.85, 0.15],
    [5.6, 0.14],
    [5.73, 0.56],
    [6.22, 0.57],
    [6.34, 0.07],
    [6.82, 0.05],
    [6.965, -0.45],
    [7.31, -0.38],
    [7.43, 0.12],
    [8.05, 0.15],
    [8.22, 0.59],
    [9.12, 0.65],
    [9.3, -0.67],
    [10, -0.66],
  ]);
function blink(time, offset) {
  const t = (((time - offset) % 13.69) + 13.69) % 13.69;
  const at = (a, k = 1) => step(a, a + 0.072 * k, t) * (1 - step(a + 0.091 * k, a + 0.222 * k, t));
  return Math.max(at(0.82), at(4.96, 0.91), at(7.73), at(10.435, 0.94));
}
export function performanceAt(time, g) {
  const seek = glance(g.f);
  const glanceUp = clamp(0.5 - 0.43 * g.down + 0.23 * g.look);
  const effort = step(0.41, 0.95, g.pull);
  const openness = 0.69 + 0.33 * glanceUp - 0.15 * effort;
  return {
    eyeL: openness * (1 - blink(time, 0)),
    eyeR: openness * (1 - blink(time, 0.006)),
    seek,
    glanceUp,
    effort,
    cheek: 0.31 * g.breath + 0.38 * g.look + 0.65 * step(0.49, 1, g.release) + 0.82 * g.snap,
    brow: 0.35 * g.look + 0.67 * glanceUp - 0.52 * effort + 0.17 * Math.cos(time * 3.3),
  };
}

// Evaluate the exact front triangle on the skull at a reference sample.
// The eye segments can share these barycentric weights over every head pose.
function surface(mesh) {
  const idx = mesh.index,
    uv = mesh.attributes.uv;
  const tris = [];
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.array[i],
      b = idx.array[i + 1],
      c = idx.array[i + 2];
    if (a % 128 >= 64) continue;
    const [x0, y0, x1, y1, x2, y2] = [a, b, c].flatMap((k) => [uv.getX(k) * 1672, (1 - uv.getY(k)) * 941]);
    if (Math.min(y0, y1, y2) > 290 || Math.max(y0, y1, y2) < 245) continue;
    const det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(det) < 0.000001) continue;
    tris.push({ a, b, c, x0, y0, x1, y1, x2, y2, det });
  }
  return (x, y) => {
    for (const { a, b, c, x0, y0, x1, y1, x2, y2, det } of tris) {
      const u = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / det;
      const v = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / det;
      if (u >= -0.0001 && v >= -0.0001 && u + v <= 1.0001) return { a, b, c, u, v };
    }
    throw Error('Eye outside skull ' + x + ' ' + y);
  };
}

function cornea(group, eye, at, coords, index) {
  const geo = new T.BufferGeometry(),
    uv = [],
    faces = [],
    refs = [];
  const rows = 4,
    n = 32;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      x = eye.x + eye.w * u,
      y = arc(eye, u),
      ref = at(x, y);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      uv.push(u, v);
      refs.push({ u, v, ref });
      const a = i * (rows + 1) + j;
      if (i < n && j < rows) faces.push(a, a + rows + 1, a + 1, a + 1, a + rows + 1, a + rows + 2);
    }
  }
  const vertices = new T.BufferAttribute(new Float32Array(refs.length * 3), 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', vertices);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  const uniforms = { iris: { value: 0.48 }, aspect: { value: eye.w / eye.high }, height: { value: 1 } };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `varying vec2 c;
      void main(){ c=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 c;
   uniform float iris,aspect,height;
   void main(){
     vec2 eye=vec2((c.x-iris)*aspect,(c.y-.83)*height);
     float d=length(eye);
     vec3 ink=vec3(.010,.003,.0017);
     vec3 sclera=vec3(.117,.054,.031)*(.54+.37*c.y);
     vec3 brown=mix(vec3(.054,.019,.007),ink,1.-smoothstep(.29,.68,d));
     vec3 pigment=mix(brown,sclera,smoothstep(1.23,1.48,d));
     float pin=1.-smoothstep(.055,.21,length(eye-vec2(-.46,-.32)));
     pigment+=pin*vec3(.145,.082,.028);
     pigment=mix(ink,pigment,smoothstep(.21,.41,c.y));
     gl_FragColor=vec4(pigment,1.);
     #include <colorspace_fragment>
   }`,
  });
  const m = add(group, geo, mat);
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  const a = vec(),
    b = vec(),
    c = vec();
  return (skull, openness, actor) => {
    m.visible = openness > 0.04;
    if (!m.visible) return;
    m.matrix.copy(skull);
    m.matrixWorldNeedsUpdate = true;
    uniforms.iris.value = 0.474 + actor.seek * 0.102 + (index === 0 ? 0.037 : -0.018);
    uniforms.height.value = openness;
    for (let i = 0; i < refs.length; i++) {
      const { u, v, ref } = refs[i];
      a.fromBufferAttribute(coords, ref.a).multiplyScalar(ref.u);
      b.fromBufferAttribute(coords, ref.b).multiplyScalar(ref.v);
      c.fromBufferAttribute(coords, ref.c).multiplyScalar(1 - ref.u - ref.v);
      a.add(b).add(c);
      const m = mask(u);
      a.z += 0.69 + 1.21 * m * Math.sin(Math.PI * v) + v * 1.2;
      a.y -= v * (0.32 + eye.high * openness) * m;
      vertices.setXYZ(i, a.x, a.y, a.z);
    }
    vertices.needsUpdate = true;
  };
}
export function facialRig(group, skull, material) {
  const { mesh, weight } = skull;
  const head = part(group, skull, material);
  const coords = mesh.attributes.position;
  const neutral = coords.array.slice();
  coords.setUsage(T.DynamicDrawUsage);
  const at = surface(mesh);
  const sockets = eyes.map((eye, i) => cornea(group, eye, at, coords, i));
  const samples = [];
  for (let i = 0; i < weight.length; i++) {
    const [, x, y, z] = weight[i];
    if (i % 128 >= 64 || y < 214 || y > 332 || x < 1120 || x > 1242) continue;
    const id = x > 1171 ? 1 : 0,
      eye = eyes[id],
      u = (x - eye.x) / eye.w;
    const lid = mask(u) * Math.exp(-square((y - arc(eye, u)) / 5.25));
    const brow = oval(x, y, eye.x + 0.53 * eye.w, eye.brow, id ? 19 : 15, 6.8);
    const left = oval(x, y, 1147, 311, 9, 7.1),
      right = oval(x, y, 1181, 322, 11, 7.5);
    const cheek = oval(x, y, eye.x + 0.53 * eye.w, id ? 298 : 276, 17, 10.6);
    if (Math.max(lid, brow, left, right, cheek) < 0.001) continue;
    samples.push({ i, lid: lid * eye.high, brow, id, left, right, cheek });
  }
  return (skullMatrix, t, g) => {
    const a = performanceAt(t, g);
    for (const { i, lid, brow, id, left, right, cheek } of samples) {
      const openness = id ? a.eyeR : a.eyeL;
      const lift = openness * lid;
      const smile = (left + right) * a.cheek;
      coords.setXYZ(
        i,
        neutral[i * 3] + 0.69 * (right - left) * a.cheek,
        neutral[i * 3 + 1] +
          lift +
          2.17 * brow * (a.brow - 0.14 + (id ? 1 : -1) * a.seek * 0.28) +
          1.46 * smile +
          0.92 * cheek * (a.cheek - 0.35 * openness),
        neutral[i * 3 + 2] + 0.24 * lift + 0.86 * cheek * a.cheek + smile * 0.53,
      );
    }
    coords.needsUpdate = true;
    head(skullMatrix);
    sockets[0](skullMatrix, a.eyeL, a);
    sockets[1](skullMatrix, a.eyeR, a);
  };
}
