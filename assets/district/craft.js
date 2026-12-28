import * as T from '../commerce/vendor/three.module.min.js';
import { add, box, basic, std, paint, rand, grain } from './kit.js';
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
    box(group, steel, x, 1, -194, 11, 277, 144);
    box(group, steel, x, 1, -42, 11, 277, 24);
    box(group, black, s * 292, 0, -102, 8, 264, 216);
    box(group, steel, s * 209, 0, -51, 111, 276, 6);
    for (let k = 0; k < 6; k++) box(group, bronze, x - s * 6, -107 + k * 43, -14, 1.5, 2, 3);
  }
  box(group, steel, 0, 134, -45, 340, 10, 90);
  for (const s of [-1, 1]) {
    box(group, black, 228 * s, 6, -123, 165, 255, 22);
    box(group, steel, 218 * s, 120, -92, 157, 24, 107);
    box(group, bronze, 151 * s, 37, -52, 8, 198, 9);
  }
  // Recessed shelving and tracks flank the aisle.
  const iron = std(0x15191c, { metalness: 0.58 }),
    rail = std(0x9b4116, { metalness: 0.38 });
  const rafter = std(0x674931, { metalness: 0.38 });
  const scanner = paint(208, 60, (g, w, h) => {
    g.fillStyle = '#fff0d6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0b678';
    g.fillRect(0, 0, 48, h);
    g.fillStyle = '#423022';
    g.font = '900 27px sans-serif';
    g.fillText('B', 14, 41);
    for (let i = 61; i < 193; i += 4) g.fillRect(i, 10, (i % 11) * 0.18 + 1, 32);
    g.fillRect(61, 47, 85, 3);
    g.fillRect(173, 47, 22, 3);
  });
  const locator = std(0xab9382, { map: scanner });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      let z = [-48, -124, -180, -235][k];
      box(group, iron, s * 147, 0, z, 5, 261, 6);
      box(group, bronze, s * 141, 0, z, 2, 260, 2);
      box(group, iron, s * 149, 0, z + 3, 15, 259, 1.25);
      const post = s * 139.75;
      box(group, rafter, post, -2, z + 2, 1.02, 255, 1.5);
      for (let y = -120; y < 116; y += 8.5) box(group, black, post - 0.55 * s, y, z + 1.8, 0.14, 3.8, 0.7);
      if (k > 0) {
        const length = k === 1 ? 50 : 46;
        for (let j = 0; j < 3; j++)
          box(group, steel, 143 * s, -51 + 58 * j, z - 26, 1, Math.hypot(47, length), 1.6).rotation.x =
            Math.atan(length / 47);
      }
    }
    for (let j = 0; j < 4; j++) {
      box(group, rail, s * 142, -81 + j * 58, -185, 21, 6, 126);
      box(group, rail, s * 142, -81 + j * 58, -33, 21, 6, 44);
      box(group, iron, s * 142, -85 + j * 58, -185, 24, 2, 126);
      box(group, iron, s * 142, -85 + j * 58, -33, 24, 2, 44);
      for (let [depth, len] of [
        [-185, 126],
        [-33, 44],
      ]) {
        const level = -81 + j * 58;
        box(group, bronze, 131.18 * s, level - 1.93, depth, 0.32, 1.5, len);
        box(group, rafter, 131.14 * s, level + 2.87, depth, 0.25, 0.66, len);
        for (let idx = 0; idx < len - 18; idx += 34.3) {
          let tz = depth + len * 0.5 - idx - 13;
          const scan = add(group, new T.PlaneGeometry(11.7, 3.1), locator, 131 * s, level + 0.51, tz);
          scan.rotation.y = (-s * Math.PI) / 2;
        }
      }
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
  // Raised covers, suspended conduits and a recessed diffuser cast different
  // silhouettes and occlude the far end of the room at different times.
  const cover = std(0xa09c88, { metalness: 0.48 });
  const halo = paint(128, 64, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      let t = y / (h - 1);
      g.fillStyle = 'rgba(255,173,86,' + 0.43 * Math.pow(1 - Math.abs(2 * t - 1), 4.25) + ')';
      g.fillRect(0, y, w, 1);
    }
    g.globalCompositeOperation = 'destination-in';
    const a = g.createLinearGradient(0, 0, w, 0);
    for (const [t, c] of [
      [0, 0],
      [0.21, 0.97],
      [0.79, 0.97],
      [1, 0],
    ])
      a.addColorStop(t, 'rgba(255,255,255,' + c + ')');
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
  });
  const glow = basic(halo, {
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.66,
  });
  const milk = basic(null, { color: 0xffefd2 });
  for (const x of [-86, 86]) {
    box(group, iron, x - 30, 122, -178, 3.8, 6, 343);
    box(group, rafter, x + 27, 123, -196, 3, 5, 372);
    for (let z = -115; z > -394; z -= 80) {
      box(group, cover, x, 108, z + 4.9, 61, 1.28, 0.52);
      box(group, milk, x, 106.6, z + 3.55, 53.5, 0.59, 0.71);
      box(group, bronze, x, 105.72, z - 3.94, 54.9, 0.7, 0.59);
      for (let i of [-26, 26]) box(group, steel, x + i, 117.5, z, 1.13, 10, 1.13);
      const spill = add(group, new T.PlaneGeometry(87, 22), glow, x, 106.9, z + 5.75);
      spill.renderOrder = 4;
    }
  }
  for (let x of [-112, -105, -41, 36, 40, 44, 112]) {
    const pipe = add(
      group,
      new T.CylinderGeometry(1.28, 1.28, 320, 8),
      Math.abs(x) > 100 ? bronze : steel,
      x,
      115,
      -162,
    );
    pipe.rotation.x = Math.PI / 2;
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
  const plain = std(0xb5937d, { map: gradient }),
    kraft = std(0x9a7c68, { map: carton });
  const cargo = [0xb08564, 0xc19b7b, 0xa38670, 0x805737].map((color) => std(color, { map: carton }));
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++) {
        const h = 24 + rand() * 24;
        const z = [-32, -154, -216][k];
        const tint = cargo[(j + k + (s + 1)) % 4];
        const o = box(
          group,
          [tint, tint, lid, black, (j + k) % 3 === 0 ? tint : plain, plain],
          s * 144,
          -78 + j * 58 + h / 2,
          z,
          22,
          h,
          37 + rand() * 6,
        );
        o.rotation.y = rand() * 0.075 - 0.037;
        box(group, tape, s * 144, -78 + j * 58 + h + 0.051, z, 2.5, 0.12, 37);
        if ((j + k) % 3) {
          const dz = o.scale.z * 0.5 + 0.09;
          const label = add(
            group,
            new T.PlaneGeometry(6.2, 2.4),
            locator,
            s * 144 + dz * Math.sin(o.rotation.y) + s * 5,
            -80 + j * 58 + h,
            z + dz + 0.32,
          );
          label.rotation.y = o.rotation.y;
        }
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
    [-115, -36, 42, 2],
    [116, -36, 41, 2],
    [112, -136, 40, 4],
    [-114, -140, 45, 3],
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
      box(g, tape, 0, h / 2 + 0.03, 0, b * 0.12, 0.08, d - 0.28);
      box(g, bronze, 0, h / 2 + 0.08, 0, 0.25, 0.04, d - 0.29);
      if (i % 3 !== 2) {
        box(g, tape, 0, h * 0.382, d * 0.5 + 0.08, b * 0.111, h * 0.235, 0.16);
        box(g, bronze, 0, h * 0.376, d * 0.5 + 0.175, 0.196, h * 0.249, 0.092);
      }
      box(g, oak, 0, -h * 0.5 + 0.24, d * 0.5 + 0.028, b * 0.99, 0.51, 0.079);
      if (front === plain) {
        const sticker = add(
          g,
          new T.PlaneGeometry(b * 0.302, h * 0.121),
          locator,
          (i % 2 ? -0.22 : 0.21) * b,
          0.25 * h,
          d * 0.5 + 0.116,
        );
        sticker.rotation.z = 0.045 - i * 0.035;
      }
      y += h;
    }
  }
  // Steel frame and cartons beneath the display bench.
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
  // Soft shadows on the loading deck and small glints from the task lights
  // are evaluated in room space. They do not track the camera.
  const ambient = new Set();
  group.traverse((object) => {
    for (const m of [object.material].flat()) {
      if (!m?.isMeshStandardMaterial || ambient.has(m)) continue;
      ambient.add(m);
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 shelfPoint;\n' +
          shader.vertexShader.replace(
            '#include <worldpos_vertex>',
            `
          #include <worldpos_vertex>
          shelfPoint=(modelMatrix*vec4(transformed,1.)).xyz;
        `,
          );
        shader.fragmentShader =
          'varying vec3 shelfPoint;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec3 q=shelfPoint;
          float beam=1.-smoothstep(6.,113.,abs(q.z+143.));
          float phase=mod(q.y+78.,58.);
          float recess=smoothstep(114.,139.,abs(q.x));
          float tone=mix(.94,1.04,beam);
          tone*=1.-recess*(.57*(1.-smoothstep(0.,14.,phase))+.34*smoothstep(31.,54.,phase));
          tone*=1.-.51*smoothstep(79.,143.,abs(q.x))*(1.-smoothstep(-131.,-112.,q.y));
          float floorlight=1.-smoothstep(0.,105.,abs(q.x));
          float top=abs(q.x);
          float shade=1.-smoothstep(2.,110.,abs(q.y-97.));
          vec3 n=inverseTransformDirection(normal,viewMatrix);
          float rise=clamp(n.y+.18,0.,1.);
          float fl=clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
          float sheen=fl*fl*(.18+.45*rise)*beam;
          outgoingLight*=max(.22,tone);
          outgoingLight+=vec3(.086,.048,.026)*sheen;
          outgoingLight+=vec3(.085,.046,.022)*floorlight*beam*rise*(1.-smoothstep(-127.,-117.,q.y));
          outgoingLight+=vec3(.018,.014,.009)*shade*(1.-smoothstep(0.,65.,abs(top-86.)))*beam;
          #include <opaque_fragment>
        `,
          );
      };
    }
  });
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
