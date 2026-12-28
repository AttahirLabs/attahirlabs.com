import * as T from '../commerce/vendor/three.module.min.js';
import { add, box, basic, paint, std, rand, grain, mix } from './kit.js';
import { bakeSet } from './merge.js';
import { counter, knitX, stride } from './travel.js?v=286bbd7ad888';
import { display } from './displays.js?v=75f839d4a3aa';

export const images = ['tearoom', 'harbor', 'boutique'];
const bronze = std(0xb98046, { metalness: 0.43, roughness: 0.38 });
const night = std(0x151b1c);
const oak = std(0x542e1f);
const rib = std(0x885334);
const warm = basic(null, { color: 0xffdb9e });
const panel = std(0x242622);
const rafter = std(0x372622);
const gold = std(0xe6b873, { metalness: 0.44, roughness: 0.36 });
const edge = -174;
function croppedPhoto(w, h, left, top, right, bottom) {
  const shape = new T.PlaneGeometry(w, h, 20, 6);
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, mix(left, right, uv.getX(i)) / 1672, 1 - mix(bottom, top, uv.getY(i)) / 941);
  return shape;
}

function surfaces() {
  const glow = paint(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [v, a] of [
      [0, 0.99],
      [0.12, 0.51],
      [0.34, 0.174],
      [0.65, 0.038],
      [1, 0],
    ])
      r.addColorStop(v, 'rgba(255,171,74,' + a + ')');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const gloss = basic(glow, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const timber = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#a06442';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1260; i++) {
      const y = rand() * h;
      const length = w * (rand() + 0.4),
        start = rand() * w - 0.4 * w;
      g.beginPath();
      g.moveTo(start, y);
      g.bezierCurveTo(
        start + length * 0.33,
        y - 3 + rand() * 6,
        start + length * 0.65,
        y + 1,
        start + length,
        y + rand() * 13 - 7,
      );
      g.lineWidth = 0.35 + rand() * 1.9;
      g.strokeStyle = rand() < 0.47 ? '#4d1f0a3d' : '#e2ae761e';
      g.stroke();
    }
    grain(g, w, h, 27000, 0.12);
    const l = g.createLinearGradient(0, 0, 0, h);
    for (const [v, c] of [
      [0, '#100608cd'],
      [0.5, '#59241524'],
      [0.89, '#bd814843'],
      [1, '#2c110d55'],
    ])
      l.addColorStop(v, c);
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
  });
  timber.wrapS = T.MirroredRepeatWrapping;
  const wood = std(0xb69c85, { map: timber, roughness: 0.61 });
  const fog = paint(4, 256, (g, w, h) => {
    const gradient = g.createLinearGradient(0, 0, 0, h);
    for (const [t, a] of [
      [0, 0.99],
      [0.2, 0.73],
      [0.42, 0.14],
      [0.62, 0.16],
      [0.78, 0.56],
      [1, 0.98],
    ])
      gradient.addColorStop(t, 'rgba(3,17,25,' + a + ')');
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
  });
  const fade = basic(fog, { transparent: true, depthWrite: false });
  const carton = paint(256, 176, (g, w, h) => {
    const l = g.createLinearGradient(0, 1, 0, h);
    for (const [v, c] of [
      [0, '#543928'],
      [0.18, '#a57554'],
      [0.77, '#94613e'],
      [1, '#613521'],
    ])
      l.addColorStop(v, c);
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b9916b';
    g.fillRect(108, 0, 29, 50);
    g.fillStyle = '#d1c5ab';
    g.fillRect(23, 85, 89, 55);
    g.fillStyle = '#3b2f2a';
    g.fillRect(32, 94, 34, 5);
    for (let x = 32; x < 102; x += 4) g.fillRect(x, 106, 2 * rand() + 0.5, 23);
    grain(g, w, h, 6500, 0.16);
  });
  return { gloss, wood, fade, kraft: std(0xe7c1a3, { map: carton }) };
}

// The first bay is built from the shelves outwards. No cropped worker or
// reflected figure is present in the stockroom, even on the reverse move.
function shelving(root, materials) {
  const { kraft } = materials;
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 58;
    for (let i = 0; i < 5; i++) {
      const y = -41 + i * 26;
      box(root, oak, x, y, -307, 57.8, 1.8, 32);
      box(root, bronze, x, y - 0.69, -290, 57.9, 1.1, 1.6);
      for (let k = 0; k < 3; k++) {
        const height = 12 + rand() * 8;
        const pack = box(
          root,
          k === 0 && i % 2 ? rafter : kraft,
          x - 18 + k * 18.44,
          y + height * 0.5 + 1.05,
          -308 + rand() * 4,
          14 + rand() * 3,
          height,
          23 + rand() * 4,
        );
        pack.rotation.y = rand() * 0.14 - 0.056;
      }
    }
    box(root, night, x - 28, -2, -290, 2.62, 205, 3.25);
    box(root, rib, x - 28.72, -2, -288, 1.13, 205, 0.84);
  }
}
function taskLight(root, x, z, mat, y) {
  // A suspended bell with an emissive diffuser, a brass rim and turned collar.
  const dark = std(0x1f2626, { metalness: 0.39, roughness: 0.41 });
  box(root, night, x, y + 53, z, 0.54, 107, 0.54);
  add(root, new T.CylinderGeometry(2.53, 2.85, 6, 32), bronze, x, y + 11, z);
  add(root, new T.CylinderGeometry(4.18, 13.7, 8.2, 48, 1, true), dark, x, y + 4, z);
  add(root, new T.CylinderGeometry(13.96, 14, 0.62, 48), bronze, x, y - 0.11, z);
  add(root, new T.CylinderGeometry(13.76, 13.79, 0.35, 48), warm, x, y - 0.55, z);
  const gleam = add(root, new T.PlaneGeometry(64, 42), mat.gloss, x, y - 0.67, z + 13.97);
  gleam.renderOrder = 2;
}
function shop(root, j, map, materials) {
  const set = new T.Group();
  set.position.x = knitX + j * stride;
  root.add(set);
  const { wood, fade } = materials;
  const width = stride;
  const timber = j === 1 ? panel : j === 2 ? night : rafter;
  const back = -329;
  box(set, night, 0, -10, back - 6, width + 2, 860, 7);
  if (j === 0) {
    shelving(set, materials);
    box(set, rafter, -172, 0, -293, 130, 386, 24);
    for (let i = 0; i < 8; i++) box(set, rib, -114 - 12 * i, 0, -280, 1.75, 380, 2.5);
  } else {
    const crop = [[0], [140, 0, 1510, 643], [184, 0, 1490, 636], [294, 0, 1491, 642]][j];
    const geo = croppedPhoto(width + 2.4, 143, ...crop);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.pow((pos.getX(i) / width) * 2, 4) * 12);
    add(set, geo, basic(map, { color: j === 2 ? 0xfff7ec : 0xeadbd0 }), 0, 16, back);
  }
  add(set, new T.PlaneGeometry(width + 2, 244), fade, 0, 19, -284);
  for (const side of [-1, 1]) {
    const x = side * (width * 0.5 - 4);
    box(set, timber, x, 5, -294, 9, 274, 80);
    box(set, night, x, 3, -253, 9, 264, 2);
    box(set, bronze, x - side * 3.08, 6, -251, 1.05, 276, 0.63);
    box(set, oak, x, 6, -250, 3, 277, 1);
    for (const y of [-41, -38, 63, 65]) box(set, gold, x, y, -248.97, 8.89, 0.51, 1.12);
  }
  box(set, timber, 0, 93, -283, width, 21, 96);
  box(set, rib, 0, 83, -235, width, 0.62, 4);
  box(set, night, 0, 82, -289, width, 2, 89);
  box(set, warm, 0, 80, -266, width - 25, 0.72, 1.1);
  const top = add(set, new T.PlaneGeometry(width + 0.02, 119), wood, 0, counter, edge - 59.5);
  top.rotation.x = -Math.PI / 2;
  box(set, oak, 0, counter - 2.63, edge - 41, width, 5.2, 82);
  box(set, timber, 0, counter - 62, edge - 42, width, 114, 79);
  box(set, rib, 0, counter - 1.16, edge, width, 2.1, 1.14);
  box(set, bronze, 0, counter - 3.94, edge, width, 0.61, 0.54);
  for (let x of [-74, -25, 25, 74]) box(set, night, x, counter - 44, edge - 1.92, 42, 67, 2.24);
  add(set, new T.PlaneGeometry(width, 34), materials.gloss, 0, counter - 0.39, edge + 1.2).scale.y = 0.26;
  if (j === 0 || j === 2) {
    taskLight(set, -65, -233, materials, 39);
    if (j === 2)
      for (let k = 0; k < 2; k++)
        box(set, materials.kraft, -71, counter + 10 + k * 21, -242, 31, 20, 23).rotation.y = 0.13;
  }
  if (j === 1 || j === 3) taskLight(set, 67, -245, materials, 46);
  bakeSet(set);
  return set;
}

export async function arcade(root, atlas, yieldFrame) {
  const surfacesForAll = surfaces();
  // A dark rear wall carries beyond the end bays on very wide displays.
  box(root, night, knitX + 1.5 * stride, 0, -349, 2600, 1650, 10);
  const sets = [];
  for (let i = 0; i < 4; i++) {
    const set = shop(root, i, atlas[images[i - 1]], surfacesForAll);
    const subject = display(i, root, atlas.sweater);
    sets.push({ set, subject });
    await yieldFrame();
  }
  // Aim the soft key at the current object. The desk and walls remain in place.
  const key = new T.PointLight(0xffdbad, 13500, 230, 2);
  const rim = new T.PointLight(0xffbf7a, 4440, 150, 2);
  root.add(key, rim);
  return (view, route, time, state) => {
    const at = clampPosition(view.ax);
    const sway = Math.sin(time * 0.72);
    key.position.set(at - 32 + sway * 7, 48, -142);
    rim.position.set(at + 52, 21 + 3 * sway, -241);
    const visible = [];
    for (const [i, { set, subject }] of sets.entries()) {
      const center = knitX + i * stride;
      const distance = Math.abs(center - at);
      set.visible = distance < stride * 1.82;
      subject.root.visible = distance < stride * 1.45;
      if (subject.root.visible) subject.render(state, route.s, time);
      if (globalThis.__MC_VERIFY__ && subject.root.visible) visible.push(i);
    }
    return visible;
  };
}
const clampPosition = (x) => Math.min(knitX + stride * 3, Math.max(knitX, x));
