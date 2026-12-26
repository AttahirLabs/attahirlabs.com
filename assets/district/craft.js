import * as T from '../commerce/vendor/three.module.min.js';
export const clamp = (x) => Math.max(0, Math.min(1, x)),
  mix = (a, b, t) => a + (b - a) * t,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const vec = (x, y, z) => new T.Vector3(x, y, z);
let seed = 33;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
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
function cartonTexture() {
  return paint(512, 448, (g, w, h) => {
    let l = g.createLinearGradient(0, 0, 15, h);
    l.addColorStop(0, '#cf9258');
    l.addColorStop(0.68, '#b47845');
    l.addColorStop(1, '#6f4126');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) {
      g.fillStyle = 'rgba(75,30,0,' + rand() * 0.06 + ')';
      g.fillRect(i, 0, 1, h);
    }
    g.fillStyle = '#dca366';
    g.fillRect(226, 0, 60, h * 0.28);
    g.fillRect(226, h * 0.8, 60, h * 0.2);
    g.fillStyle = '#efdfc5';
    g.fillRect(24, 62, 150, 94);
    g.fillStyle = '#45271b';
    for (let i = 35; i < 160; i += 4) g.fillRect(i, 81, 1 + rand() * 3, 38);
    g.fillRect(39, 128, 90, 5);
    g.fillRect(38, 71, 117, 4);
    for (let x of [460, 484]) {
      g.fillRect(x, 350, 4, 48);
      g.beginPath();
      g.moveTo(x - 7, 360);
      g.lineTo(x + 2, 342);
      g.lineTo(x + 11, 360);
      g.fill();
    }
    grain(g, w, h, 23000, 0.19);
    g.lineWidth = 6;
    g.strokeStyle = '#6d3d2066';
    g.strokeRect(0, 0, w, h);
  });
}
export function dock(scene) {
  const group = new T.Group();
  scene.add(group);
  const bronze = std(0x34251b, { metalness: 0.68 }),
    steel = std(0x282a28, { metalness: 0.47 }),
    oak = std(0x764833),
    black = std(0x151412);
  // The vestibule has its own geometry. The exterior opening lines up with the two tracks.
  for (const s of [-1, 1]) {
    const x = s * 163;
    box(group, steel, x, 1, -17, 10, 276, 34);
    box(group, bronze, x - s * 5, 1, -5, 3, 275, 4);
    box(group, black, x - s * 5, 1, -30, 2, 276, 3);
    box(group, steel, x, 1, -148, 11, 277, 236);
    for (let k = 0; k < 6; k++) box(group, bronze, x - s * 6, -107 + k * 43, -14, 1.5, 2, 3);
  }
  box(group, steel, 0, 134, -45, 340, 10, 90);
  // Recessed shelving and tracks flank the aisle.
  const iron = std(0x15191c, { metalness: 0.58 }),
    rail = std(0x773310, { metalness: 0.32 });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      let z = -38 - k * 62;
      box(group, iron, s * 147, 0, z, 5, 261, 6);
      box(group, bronze, s * 141, 0, z, 2, 260, 2);
      box(group, iron, s * 149, 0, z + 3, 15, 259, 1.25);
    }
    for (let j = 0; j < 4; j++) {
      box(group, rail, s * 142, -81 + j * 58, -143, 21, 6, 210);
      box(group, iron, s * 142, -85 + j * 58, -143, 24, 2, 210);
    }
  }
  box(group, oak, 0, -144, -5, 335, 8, 11);
  box(group, bronze, 0, -138, -6, 325, 9, 15);
  box(group, steel, 0, -132, -5, 327, 5, 9);
  for (let j = 0; j < 5; j++) box(group, iron, 0, 136, -9 - j * 16, 311, 8, 3);

  // A complete ceiling connects the return above the door to the distant rafters.
  box(group, black, 0, 130, -245, 420, 9, 496);
  for (let z = -115; z > -394; z -= 80) {
    box(group, steel, 0, 120, z, 358, 10, 6);
    box(group, bronze, 0, 114, z, 355, 2, 12);
    for (let x of [-86, 86]) {
      box(group, black, x, 111, z, 62, 7, 10);
      box(group, basic(null, { color: 0xffd598 }), x, 107, z, 55, 1.4, 8);
    }
  }
  const floor = paint(1024, 512, (g, w, h) => {
    const l = g.createRadialGradient(w * 0.48, h * 0.6, 12, w * 0.48, h * 0.6, w * 0.19);
    l.addColorStop(0, '#bb8045');
    l.addColorStop(0.45, '#76513f');
    l.addColorStop(0.9, '#30211a');
    l.addColorStop(1, '#160f0a');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 45000, 0.18);
    const light = g.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, '#2a090000');
    light.addColorStop(0.55, '#280a0000');
    light.addColorStop(0.96, '#edb579c5');
    light.addColorStop(1, '#efbf8c');
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f8a752';
    g.fillRect(69, 0, 8, h);
    g.fillRect(w - 77, 0, 8, h);
    g.fillStyle = '#140f0c65';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, 250, w, 1);
    g.fillRect(w / 2, 0, 2, h);
  });
  let slab = add(group, new T.PlaneGeometry(900, 510), std(0xa48c7a, { map: floor }), 0, -130, -255);
  slab.rotation.x = -Math.PI / 2;
  const carton = cartonTexture(),
    lid = std(0x986336),
    tape = std(0xb67d46, { roughness: 0.45, metalness: 0.25 });
  const gradient = paint(128, 256, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#93643e');
    l.addColorStop(0.14, '#ad7746');
    l.addColorStop(0.79, '#92582a');
    l.addColorStop(1, '#4d2b15');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 6000, 0.14);
  });
  const plain = std(0x816e5d, { map: gradient }),
    kraft = std(0x79604e, { map: carton });
  const cargo = [0x785640, 0x926748, 0x846747, 0x563421].map((color) => std(color, { map: carton }));
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++) {
        const h = 24 + rand() * 24;
        const z = -69 - 62 * k;
        const tint = cargo[(j + k + (s + 1)) % 4];
        const o = box(
          group,
          [tint, plain, lid, black, plain, plain],
          s * 144,
          -78 + j * 58 + h / 2,
          z,
          22,
          h,
          42 + rand() * 12,
        );
        o.rotation.y = rand() * 0.075 - 0.037;
      }
  // Shadows under the bench and at the foot of the pallets.
  const contact = paint(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(64, 64, 18, 64, 64, 64);
    r.addColorStop(0, '#160902f2');
    r.addColorStop(0.64, '#1c0f0890');
    r.addColorStop(1, '#17080100');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });
  const shadeMat = basic(contact, { transparent: true, depthWrite: false });
  add(group, new T.PlaneGeometry(355, 210), shadeMat, 0, -129.83, -229).rotation.x = -Math.PI / 2;
  for (const [x, z, w, n] of [
    [-117, -51, 47, 2],
    [119, -48, 45, 2],
    [113, -120, 40, 4],
    [-114, -141, 45, 3],
    [-88, -192, 42, 2],
    [105, -188, 45, 3],
  ]) {
    add(group, new T.PlaneGeometry(w * 1.93, w * 1.48), shadeMat, x, -129.87, z).rotation.x = -Math.PI / 2;
    for (const u of [-0.36, 0, 0.36]) box(group, oak, x + u * w, -127.5, z, w * 0.09, 5, w * 0.87);
    for (let j = 0; j < 6; j++)
      box(group, oak, x, -124.1, z + (0.35 - 0.14 * j) * w, 1.07 * w, 1.8, w * 0.12);
    let y = -123.2;
    for (let i = 0; i < n; i++) {
      const h = w * (0.58 + rand() * 0.28),
        b = w * (1 - i * 0.055),
        d = w * 0.785;
      let g = new T.Group();
      group.add(g);
      g.position.set(x, y + h / 2, z);
      g.rotation.y = rand() * 0.22 - 0.11;
      const front = rand() < 0.4 ? plain : cargo[Math.floor(rand() * 4)];
      box(g, [plain, plain, lid, black, front, kraft], 0, 0, 0, b, h, d);
      box(g, tape, 0, h / 2 + 0.03, 0, b * 0.12, 0.08, d);
      box(g, bronze, 0, h / 2 + 0.08, 0, 0.25, 0.04, d);
      y += h;
    }
  }
  // Under-bench structure continues past the projected timber lip.
  box(group, oak, 0, -53.1, -251, 230, 5, 35);
  for (const x of [-89, 89]) {
    box(group, steel, x, -92, -238, 6, 76, 6);
    box(group, bronze, x, -88, -271, 6, 84, 6);
  }
  box(group, oak, 0, -57, -236, 237, 9, 4);
  box(group, steel, 0, -107, -255, 185, 4, 49);
  box(group, black, 0, -86, -274, 212, 58, 8);
  for (const [i, x] of [-70, -28, 12, 54].entries()) {
    const h = [24, 36, 32, 23][i];
    box(group, i % 2 ? plain : kraft, x, -105 + h / 2, -251, 36, h, 28);
  }
  const lamp = new T.PointLight(0xffb46d, 22000, 300, 2);
  lamp.position.set(-65, 40, -152);
  group.add(lamp);
  const light = new T.PointLight(0xffd0a7, 19900, 360, 2);
  light.position.set(93, 53, -83);
  group.add(light);
  return group;
}
export function motes(scene) {
  const m = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 550; i++) pts.push(rand() * 290 - 145, rand() * 160 - 80, -rand() * 190 - 115);
  m.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const tex = paint(64, 64, (g) => {
    let a = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    a.addColorStop(0, '#fffbdd');
    a.addColorStop(0.48, '#ffddb49a');
    a.addColorStop(1, '#efd6b000');
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
  });
  const p = new T.Points(
    m,
    new T.PointsMaterial({
      color: 0xffd6a5,
      size: 0.52,
      map: tex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(p);
  return p;
}
// Project the fixed-camera photography onto separate depth surfaces at the
// framing position. The contours preserve occlusion all the way down the aisle.
function gradientWood() {
  return paint(900, 74, (g, w, h) => {
    g.fillStyle = '#a48167';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 150; j++) {
      g.fillStyle = 'rgba(40,20,4,' + rand() * 0.34 + ')';
      g.fillRect(rand() * w - 110, rand() * h, rand() * 620, rand() * 2);
    }
    g.fillStyle = '#33120693';
    g.fillRect(0, 65, w, 9);
  });
}
export function layers(scene, photo, back, knit) {
  const w = 1672,
    h = 941;
  const subject =
    'M1059 631 L1015 624 L1020 611 Q966 598 981 562 Q953 557 937 535 Q913 522 914 495 L935 455 Q939 430 957 425 L966 395 L987 366 L999 325 L1025 288 Q1076 264 1119 264 L1117 241 Q1083 253 1092 205 C1086 159 1129 98 1183 89 C1184 24 1266 14 1293 58 Q1310 85 1287 109 Q1337 160 1308 222 L1283 261 L1255 277 Q1340 298 1359 352 L1379 464 L1373 495 L1381 518 L1372 542 Q1386 575 1359 594 L1341 614 L1314 622 L1347 715 L1009 731 Z M1050 444 Q1042 475 1018 481 Q1020 503 1006 516 L1025 531 Q1040 530 1051 549 L1061 519 Z';
  const goods =
    'M0 706 L0 619 L102 596 L102 513 L162 504 L275 509 L323 507 L333 512 L333 578 L436 581 L441 586 L441 626 L510 629 L523 636 L523 671 Q549 648 561 625 L588 615 L616 616 Q637 601 652 612 L673 620 L750 620 L781 610 Q849 617 853 649 L843 674 Q867 680 862 707 L866 724 L882 726 Q879 692 932 641 L963 620 L987 614 L1027 625 L1087 615 L1166 624 Q1235 636 1229 676 Q1250 688 1237 719 L1260 719 Q1269 676 1323 641 L1345 632 Q1447 659 1507 634 Q1599 640 1601 674 L1596 696 L1612 722 L1672 720 V941 H0Z';
  const lamp =
    'M309 758 L315 663 L409 406 L431 348 L604 252 L634 250 L652 244 L650 221 L675 207 L683 193 L693 196 L702 206 L729 274 Q803 295 813 355 Q785 375 613 398 Q597 396 615 345 Q624 312 656 289 L618 288 L462 389 L351 696 L346 744Z M465 371 L601 270 L611 278 Z';
  function layer(map, d, mask, order) {
    const ratio = (0.145 * d) / 112;
    const mat = basic(map, {
      ...(mask ? { alphaMap: cut(w, h, mask), alphaTest: 0.46 } : {}),
      side: T.DoubleSide,
    });
    const mesh = add(scene, new T.PlaneGeometry(w * ratio, h * ratio), mat, 0, 18, -120 - d);
    mesh.renderOrder = order;
    return mesh;
  }
  const deep = layer(back, 290, null, 0);
  deep.scale.set(1.02, 1.02, 1);
  deep.position.set(-52, -15, -410);
  const worker = layer(photo, 112.012, [subject], 1);
  const metal = layer(photo, 112.04, [lamp], 2);
  const table = layer(photo, 112, [goods], 3);
  // High frequency yarn replaces the original low-resolution yarn only as the
  // camera enters the macro range. Keep the paper tag above it in world space.
  knit.wrapS = knit.wrapT = T.MirroredRepeatWrapping;
  const detail = { value: 0 };
  table.material.onBeforeCompile = (s) => {
    s.uniforms.yarn = { value: knit };
    s.uniforms.upclose = detail;
    s.fragmentShader =
      'uniform sampler2D yarn; uniform float upclose;' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     vec2 offset=(vMapUv-vec2(.6244,.2635))*vec2(1672.,941.);
     float drip=(1.-smoothstep(.73,1.,length(offset/vec2(156.,82.))))*(1.-smoothstep(41.,62.,offset.y));
     float stamp=1.-smoothstep(.83,1.,length(offset/vec2(60.,66.)));
     vec3 fiber=texture2D(yarn,offset/vec2(198.,198.)+.5).rgb;
     float shade=clamp((offset.y+69.)/46.,.18,1.)*(1.-smoothstep(42.,95.,length(offset))*.32);
     diffuseColor.rgb=mix(diffuseColor.rgb,fiber*shade,max(drip*upclose,stamp*(1.-smoothstep(43.,59.,offset.y))));
   `,
      );
  };
  const bottom = add(
    scene,
    new T.PlaneGeometry(242, 11),
    std(0x542d16, { map: gradientWood() }),
    0,
    -55.6,
    -232,
  );
  return (p, t) => {
    // A small rigid weight shift around the point where the hands meet.
    const lean = (0.018 * Math.sin(t * 1.65) + 0.006 * Math.sin(t * 3.16 + 0.65)) * (1 - step(0.6, 0.74, p));
    worker.rotation.z = lean;
    worker.position.x = -22.3 * lean;
    worker.position.y = 18 - 32.5 * lean;
    detail.value = step(0.648, 0.795, p);
    for (const m of [deep, worker, metal, table, bottom]) m.visible = p < 0.94;
  };
}
function paperFace(withLetter = true) {
  return paint(896, 1200, (g, w, h) => {
    const tan = g.createLinearGradient(0, 30, 800, 1120);
    tan.addColorStop(0, '#fff6db');
    tan.addColorStop(0.52, '#ffeac7');
    tan.addColorStop(1, '#efd1ac');
    g.fillStyle = tan;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 80000, 0.15);
    for (let i = 0; i < 3200; i++) {
      let x = rand() * w,
        y = rand() * h;
      g.strokeStyle = rand() > 0.45 ? '#88634418' : '#ffffff67';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rand() * 7 - 3, y + rand() * 5 - 2);
      g.stroke();
    }
    g.fillStyle = '#1d211f';
    g.font = '800 475px Manrope,Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (withLetter) g.fillText('M', w * 0.5, 617);
    g.font = '750 170px Manrope,Arial';
    g.fillText('$48', w * 0.5, 980);
  });
}
export async function swing(scene, yieldFrame) {
  const tag = new T.Group();
  scene.add(tag);
  const k = 0.145,
    W = 68 * k,
    H = 87 * k;
  const shape = new T.Shape();
  shape.moveTo(-W * 0.32, H / 2);
  shape.lineTo(W * 0.32, H / 2);
  shape.lineTo(W / 2, H * 0.37);
  shape.lineTo(W / 2, -H * 0.466);
  shape.quadraticCurveTo(W / 2, -H / 2, W * 0.461, -H / 2);
  shape.lineTo(-W * 0.461, -H / 2);
  shape.quadraticCurveTo(-W / 2, -H / 2, -W / 2, -H * 0.466);
  shape.lineTo(-W / 2, H * 0.37);
  shape.closePath();
  let hole = new T.Path();
  hole.absarc(0, H * 0.37, 0.48, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const edge = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.075,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.035,
    bevelThickness: 0.03,
  });
  add(tag, edge, std(0xc8a579), 0, 0, -0.125);
  const geo = new T.ShapeGeometry(shape);
  const v = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let j = 0; j < v.count; j++) uv.setXY(j, v.getX(j) / W + 0.5, v.getY(j) / H + 0.5);
  await yieldFrame();
  const face = basic(paperFace()),
    hide = { value: 0 };
  await yieldFrame();
  const blank = paperFace(false);
  face.onBeforeCompile = (s) => {
    s.uniforms.blankPage = { value: blank };
    s.uniforms.transfer = hide;
    s.fragmentShader =
      'uniform sampler2D blankPage; uniform float transfer;' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(blankPage,vMapUv).rgb,transfer);
   `,
      );
  };
  add(tag, geo, face);
  add(
    tag,
    new T.TorusGeometry(0.55, 0.145, 18, 60),
    std(0xf2ad4f, { metalness: 0.55, roughness: 0.26 }),
    0,
    H * 0.37,
    0.02,
  );
  add(tag, new T.CircleGeometry(0.51, 52), std(0x301604), 0, H * 0.37, -0.13);
  const shadow = paint(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 20, 64, 64, 64);
    grad.addColorStop(0, '#1e0c05ee');
    grad.addColorStop(0.9, '#16080145');
    grad.addColorStop(1, '#22100800');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  add(
    tag,
    new T.PlaneGeometry(W * 1.8, H * 1.52),
    basic(shadow, { transparent: true, depthWrite: false }),
    0.32,
    -0.52,
    -0.2,
  );
  const cord = paint(96, 512, (g, w, h) => {
    g.fillStyle = '#f8e9cf';
    g.fillRect(0, 0, w, h);
    for (let i = -h; i < h * 2; i += 8) {
      g.fillStyle = '#98642a83';
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(96, i + 37);
      g.lineTo(96, i + 39);
      g.lineTo(0, i + 2);
      g.fill();
    }
    grain(g, w, h, 11640, 0.31);
  });
  for (let a of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      vec(a * 0.18, 4.5, -0.18),
      vec(a * 0.2, 4.53, 0.25),
      vec(a * 0.23, 5.2, 0.42),
      vec(a * 0.32, 6.81, 0.31),
      vec(0.45 + a * 0.55, 8.7, 0.5),
      vec(1.2 + a * 0.3, 9.7, 0.2),
      vec(1.15 + a * 0.2, 10.6, -0.49),
      vec(1.02 + a * 0.2, 11.18, -1.35),
    ]);
    add(tag, new T.TubeGeometry(path, 72, 0.161, 14, false), std(0xffedcf, { map: cord }));
  }
  return (p, t) => {
    let swing = (0.034 * Math.sin(3.9 * t) + 0.016 * Math.sin(7 * t)) * (1 - step(0.66, 0.81, p));
    tag.position.set(30.17 + swing * 4.5, -14.24 + Math.abs(swing), -231.0);
    tag.rotation.set(
      0.026 * Math.sin(t * 3),
      -0.066 * (1 - step(0.74, 0.87, p)),
      -0.108 + swing + 0.08 * step(0.73, 0.9, p),
    );
    hide.value = p >= 0.851 ? 1 : 0;
    tag.visible = p < 0.95;
  };
}
