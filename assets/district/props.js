// Props have solid sides, photographed faces, bevels and a separate coordinate frame
// for each fingertip. The tin label is live vector type rendered to a cylindrical surface.
import * as T from '../commerce/vendor/three.module.min.js';
import { add, box, vec, basic, std, paint, step, mix, clamp } from './kit.js';
import { at, move, turn, segment } from './fitting.js';
import { varieties } from './chapters.js';
import { pt } from './acting.js';

function articulated(parent) {
  const group = new T.Group();
  parent.add(group);
  group.matrixAutoUpdate = false;
  return {
    group,
    put(m) {
      group.matrix.copy(m);
      group.matrixWorldNeedsUpdate = true;
    },
  };
}
function facePlate(group, material, corners, z, radius = 0) {
  const pts = corners.map(([x, y]) => pt(x, y, z));
  const origin = new T.Vector3();
  for (const v of pts) origin.addScaledVector(v, 0.25);
  const geo = new T.BufferGeometry();
  const uv = [],
    pos = [],
    index = [];
  const sample = (v) => {
    pos.push(v.x, v.y, v.z);
    uv.push((v.x + 512) / 1024, 1 - (1250 - v.y) / 1536);
  };
  sample(origin);
  for (let i = 0; i < 4; i++) {
    const a = pts[(i + 3) % 4],
      b = pts[i],
      c = pts[(i + 1) % 4];
    const A = b.clone().lerp(a, radius / b.distanceTo(a)),
      C = b.clone().lerp(c, radius / b.distanceTo(c));
    for (let k = 0; k <= 6; k++) {
      const s = k / 6;
      sample(
        A.clone()
          .multiplyScalar((1 - s) ** 2)
          .addScaledVector(b, 2 * (1 - s) * s)
          .addScaledVector(C, s * s),
      );
      index.push(0, i * 7 + k + 1, 1 + ((i * 7 + k + 1) % 28));
    }
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return add(group, geo, material);
}
const fingerRings = (x, y, r, l, h, dx, z) => [
  [x - l * 0.092, y - h * 0.34, x - l * 0.092, y + h * 0.34, z - 31, h * 0.27],
  [x - l * 0.03, y - h * 0.81, x - l * 0.03, y + h * 0.81, z - 22, h * 0.72],
  [x + l * 0.045, y - h * 0.94, x + l * 0.045, y + h * 0.94, z - 7, h * 0.93],
  [x + 0.31 * l, y + dx * 0.36 - h, x + 0.31 * l, y + dx * 0.36 + h, z + 3, h],
  [x + 0.73 * l, y + dx * 0.78 - h * 0.97, x + 0.73 * l, y + dx * 0.78 + h * 0.97, z + 2, h * 0.88],
  [x + 0.9 * l, y + dx * 0.88 - h * 0.72, x + 0.9 * l, y + dx * 0.88 + h * 0.72, z - 2, h * 0.67],
  [x + 0.99 * l, y + dx - h * 0.36, x + 0.99 * l, y + dx + h * 0.36, z - 6, h * 0.35],
  [x + l, y + dx - 0.75, x + l, y + dx + 0.72, z - 8, 1],
];
function digits(parent, mat, tips) {
  const ends = tips.map(([x, y, l, h, dy, z]) => {
    const move = segment(parent, mat, pt, fingerRings(x, y, 0, l, h, dy, z), null, 22, 3);
    const pivot = pt(x, y, z);
    return (matrix, flex, roll) => move(matrix.clone().multiply(at(pivot, [roll, flex, 0])));
  });
  return (m, t, pressure) => {
    for (let j = 0; j < ends.length; j++) {
      const s = j % 2 ? 1 : -1;
      ends[j](m, 0.009 * Math.sin(2.75 * t + j * 0.98) + s * 0.016 * pressure, s * 0.011 * pressure);
    }
  };
}
function teaObject(root, material) {
  const { group, put } = articulated(root);
  const center = pt(504, 936, 290);
  const black = std(0x123526, { metalness: 0.29, roughness: 0.43 });
  const brass = std(0xc48c39, { metalness: 0.49, roughness: 0.24 });
  const metal = (y, r1, r2, h, texture) => {
    return add(group, new T.CylinderGeometry(r1, r2, h, 72), texture, center.x, 1250 - y, center.z);
  };
  metal(940, 99, 99, 273, black);
  metal(1078, 102, 103, 8, brass);
  metal(793, 100, 100, 27, brass);
  metal(777, 99, 103, 7, brass);
  const geo = new T.CylinderGeometry(102, 102, 306, 98, 32, true, -1.58, 3.16);
  const pos = geo.attributes.position,
    uv = geo.attributes.uv;
  const colors = [];
  for (let j = 0; j < pos.count; j++) {
    const u = pos.getX(j) / 102,
      q = 1 - uv.getY(j);
    const sampleY = 779 + q * 302 + (1 - u * u) * 6;
    const panel = step(829, 863, sampleY);
    const spot = u * 99;
    // Paper and thumb have their own depth. Sample green lacquer behind both.
    uv.setXY(j, (504 + spot) / 1024, 1 - mix(sampleY, 841 + u * 11, panel) / 1536);
    colors.push(1, 1, 1);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  add(group, geo, material, ...center.toArray());
  let letter = 'M';
  const print = (g, w, h) => {
    const ramp = g.createLinearGradient(0, 0, w, h * 0.22);
    ramp.addColorStop(0, '#d3b998');
    ramp.addColorStop(0.3, '#f6e6d0');
    ramp.addColorStop(0.69, '#faf2e4');
    ramp.addColorStop(1, '#ceb38d');
    g.fillStyle = ramp;
    g.fillRect(0, 0, w, h);
    let k = 2387;
    const roll = () => (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296;
    g.fillStyle = 'rgba(90,61,27,.077)';
    for (let i = 0; i < 51000; i++) g.fillRect(roll() * w, roll() * h, 1 + roll() * 2.2, 1);
    g.fillStyle = '#17332a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '740 58px Manrope';
    g.fillText(varieties[letter].toUpperCase().split('').join('  '), w / 2, 132, 595);
    g.fillStyle = '#254136';
    g.fillRect(232, 219, 560, 3);
    g.save();
    g.translate(w / 2, 404);
    g.scale(0.924, 1.004);
    g.fillStyle = '#1d211f';
    g.font = '800 207px Manrope';
    g.fillText(letter, 0, 0);
    g.restore();
    g.font = '680 43px Manrope';
    g.fillText('L O T   ·   T E A - A', w / 2, 557);
    g.font = '720 56px Manrope';
    g.fillText('15 APR 2027', w / 2, 668);
  };
  const label = paint(1024, 768, print);
  label.anisotropy = 8;
  const paper = add(
    group,
    new T.CylinderGeometry(103.5, 103.5, 148, 96, 1, true, -1.04, 2.08),
    basic(label),
    center.x,
    1250 - 944,
    center.z,
  );
  // Lacquer and brass catch the same side lights as the rim and the nails.
  for (const [y, r, th] of [
    [777, 101, 2.15],
    [806, 103, 2.6],
    [1078, 101.6, 2.65],
  ]) {
    const bead = add(group, new T.TorusGeometry(r, th, 8, 72), brass, center.x, 1250 - y, center.z);
    bead.rotation.x = Math.PI / 2;
  }
  const tip = digits(root, material, [
    [345, 766, 73, 13, 15, 428],
    [352, 750, 100, 17, 20, 414],
    [381, 740, 97, 16, 31, 400],
    [397, 736, 101, 14, 29, 388],
  ]);
  const thumb = digits(root, material, [
    [656, 1028, -87, 21, 18, 407],
    [616, 1093, -138, 14, 2, 395],
    [522, 1117, -89, 10, -25, 366],
  ]);
  return (a, t, size = 'M') => {
    if (size !== letter) {
      letter = size;
      print(label.image.getContext('2d'), 1024, 768);
      label.needsUpdate = true;
    }
    put(a.prop);
    tip(a.arms[0].hand, t, a.slip);
    thumb(a.prop, t, a.load);
    return move(a.prop, pt(504, 943, 393.5));
  };
}

// A kraft mailer with a folded canvas tote inside. The tape and the label are
// drawn once at print resolution. The light moves across the paper with the grip.
function mailer(root, material) {
  const { group, put } = articulated(root);
  const surface = pt(515, 809, 395);
  const card = paint(768, 768, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#f5c587');
    base.addColorStop(0.6, '#c78c55');
    base.addColorStop(1, '#9d603a');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    let seed = 6917;
    const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    // Broken fibres and parallel corrugation on a pressed paperboard surface.
    const pixels = g.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = 4 * (y * w + x);
        const d = (noise() + noise() - 0.97) * 19 + 1.9 * Math.cos(0.428 * x + 0.002 * y);
        for (let j = 0; j < 3; j++) pixels.data[n + j] += d;
      }
    }
    g.putImageData(pixels, 0, 0);
    for (let i = 0; i < 3210; i++) {
      g.fillStyle = noise() < 0.54 ? 'rgba(65,30,8,.15)' : 'rgba(255,221,183,.18)';
      g.fillRect(noise() * w, noise() * h, noise() * 6, 0.7);
    }
    const line = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    for (const [x, y, w, h] of [
      [0, 0, 6, 768],
      [762, 0, 6, 768],
      [0, 3, 768, 4],
      [0, 760, 768, 8],
      [0, 97, 768, 6],
    ])
      line(x, y, w, h, 'rgba(69,30,10,.58)');
    line(6, 7, 2, 751, '#f6cc8a');
    line(1, 104, 763, 4, '#efb47c');
    line(494, 0, 117, 768, 'rgba(81,36,8,.27)');
    line(610, 0, 2, 768, '#f9bb74');
    line(497, 0, 1, 768, 'rgba(252,216,183,.59)');
    line(10, 729, 750, 3, 'rgba(94,58,19,.64)');
    line(10, 733, 750, 4, 'rgba(244,207,151,.78)');
    g.save();
    g.translate(367, 409);
    g.rotate(-0.028);
    g.shadowColor = '#2a110677';
    g.shadowBlur = 7;
    g.shadowOffsetY = 5;
    line(-198, -192, 396, 369, '#fff2d8');
    g.shadowBlur = g.shadowOffsetY = 0;
    g.fillStyle = '#152e30';
    g.textAlign = 'left';
    g.font = '750 28px Manrope, sans-serif';
    g.fillText('TOTE   /   02', -173, -143);
    line(-173, -119, 345, 3, '#152e30');
    // Outline of a canvas carryall printed on the shipping label.
    g.save();
    g.translate(-96, -7);
    g.lineJoin = 'round';
    g.lineWidth = 8;
    g.strokeStyle = '#183639';
    g.beginPath();
    g.moveTo(-51, -32);
    g.lineTo(-65, 61);
    g.lineTo(63, 61);
    g.lineTo(50, -32);
    g.closePath();
    g.stroke();
    for (const x of [0, 10]) {
      g.beginPath();
      g.moveTo(x - 30, -22);
      g.bezierCurveTo(x - 30, -105, x + 20, -105, x + 20, -22);
      g.stroke();
    }
    g.restore();
    g.font = '800 39px Manrope, sans-serif';
    g.fillText('Canvas', 12, -26);
    g.font = '600 31px Manrope, sans-serif';
    g.fillText('Sand', 12, 24);
    for (let x = -169; x < 170; ) {
      const span = 2 + Math.floor(noise() * 7);
      line(x, 91, span, 55, '#202426');
      x += span + 3 + Math.floor(5 * noise());
    }
    g.restore();
    // Soft contact shadows on the fixed edges beneath both hands.
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side < 0 ? 0 : 768, 515);
      g.scale(1, 0.86);
      const shade = g.createRadialGradient(0, 0, 0, 0, 0, 162);
      shade.addColorStop(0, '#452209b0');
      shade.addColorStop(1, '#5b321000');
      g.fillStyle = shade;
      g.fillRect(-174, -174, 348, 348);
      g.restore();
    }
  });
  const kraft = std(0xb57542, { roughness: 0.91 });
  const tape = std(0x7f472b, { roughness: 0.65 });
  box(group, kraft, surface.x, surface.y, 322, 392, 391, 135);
  box(group, tape, surface.x, surface.y + 2, 333, 394, 389, 120);
  box(group, kraft, surface.x, surface.y + 1, 334, 397, 382, 119);
  box(group, kraft, surface.x, surface.y + 170, 328, 399, 49, 132);
  box(group, tape, surface.x + 87, surface.y + 194, 327, 60, 7, 130);
  const face = basic(card, { side: T.DoubleSide });
  const shine = { value: 0.5 };
  face.onBeforeCompile = (s) => {
    s.uniforms.gleam = shine;
    s.fragmentShader =
      'uniform float gleam;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float beam=exp(-pow(abs(vMapUv.x+.27*vMapUv.y-gleam)/.29,2.));
      float tape=smoothstep(.635,.65,vMapUv.x)*(1.-smoothstep(.788,.80,vMapUv.x));
      diffuseColor.rgb*=.88+beam*(.112+.121*tape);
    `,
      );
  };
  add(group, new T.PlaneGeometry(397, 394), face, surface.x, surface.y, 395);
  const left = digits(root, material, [
    [239, 823, 118, 17, -16, 463],
    [230, 854, 141, 18, -10, 462],
    [238, 893, 134, 16, -16, 464],
    [243, 920, 115, 14, -18, 462],
  ]);
  const right = digits(root, material, [
    [766, 837, -97, 18, -12, 462],
    [775, 858, -116, 18, 3, 463],
    [770, 909, -110, 16, -21, 462],
    [760, 932, -88, 14, -16, 457],
  ]);
  return (a, t) => {
    put(a.prop);
    left(a.prop, t, a.lift);
    right(a.prop, t, -a.lift);
    shine.value = 0.48 + 0.67 * a.turn + 0.045 * a.breath;
    return move(a.prop, surface);
  };
}

function tablet(root, material) {
  const { group, put } = articulated(root);
  const corners = [
    [434, 818],
    [774, 782],
    [730, 955],
    [382, 995],
  ];
  const plate = facePlate(group, material, corners, 399, 17);
  plate.material = material.clone();
  plate.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
    #include <map_fragment>
    vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1024.,1536.);
    vec3 back=texture2D(map,vec2(.46+.08*(p.x-623.)/140.,vMapUv.y)).rgb;
    float grip=smoothstep(583.,610.,p.x)*smoothstep(835.,866.,p.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,back*.83,grip);
   `,
    );
  };
  const shape = new T.Shape();
  for (let i = 0; i < 4; i++) {
    const p = pt(corners[i][0], corners[i][1]);
    if (!i) shape.moveTo(p.x, p.y);
    else shape.lineTo(p.x, p.y);
  }
  shape.closePath();
  const shell = add(
    group,
    new T.ExtrudeGeometry(shape, { depth: 12, bevelSegments: 3, bevelSize: 3.2, bevelThickness: 2.5 }),
    std(0x403c3b, { metalness: 0.54, roughness: 0.43 }),
  );
  shell.scale.set(0.955, 0.908, 1);
  shell.position.set(2.4, 31.9, 381);
  const thumb = digits(root, material, [
    [757, 889, -84, 14, -16, 445],
    [750, 930, -122, 16, -26, 450],
    [751, 960, -133, 16, -31, 449],
    [728, 980, -100, 13, -39, 443],
  ]);
  const index = segment(
    root,
    material,
    pt,
    [
      [347, 792, 377, 827, 367, 18],
      [357, 761, 389, 796, 367, 20],
      [380, 755, 402, 787, 371, 21],
      [415, 762, 412, 799, 368, 22],
      [444, 779, 430, 809, 368, 20],
      [467, 798, 452, 823, 371, 16],
      [480, 810, 462, 829, 374, 11],
      [484, 820, 473, 829, 374, 7],
      [482, 826, 478, 829, 373, 3],
      [481, 828, 480, 829, 374, 1],
    ],
    (p) => {
      p.V = Math.min(p.y, 808 + (472 - p.x) * 0.106);
      p.light *= 1 - 0.15 * step(810, 828, p.y);
    },
  );
  return (a, t) => {
    put(a.prop);
    thumb(a.prop, t, a.load);
    index(
      a.arms[0].hand
        .clone()
        .multiply(at(pt(381, 773, 366), [0.028 * a.scroll, 0.023 * a.tap, -0.055 * (1 - a.tap)])),
    );
    return move(a.prop, pt(574, 884, 399));
  };
}
export const props = { tea: teaObject, dispatch: mailer, ledger: tablet };
