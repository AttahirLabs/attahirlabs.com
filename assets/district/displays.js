// The counter is the contact plane for every item. Label textures change
// with the sample inputs so nothing is baked into the background plates.
import * as T from '../commerce/vendor/three.module.min.js';
import { add, basic, box, grain, mix, paint, rand, std, step, vec } from './kit.js';
import { counter, knitX, knitY, knitZ, stride, sweaterWidth } from './travel.js?v=286bbd7ad888';
import { teaPick, varieties } from './chapters.js?v=e2a3503a5e02';
import { bakeSet } from './merge.js';

const tau = Math.PI * 2;
const brass = std(0xb47b3c, { metalness: 0.52, roughness: 0.36 });
const dark = std(0x152026);
const serif = 'Georgia, "Times New Roman", serif';

function place(root, x, y, z, angle = 0) {
  const group = new T.Group();
  root.add(group);
  group.position.set(x, y, z);
  group.rotation.y = angle;
  return group;
}
function shadow(root, x, z, w, d, alpha = 0.75) {
  const map = paint(128, 128, (g) => {
    const ramp = g.createRadialGradient(64, 64, 3, 64, 64, 64);
    for (const [t, a] of [
      [0, 1],
      [0.53, 0.82],
      [0.75, 0.42],
      [1, 0],
    ])
      ramp.addColorStop(t, 'rgba(13,6,5,' + a + ')');
    g.fillStyle = ramp;
    g.fillRect(0, 0, 128, 128);
  });
  const mesh = add(
    root,
    new T.PlaneGeometry(w, d),
    basic(map, { transparent: true, opacity: alpha, depthWrite: false }),
    x,
    0.06,
    z,
  );
  mesh.rotation.x = -Math.PI / 2;
}
function cord(parent, mat, points, r = 0.16) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => vec(x, y, z)));
  return add(parent, new T.TubeGeometry(path, Math.max(12, points.length * 3), r, 7, false), mat);
}
function text(g, s, x, y, size, color, weight = 750, family = 'Manrope', align = 'center') {
  g.font = weight + ' ' + size + 'px ' + family;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(s, x, y);
}
function dynamic(w, h) {
  const map = paint(w, h, () => {});
  const g = map.image.getContext('2d');
  let key;
  return {
    map,
    refresh(id, draw) {
      if (key === id) return;
      key = id;
      g.clearRect(0, 0, w, h);
      g.save();
      draw(g, w, h);
      g.restore();
      map.needsUpdate = true;
    },
  };
}

// Project the knit onto two rounded folds. The collar has its own depth profile,
// the paper tag lies in front of the ribbing, and its letters stay sharp at macro range.
function jumper(root, texture, scale = 1, featured = false) {
  const group = place(root, 0, 0, 0);
  group.scale.setScalar(scale);
  // The featured knit stays on the same mesh through the zoom, colour
  // change and size selection. Draw its folds above the studio cyclorama.
  if (featured) group.renderOrder = 6;
  const k = sweaterWidth / 1080;
  const width = 1080 * k;
  const material = basic(texture, { side: T.FrontSide, transparent: featured });
  const topEdge = [
    [101, 474],
    [105, 433],
    [117, 374],
    [149, 296],
    [166, 213],
    [180, 153],
    [207, 123],
    [258, 97],
    [301, 75],
    [336, 55],
    [359, 49],
    [375, 52],
    [398, 68],
    [438, 86],
    [491, 95],
    [537, 99],
    [586, 96],
    [639, 88],
    [660, 81],
    [711, 55],
    [730, 49],
    [744, 51],
    [772, 66],
    [811, 85],
    [848, 102],
    [874, 117],
    [891, 135],
    [902, 161],
    [909, 186],
    [916, 241],
    [922, 311],
    [945, 348],
    [962, 397],
    [962, 420],
    [954, 463],
    [950, 514],
    [917, 541],
    [894, 551],
    [423, 543],
    [239, 547],
    [158, 543],
    [119, 531],
    [105, 507],
  ];
  const lowerEdge = [
    [121, 522],
    [151, 506],
    [926, 507],
    [949, 526],
    [951, 576],
    [947, 620],
    [927, 639],
    [883, 646],
    [718, 649],
    [392, 648],
    [199, 646],
    [134, 641],
    [114, 626],
    [105, 603],
    [105, 568],
    [111, 540],
  ];
  function fold(edge, base, depth) {
    const points = edge.map(([x, y]) => new T.Vector2(x, y));
    const top = base ? 502 : 40,
      bottom = base ? 650 : 553;
    // A grid with a feathered contour avoids both a rectangular card and a bright seam.
    const geometry = new T.PlaneGeometry(width, (bottom - top) * k, 90, base ? 18 : 54);
    const uv = geometry.attributes.uv,
      pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const X = 1080 * uv.getX(i),
        Y = mix(bottom, top, uv.getY(i));
      const corner = Math.pow(Math.abs((X - 530) / 453), 4);
      const crown = 1 - Math.pow((Y - (base ? 581 : 408)) / (base ? 78 : 375), 2);
      const rib = Math.sin(X * 0.041 + Y * 0.004) * 0.18;
      const collar = base ? 0 : Math.exp(-Math.pow((X - 545) / 245, 2) - Math.pow((Y - 97) / 73, 2)) * 3.4;
      const tag = step(428, 460, X) * (1 - step(590, 617, X)) * step(248, 285, Y) * (1 - step(470, 504, Y));
      pos.setXYZ(
        i,
        (X - 528) * k,
        (650 - Y) * k,
        depth + mix((crown - 1) * (base ? 7.4 : 16) - corner * 14 + rib - collar, 0, tag),
      );
      uv.setXY(i, X / 1080, 1 - Y / 720);
    }
    const mask = paint(
      1080,
      720,
      (g) => {
        g.fillStyle = 'black';
        g.fillRect(0, 0, 1080, 720);
        g.fillStyle = 'white';
        g.beginPath();
        const last = points[points.length - 1],
          first = points[0];
        g.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
        for (let i = 0; i < points.length; i++) {
          const a = points[i],
            b = points[(i + 1) % points.length];
          g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
        }
        g.closePath();
        g.fill();
      },
      true,
    );
    const fabric = material.clone();
    fabric.alphaMap = mask;
    fabric.alphaTest = 0.48;
    geometry.computeVertexNormals();
    add(group, geometry, fabric).renderOrder = base ? 1 : 2;
  }
  fold(lowerEdge, true, -3.65);
  fold(topEdge, false, 0);
  shadow(group, 0, -8, 119, 39, 0.92);
  shadow(group, 1, -4, 106, 24, 0.91);
  const tag = dynamic(352, 440);
  const print = add(
    group,
    new T.PlaneGeometry(k * 136, k * 170),
    basic(tag.map, { transparent: true, depthWrite: false }),
    0,
    knitY - counter,
    0.18,
  );
  print.rotation.z = -0.0698;
  print.renderOrder = 3;
  return (size, price) => {
    tag.refresh(size + price, (g, w, h) => {
      const ink = '#28231f';
      text(g, size, w / 2, price ? 242 : 293, size.length > 1 ? 128 : price ? 187 : 204, ink, 830);
      if (price) text(g, price, w / 2, size ? 353 : 273, size ? 82 : 124, ink, 755);
    });
  };
}

function stock(group, photo) {
  const feature = place(group, 0, 0, 0);
  const main = jumper(feature, photo, 1, true);
  const variants = [];
  for (const side of [-1, 1]) {
    const small = place(group, side * 67, 0, -29, side * -0.19);
    const set = jumper(small, photo, 0.642);
    variants.push(set);
  }
  return ({ size, backplate }) => {
    // The no-WebGL counter gets its own live HTML sweater and tag.
    feature.visible = !backplate;
    main(size || 'M', '');
    variants[0](backplate ? '' : size === 'S' ? 'M' : 'S', '$48');
    variants[1](backplate ? '' : size === 'L' ? 'M' : 'L', '$48');
  };
}

function cylinder(root, r, height, y, material, segs = 64) {
  return add(root, new T.CylinderGeometry(r, r, height, segs), material, 0, y, 0);
}
function ring(root, r, y, thickness, mat) {
  const m = add(root, new T.TorusGeometry(r, thickness, 9, 80), mat, 0, y, 0);
  m.rotation.x = Math.PI / 2;
  return m;
}
// Brushed gold and painted enamel use object-space highlights. Fine grooves
// on the rolled edges catch the spot as the camera moves around the tins.
function tin(parent, lot, x, z, scale, rot) {
  const node = place(parent, x, 0, z, rot);
  node.scale.setScalar(scale);
  const shell = place(node, 0, 0, 0);
  const a = lot === 'A',
    r = 17.4;
  const paintwork = paint(512, 640, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    for (const [t, v] of [
      [0, '#0a1314'],
      [0.09, a ? '#304e3a' : '#28475b'],
      [0.33, a ? '#153e32' : '#16334a'],
      [0.8, a ? '#14302a' : '#152a38'],
      [1, '#071215'],
    ])
      l.addColorStop(t, v);
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 22000, 0.09);
    for (let i = 0; i < 13; i++) {
      g.strokeStyle = 'rgba(214,175,109,.18)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-2, h - 34 + i * 5);
      g.bezierCurveTo(180, h - 90 + i * 5, 260, h + 36 - i * 7, w + 10, h - 70 + i * 6);
      g.stroke();
    }
  });
  const body = std(0xffffff, { map: paintwork, roughness: 0.4, metalness: 0.12 });
  const gold = std(0xd3a155, { metalness: 0.4, roughness: 0.36 });
  cylinder(shell, r, 49, 25, body);
  ring(shell, r - 0.32, 0.6, 0.49, gold);
  ring(shell, r - 0.3, 1.32, 0.17, brass);
  ring(shell, r - 0.12, 45.95, 0.27, brass);
  ring(shell, r - 0.1, 44.96, 0.085, gold);
  const lid = place(shell, 0, 46.4, 0);
  cylinder(lid, r + 0.2, 4.7, 2.35, gold);
  cylinder(lid, r - 0.77, 0.34, 4.64, brass);
  cylinder(lid, r - 1.25, 0.22, 4.86, body);
  ring(lid, r - 0.1, 4.69, 0.37, gold);
  for (let i = 0; i < 4; i++) ring(lid, r + 0.17, 0.4 + i * 0.23, 0.07, brass);
  ring(lid, r - 2.33, 4.99, 0.13, gold);
  const label = dynamic(768, 680),
    theta = 2.446;
  const decal = new T.CylinderGeometry(r + 0.057, r + 0.057, 32.7, 96, 1, true, -theta / 2, theta);
  add(shell, decal, basic(label.map), 0, 24.74, 0);
  const arc = paint(512, 16, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, 0);
    for (const [v, c] of [
      [0, '#24150b99'],
      [0.22, '#462b0b33'],
      [0.41, '#fff3ba1c'],
      [0.67, '#4b27112d'],
      [1, '#190a03ad'],
    ])
      l.addColorStop(v, c);
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
  });
  const sheen = add(
    shell,
    new T.CylinderGeometry(r + 0.134, r + 0.134, 50, 80, 1, true, -1.6, 3.2),
    basic(arc, { transparent: true, depthWrite: false }),
    0,
    25.5,
    0,
  );
  const selected = basic(null, { color: 0xffdda3, transparent: true, depthWrite: false });
  ring(shell, r + 0.073, 7.43, 0.31, selected);
  shadow(node, 0, -1, 57, 53, 0.96);
  shadow(node, 2, -3, 44, 46, 0.84);
  return (state, t) => {
    const tea = varieties[state.size] || 'Tea',
      day = a ? 'APR 15' : 'JUN 01';
    const q = teaPick(state.tea),
      count = a ? q.a : q.b;
    label.refresh(tea, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, w, h);
      l.addColorStop(0, '#cfb78d');
      l.addColorStop(0.44, '#f1dcb6');
      l.addColorStop(1, '#dcc294');
      g.fillStyle = l;
      g.fillRect(0, 0, w, h);
      const ink = a ? '#183327' : '#192c3c';
      g.strokeStyle = '#ad8646';
      g.lineWidth = 3;
      g.strokeRect(16, 16, w - 32, h - 32);
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(371, 94, 18, 48, -0.79, 0, tau);
      g.ellipse(409, 96, 14, 36, 0.62, 0, tau);
      g.fill();
      text(g, tea, 384, 258, 111, ink, 600, serif);
      text(g, 'L O T   ' + lot, 384, 350, 51, ink);
      g.fillStyle = '#9d773d';
      g.fillRect(187, 398, 394, 3);
      text(g, day + '  ·  27', 384, 498, 63, ink, 800);
      text(g, (a ? 12 : 30) + ' TINS', 384, 591, 48, ink, 630);
      grain(g, w, h, 24000, 0.09);
    });
    // A restrained glint travels over the foil. The tin stays on the bench.
    sheen.rotation.y = 0.046 * Math.sin(t * 0.93 + rot);
    selected.opacity = count ? 0.62 + 0.09 * Math.sin(t * 1.35) : 0.04;
  };
}

function tea(parent) {
  const setA = tin(parent, 'A', -16, 2, 1, 0.09),
    setB = tin(parent, 'B', 20, -9, 0.95, -0.14);
  const tray = std(0x69432a, { roughness: 0.76 });
  // A small bamboo scoop and a scattering of tea on the counter.
  const scoop = place(parent, -16, 0.55, 20, 0.31);
  const handle = box(scoop, tray, -5, 0.47, 0, 26, 0.68, 1.4);
  handle.rotation.z = 0.027;
  const bowl = add(
    scoop,
    new T.SphereGeometry(1, 28, 12, 0, tau, Math.PI / 2, Math.PI / 2),
    std(0xcb803b, { side: T.DoubleSide }),
    10,
    1.5,
    0,
  );
  bowl.scale.set(5.7, 1.27, 2.6);
  const powder = add(scoop, new T.SphereGeometry(1, 32, 14), std(0x708337), 10, 1.35, 0);
  powder.scale.set(5.18, 0.76, 2.21);
  const flakes = std(0x485223);
  for (let j = 0; j < 50; j++) {
    const grain = add(
      scoop,
      new T.IcosahedronGeometry(0.095 + rand() * 0.13, 0),
      flakes,
      12 + rand() * 10,
      0.13,
      -3 + rand() * 7,
    );
    grain.scale.x = 2.32;
  }
  bakeSet(scoop);
  return (state, s, t) => {
    setA(state, t);
    setB(state, t);
  };
}

function canvasBag(parent) {
  const bag = place(parent, -10, 0, -1, 0.11);
  const weave = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#dbc496';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 512; i += 2) {
      g.fillStyle = 'rgba(82,43,16,' + (0.04 + 0.17 * rand()) + ')';
      g.fillRect(i, 0, 1, 512);
      g.fillRect(0, i, 512, 1);
      g.fillStyle = 'rgba(255,242,213,' + (0.03 + 0.24 * rand()) + ')';
      g.fillRect(i + 1, 0, 1, 512);
      g.fillRect(0, i + 1, 512, 1);
    }
    grain(g, w, h, 55000, 0.2);
  });
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.repeat.set(3.45, 3.42);
  const cloth = std(0xe9d8c6, { map: weave, roughness: 0.96, vertexColors: true, side: T.DoubleSide });
  const blue = std(0x213643, { map: weave, roughness: 0.94, side: T.DoubleSide });
  const thread = std(0xc8a373);
  const ink = std(0x2f3c3e);
  // A continuous gusset. Vertices on the front, back and sides share the
  // same rim, so the silhouette holds together at oblique viewing angles.
  function profile(a, v) {
    const u = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.49);
    const d = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.49);
    const p = Math.pow(Math.abs(u), 3);
    const fold = Math.sin(13 * u + v * 1.58 + 0.76) * (0.56 + p) + Math.sin(31 * u - v * 3) * 0.31;
    const crease = Math.sin(23 * v + u * 4) * Math.exp(-v * 4.4) * (1.8 + p);
    const x =
      u *
        (24.4 +
          3.4 * v -
          0.82 * Math.cos(6 * v) -
          1.53 * Math.pow(1 - v, 9) +
          0.45 * Math.sin(12 * v + 2 * d)) +
      0.56 * v;
    const y =
      v * (47.5 - 3.25 * Math.pow(1 - Math.abs(u), 2) + 1.1 * Math.sin(8 * u + 0.21) + 1.7 * u + 0.5 * d) +
      0.18 * p;
    const z = d * (11.4 - 4.82 * v + 1.3 * Math.sin(v * 4.4) + fold + crease) + 0.5 * Math.sin(u * 3 + v * 3);
    return vec(x, y, z);
  }
  function bagSurface(start, end, low, high, expand, material, w = 104, h = 36) {
    const g = new T.PlaneGeometry(1, 1, w, h);
    const { position, uv } = g.attributes;
    const colors = [];
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getX(k),
        v = uv.getY(k),
        coef = mix(low, high, v);
      const a = mix(start, end, u);
      const { x, y, z } = profile(a, coef);
      position.setXYZ(k, x + Math.sin(a) * expand, y, z + Math.cos(a) * expand);
      const corner = Math.pow(Math.abs(x) / 29, 4);
      const light =
        0.68 + 0.2 * Math.sin(coef * 3.26) + 0.09 * coef - 0.18 * corner - 0.36 * Math.pow(1 - coef, 6);
      colors.push(light, light, light);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return add(bag, g, material);
  }
  bagSurface(-Math.PI, Math.PI, 0.006, 1, 0, cloth, 154, 49);
  bagSurface(-Math.PI, Math.PI, 0, 0.17, 0.16, blue, 154, 7);
  bagSurface(-Math.PI, Math.PI, 0.914, 1, 0.16, cloth, 154, 6);
  const rim = [];
  for (let i = 0; i <= 124; i++) rim.push(profile(-Math.PI + (tau * i) / 124, 1).toArray());
  cord(bag, thread, rim, 0.165);
  // The handles are woven bands with narrow piping and stitched ends.
  for (const side of [-1, 1]) {
    const a = side === 1 ? 0 : Math.PI;
    const left = profile(a - side * 0.205, 1),
      right = profile(a + side * 0.205, 1);
    const bend = side === 1 ? 1.4 : -3;
    const curve = new T.CatmullRomCurve3([
      left.clone().add(vec(0, -7, side * 1.15)),
      left.clone().add(vec(0.24, 1, side * 0.52)),
      vec(-11.1, 59.5 + bend, 5.1 * side),
      vec(-7.3, 68.7 + bend, 2.3 * side),
      vec(1, 72 + bend, 1.5 * side),
      vec(9.3, 67.7 + bend, 3.16 * side),
      vec(11.48, 59 + bend, 4 * side),
      right.clone().add(vec(0.05, 1, side * 0.54)),
      right.clone().add(vec(0, -7, side * 1.15)),
    ]);
    const g = new T.PlaneGeometry(1, 1, 7, 65),
      { position, uv } = g.attributes;
    const last = vec(0, 0, side);
    for (let k = 0; k < position.count; k++) {
      const u = uv.getX(k) * 2 - 1,
        v = uv.getY(k);
      const p = curve.getPointAt(v),
        tan = curve.getTangentAt(v);
      const dir = vec(tan.y, -tan.x, 0).normalize();
      p.addScaledVector(dir, u * 1.83);
      p.addScaledVector(last, 0.36 * (1 - u * u));
      position.setXYZ(k, p.x, p.y, p.z);
    }
    g.computeVertexNormals();
    add(bag, g, blue);
    for (const edge of [-1, 1]) {
      const line = [];
      for (let i = 0; i < 42; i++) {
        const v = i / 41,
          p = curve.getPointAt(v),
          t = curve.getTangentAt(v);
        p.addScaledVector(vec(t.y, -t.x, 0).normalize(), 1.68 * edge);
        p.z += 0.16 * side;
        line.push(p.toArray());
      }
      cord(bag, ink, line, 0.11);
    }
    for (const point of [left, right]) {
      const pin = add(
        bag,
        new T.SphereGeometry(0.46, 14, 9),
        brass,
        point.x,
        point.y - 4.9,
        point.z + side * 1.56,
      );
      pin.scale.z = 0.31;
    }
  }
  const motif = paint(896, 712, (g, w, h) => {
    // A two-colour harbour print on unbleached canvas.
    g.fillStyle = '#bf5328';
    g.beginPath();
    g.arc(542, 246, 134, 0, tau);
    g.fill();
    g.fillStyle = '#112f3c';
    for (const [x, y, dx] of [
      [218, 241, 144],
      [470, 168, 213],
      [694, 309, 106],
    ]) {
      g.fillRect(x, y + 28, 16, 325 - y + 128);
      g.fillRect(x - 55, y + 28, dx + 55, 13);
      g.fillRect(x + dx - 39, y + 38, 3, 67);
      g.beginPath();
      g.moveTo(x - 54, y + 31);
      g.lineTo(x + 10, y - 17);
      g.lineTo(x + dx, y + 33);
      g.lineWidth = 5;
      g.strokeStyle = '#112f3c';
      g.stroke();
    }
    for (let i = 0; i < 9; i++)
      g.fillRect(89 + 79 * i, 397 - (i % 3 === 1 ? 68 : 0), 75, i % 3 === 1 ? 131 : 63);
    g.beginPath();
    g.moveTo(47, 465);
    g.lineTo(847, 465);
    g.lineTo(747, 536);
    g.lineTo(111, 536);
    g.fill();
    for (let i = 0; i < 4; i++) g.fillRect(134 + 21 * i, 549 + 12 * i, 615 - 42 * i, 4);
    text(g, 'H A R B O U R', w / 2, 688, 66, '#182e35', 840);
    g.globalCompositeOperation = 'destination-out';
    grain(g, w, h, 29000, 0.35);
  });
  const logo = basic(motif, { transparent: true, depthWrite: false, opacity: 0.9, side: T.DoubleSide });
  // Even spacing across the broad, flat front, following the actual fabric folds.
  const patch = new T.PlaneGeometry(1, 1, 68, 52);
  for (let k = 0; k < patch.attributes.position.count; k++) {
    const u = patch.attributes.uv.getX(k) * 2 - 1,
      v = patch.attributes.uv.getY(k);
    const a = Math.asin(Math.sign(u) * Math.pow(Math.abs(0.616 * u), 1 / 0.49));
    const p = profile(a, 0.266 + v * 0.526);
    patch.attributes.position.setXYZ(k, p.x, p.y, p.z + 0.18);
  }
  patch.computeVertexNormals();
  add(bag, patch, logo);
  shadow(bag, 0, 0, 86, 51, 0.94);
  shadow(bag, -1, 0, 68, 29, 0.93);
  // This fabric carries stitched-in vertex colours. The other solids can share draw calls.
  bakeSet(bag, (m) => !m.material.vertexColors);
  return bag;
}

function parcel(parent) {
  const kraft = paint(384, 256, (g, w, h) => {
    const shade = g.createLinearGradient(0, 0, w * 0.16, h);
    shade.addColorStop(0, '#af7a54');
    shade.addColorStop(0.19, '#bb855e');
    shade.addColorStop(0.84, '#a97855');
    shade.addColorStop(1, '#936042');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = 'rgba(72,45,32,' + rand() * 0.065 + ')';
      g.fillRect(x, 0, 1, h);
    }
    grain(g, w, h, 18000, 0.13);
  });
  const cardboard = std(0xf8e4cb, { map: kraft });
  const tape = std(0xe0b779, { roughness: 0.45 });
  const mailer = place(parent, 34, 0, -10, -0.21);
  const invoice = dynamic(472, 432);
  for (let j = 0; j < 2; j++) {
    const carton = place(mailer, 1 - j * 3, 12 + 24 * j, -j * 1.6, j * 0.11);
    box(carton, cardboard, 0, 0, 0, 36, 23.9, 24);
    box(carton, tape, 5, 0.01, 0, 4.5, 24.04, 24.1);
    box(carton, dark, 0, 10.27, 12.05, 35.98, 0.18, 0.07);
    box(carton, cardboard, 0, 11.09, 12.18, 36.22, 1.45, 0.34);
    if (j === 0) {
      // Two handling arrows and a printed batch stamp on the lower carton.
      const stamp = paint(222, 123, (g, w, h) => {
        g.fillStyle = '#372722';
        for (const x of [35, 84]) {
          g.beginPath();
          g.moveTo(x - 19, 56);
          g.lineTo(x, 23);
          g.lineTo(x + 19, 56);
          g.fill();
          g.fillRect(x - 5, 50, 10, 44);
        }
        g.fillRect(13, 96, 91, 5);
        for (let x = 131; x < 219; x += 4) g.fillRect(x, 31, 1 + rand() * 2.8, 48);
        text(g, 'AL  034', 174, 102, 20, '#362723');
      });
      add(
        carton,
        new T.PlaneGeometry(11, 6.4),
        basic(stamp, { transparent: true, opacity: 0.74 }),
        -8,
        -5,
        12.12,
      );
    }
    if (j === 1) add(carton, new T.PlaneGeometry(23, 19.3), basic(invoice.map), 5, -0.7, 12.11);
  }
  shadow(mailer, 0, 1, 60, 42, 0.91);
  bakeSet(mailer);
  canvasBag(parent);
  return ({ charge }) =>
    invoice.refresh(charge, (g, w, h) => {
      g.fillStyle = '#e9d5b0';
      g.fillRect(0, 0, w, h);
      const ink = '#30251b';
      text(g, 'I M P O R T', w / 2, 86, 47, ink, 800);
      g.fillStyle = ink;
      g.fillRect(50, 117, w - 100, 3);
      text(g, charge ? '$' + charge : 'USD', w / 2, 270, charge ? 147 : 108, ink, 805);
      for (let x = 57; x < w - 57; x += 7) g.fillRect(x, 306, 1 + rand() * 5, 65);
      grain(g, w, h, 17000, 0.12);
    });
}

function ledger(parent, photo) {
  // Folded garment, thermal printer, and a short audit trail on the same desk.
  const knit = place(parent, -19, 0, -9, 0.14);
  const label = jumper(knit, photo, 0.771);
  const receipt = dynamic(632, 836);
  const machine = place(parent, 23, 0, 4, -0.163);
  const graphite = std(0x142326, { roughness: 0.53 });
  const bezel = std(0x333432, { metalness: 0.27, roughness: 0.54 });
  shadow(machine, 0, 0, 64, 49, 0.95);
  shadow(machine, 0, 1, 48, 31, 0.92);
  box(machine, dark, 0, 4, 0, 38, 7.9, 24);
  box(machine, graphite, 0, 8.5, 0, 38.54, 10, 24.37);
  box(machine, bezel, 0, 12, 0, 38.69, 1, 24.71);
  box(machine, graphite, 0, 14, 0, 38.54, 3, 24.65);
  box(machine, dark, 0, 15.5, -0.88, 34, 1.12, 6.5);
  const steel = std(0x91866b, { metalness: 0.6 });
  const status = basic(null, { color: 0x8aefb0 });
  add(machine, new T.PlaneGeometry(2.68, 0.7), status, 14, 8, 12.25);
  for (let i = 0; i < 11; i++) box(machine, dark, -12 + i * 0.8, 7, 12.225, 0.45, 4, 0.04);
  for (const z of [-3.5, 2.1]) {
    const axis = add(machine, new T.CylinderGeometry(0.72, 0.72, 33, 24), steel, 0, 16, z);
    axis.rotation.z = Math.PI / 2;
  }
  const ribbon = new T.PlaneGeometry(32, 43, 28, 72);
  const paperGroup = place(machine, 0, 15.88, -0.29);
  const page = add(paperGroup, ribbon, basic(receipt.map, { side: T.DoubleSide }));
  const { position, uv } = ribbon.attributes;
  const points = [];
  for (let k = 0; k < position.count; k++) {
    points.push([uv.getX(k) * 2 - 1, uv.getY(k)]);
  }
  bakeSet(machine, (m) => m !== page);
  return ({ size, price }, s, t) => {
    label(size || '25%', size ? '$36' : 'OFF');
    const displayed = price;
    receipt.refresh('' + size + displayed, (g, w, h) => {
      const ink = '#172c32';
      const l = g.createLinearGradient(0, 0, 0, h);
      l.addColorStop(0, '#dfc7a3');
      l.addColorStop(0.14, '#f6e9cd');
      l.addColorStop(0.74, '#e6d7b8');
      l.addColorStop(1, '#998369');
      g.fillStyle = l;
      g.fillRect(0, 0, w, h);
      text(g, 'PRICE HISTORY', w / 2, 108, 57, ink, 810);
      text(g, size ? 'EVERYDAY KNIT   /   ' + size : 'EVERYDAY KNIT', w / 2, 179, 38, ink, 740);
      g.strokeStyle = ink;
      g.setLineDash([8, 7]);
      g.lineWidth = 3;
      for (let y of [220, 522]) {
        g.beginPath();
        g.moveTo(59, y);
        g.lineTo(w - 59, y);
        g.stroke();
      }
      for (const [row, [note, p]] of [
        ['Earlier', 48],
        ['Saved', 36],
        ['Now', displayed],
      ].entries()) {
        if (!p) continue;
        const y = 319 + 125 * row + (row === 2 ? 50 : 0);
        text(g, note, 65, y, 60, ink, 660, 'Manrope', 'left');
        text(g, '$' + p, w - 60, y, 72, row === 2 && p !== 36 ? '#983d1e' : ink, 820, 'Manrope', 'right');
      }
      for (let x = 98; x < w - 98; x += 8) g.fillRect(x, 687, 1 + rand() * 6, 59);
      grain(g, w, h, 18000, 0.16);
    });
    const feed = step(57.4, 60.8, s);
    for (let k = 0; k < points.length; k++) {
      const [u, v] = points[k];
      const bend = Math.pow(v, 2);
      const pos = 43 * v - 17 * (1 - feed);
      const flex = 1.78 * Math.sin(t * 1.46 + v * 1.62 + u * 0.32) * bend;
      const tear = (k % 2) * 0.235 * step(0.982, 1, v);
      position.setXYZ(
        k,
        16 * u + 0.69 * bend,
        pos - tear + 0.34 * u * bend,
        -4.21 * bend + 0.54 * Math.sin(v * 8) + 0.41 * u * u + flex,
      );
    }
    position.needsUpdate = true;
    status.color.setHex(!displayed || displayed === 36 ? 0x83fbd2 : 0xffac57);
  };
}

export function display(index, parent, photo) {
  const root = place(parent, knitX + index * stride, counter, knitZ);
  const render = [stock, tea, parcel, ledger][index](root, photo);
  return { root, render };
}
