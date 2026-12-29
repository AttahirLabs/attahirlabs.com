// Optional art export, separate from the site build. Requires Playwright
// Chromium with WebGL and sharp. Start "node tests/preview.mjs" first, then
// run "node tools/render-product-layers.cjs [output directory]". Only the
// six transparent WebPs are shipped. Product pages never load Three.js.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path'),
  sharp = require('sharp');
async function exportLayers() {
  const port = Number(process.env.SITE_TEST_PORT || 8891);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid SITE_TEST_PORT');
  const base = 'http://127.0.0.1:' + port + '/',
    out = path.resolve(process.argv[2] || path.join(__dirname, '../assets/district/products'));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--enable-gpu', '--disable-background-networking'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1200, height: 900 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    });
    p.on('pageerror', (e) => console.error(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 100));
    });
    await p.addInitScript(() => (window.ATTAHIR_ANALYTICS_DISABLED = true));
    await p.route('**/*', (r) =>
      r.request().method() === 'GET' &&
      (r.request().url().startsWith(base) ||
        r
          .request()
          .url()
          .startsWith('blob:' + base))
        ? r.continue()
        : r.abort(),
    );
    const index = await p.goto(base + 'apps/');
    if (!index.ok()) throw Error('Start the local site preview first.');
    await p.evaluate(async () => {
      await document.fonts.ready;
      await document.fonts.load('700 40px Manrope');
    });
    const assets = await p.evaluate(async () => {
      const T = await import('/assets/commerce/vendor/three.module.min.js');
      const { display } = await import('/assets/district/displays.js');
      const { add, paint, basic, box, std, vec, grain } = await import('/assets/district/kit.js');
      const w = 900,
        h = 600;
      const render = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      render.setSize(w * 2, h * 2);
      render.setClearColor(0, 0);
      render.outputColorSpace = T.SRGBColorSpace;
      const knit = await new T.TextureLoader().loadAsync('/assets/district/sweater.webp');
      knit.colorSpace = T.SRGBColorSpace;
      const cam = new T.PerspectiveCamera(24, w / h, 0.35, 1500);
      const scene = new T.Scene();
      scene.add(new T.HemisphereLight(0xfff2e5, 0xc3c7cb, 1.36));
      const sun = new T.DirectionalLight(0xffedd5, 1.47);
      sun.position.set(-2, 4, 3);
      scene.add(sun);
      const key = new T.PointLight(0xffdbad, 13900, 230, 2),
        rim = new T.PointLight(0xffbf7a, 5250, 150, 2);
      key.position.set(-32, 93, 77);
      rim.position.set(52, 66, -22);
      scene.add(key, rim);
      const state = { tea: 18, charge: 12, size: 'M', price: 36, backplate: false };
      const brushed = std(0xba8347, { metalness: 0.64, roughness: 0.31 }),
        edges = std(0xe9bd75, { metalness: 0.56, roughness: 0.24 }),
        metal = std(0x153131),
        dark = std(0x101e21);
      const solid = (g, m, r, y, len, rt = r) => add(g, new T.CylinderGeometry(rt, r, len, 96), m, 0, y, 0);
      const pipe = (g, m, r, a, b) => {
        const v = b.clone().sub(a),
          obj = solid(g, m, r, 0, v.length());
        obj.position.copy(a).lerp(b, 0.5);
        obj.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
        return obj;
      };
      const shadow = (g, x, z, width, depth, opacity) => {
        const tex = paint(256, 256, (ctx, w, h) => {
          let grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
          grad.addColorStop(0, '#090403');
          grad.addColorStop(0.5, 'rgba(10,6,2,.79)');
          grad.addColorStop(1, 'rgba(10,6,2,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        });
        let mesh = add(
          g,
          new T.PlaneGeometry(width, depth),
          basic(tex, { transparent: true, opacity, depthWrite: false }),
          x,
          0.02,
          z,
        );
        mesh.rotation.x = -Math.PI / 2;
      };
      function lamp(parent) {
        const lamp = new T.Group();
        lamp.position.x = 10;
        parent.add(lamp);
        shadow(lamp, -3, 0, 74, 50, 0.89);
        shadow(lamp, 0, 0, 46, 40, 0.92);
        solid(lamp, metal, 15, 1, 2);
        solid(lamp, brushed, 15, 2.3, 2.2, 13.9);
        solid(lamp, edges, 13.8, 3.45, 0.35);
        solid(lamp, metal, 13.65, 4.2, 1.3, 12.2);
        solid(lamp, brushed, 5.4, 5.8, 2, 3.7);
        solid(lamp, edges, 3.9, 7.1, 1.1);
        const a = vec(0, 6, 0),
          b = vec(8, 39, 0),
          c = vec(-22, 53, 0),
          d = vec(-22, 49, 0);
        for (const s of [-1, 1]) {
          const k = vec(0, 0, s * 1.68);
          pipe(lamp, brushed, 0.77, a.clone().add(k), b.clone().add(k));
          pipe(lamp, edges, 0.63, b.clone().add(k), c.clone().add(k));
        }
        for (const v of [a, b, c]) {
          let base = solid(lamp, brushed, 2.72, 0, 6);
          base.rotation.x = Math.PI / 2;
          base.position.copy(v);
          for (const s of [-1, 1]) {
            const cap = solid(lamp, edges, 1.34, 0, 0.51);
            cap.rotation.x = Math.PI / 2;
            cap.position.copy(v);
            cap.position.z = 3.1 * s;
          }
        }
        pipe(lamp, metal, 2, c, d);
        const hood = new T.Group();
        lamp.add(hood);
        hood.position.copy(d);
        hood.rotation.z = -0.32;
        hood.rotation.x = -0.24;
        const shade = std(0x1d5f4e, { metalness: 0.47, roughness: 0.27 });
        const bell = new T.LatheGeometry(
          [
            [0, 1],
            [3.3, 1],
            [4.2, 0],
            [4.7, -2],
            [9, -3],
            [12.5, -5.2],
            [15, -9],
            [16, -13],
            [16, -15],
          ]
            .reverse()
            .map((a) => new T.Vector2(...a)),
          96,
        );
        add(hood, bell, shade);
        const inside = add(hood, bell, basic(null, { color: 0xffda92, side: T.BackSide }));
        inside.scale.setScalar(0.98);
        const rim = add(hood, new T.TorusGeometry(16, 0.43, 12, 96), edges, 0, -15, 0);
        rim.rotation.x = Math.PI / 2;
        add(hood, new T.SphereGeometry(4.4, 32, 24), basic(null, { color: 0xfff4da }), 0, -13, 0);
        const glow = new T.PointLight(0xffd384, 3000, 72);
        glow.position.set(0, -17, 0);
        hood.add(glow);
        const parcel = new T.Group();
        parent.add(parcel);
        parcel.position.set(-24, 0, 4);
        parcel.rotation.y = 0.25;
        const card = std(0xb88658, { roughness: 0.95 });
        shadow(parcel, 0, 0, 59, 37, 0.91);
        box(parcel, card, 0, 6.5, 0, 25, 13, 16);
        box(parcel, std(0xe3c292), 0, 6.7, 0, 4.5, 13.5, 16.3);
        const label = paint(400, 230, (g) => {
          g.fillStyle = '#fff0d5';
          g.fillRect(0, 0, 400, 230);
          g.fillStyle = '#082836';
          g.font = '800 56px Manrope';
          g.fillText('#1042', 29, 95);
          for (let j = 30; j < 368; j += 10) g.fillRect(j, 130, 1 + (j % 7), 65);
        });
        add(parcel, new T.PlaneGeometry(14, 8), basic(label), -3.8, 6.5, 8.23);
        lamp.rotation.y = -0.32;
      }

      function accessibility(root) {
        const rig = new T.Group();
        root.add(rig);
        const aluminum = std(0x556165, { metalness: 0.75, roughness: 0.4 });
        rig.rotation.y = -0.16;
        rig.position.z = -3;
        shadow(rig, 0, 4, 114, 68, 0.9);
        box(rig, aluminum, 0, 1, 0, 36, 2, 19);
        box(rig, metal, 0, 10, -2, 13, 18, 3);
        const monitor = new T.Group();
        rig.add(monitor);
        monitor.position.y = 34;
        monitor.rotation.x = -0.077;
        const face = new T.Shape();
        const rect = (x, y, W, H, r) => {
          face.moveTo(x + r, y);
          face.lineTo(x + W - r, y);
          face.quadraticCurveTo(x + W, y, x + W, y + r);
          face.lineTo(x + W, y + H - r);
          face.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
          face.lineTo(x + r, y + H);
          face.quadraticCurveTo(x, y + H, x, y + H - r);
          face.lineTo(x, y + r);
          face.quadraticCurveTo(x, y, x + r, y);
        };
        rect(-39, -24, 78, 48, 2.6);
        add(
          monitor,
          new T.ExtrudeGeometry(face, {
            depth: 2.1,
            bevelEnabled: true,
            bevelSize: 0.32,
            bevelThickness: 0.2,
            bevelSegments: 5,
          }),
          aluminum,
          0,
          0,
          -1.3,
        );
        add(monitor, new T.ShapeGeometry(face), dark, 0, 0, 1.07);
        const screen = paint(1300, 740, (g, w, h) => {
          g.fillStyle = '#faf8ed';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#0e2935';
          g.fillRect(0, 0, w, 105);
          for (let i = 0; i < 3; i++) {
            g.fillStyle = ['#95eedc', '#ffd496', '#bbcff7'][i];
            g.beginPath();
            g.arc(65 + i * 54, 54, 13, 0, 7);
            g.fill();
          }
          g.fillStyle = '#2b4c52';
          g.beginPath();
          g.roundRect(317, 23, 670, 59, 25);
          g.fill();
          g.fillStyle = '#f4f8f4';
          g.font = '600 31px Manrope';
          g.fillText('store  /  contact', 528, 63);
          g.fillStyle = '#081e30';
          g.font = '800 79px Manrope';
          g.fillText('Contact us', 132, 254);
          g.font = '730 50px Manrope';
          g.fillText('Email address', 137, 365);
          g.beginPath();
          g.roundRect(135, 401, 1020, 124, 13);
          g.fillStyle = 'white';
          g.fill();
          g.lineWidth = 8;
          g.strokeStyle = '#017462';
          g.stroke();
          g.fillStyle = '#073528';
          g.fillRect(179, 428, 5, 70);
          g.fillStyle = '#006859';
          g.beginPath();
          g.roundRect(135, 575, 290, 98, 13);
          g.fill();
          g.fillStyle = '#fff';
          g.font = '700 43px Manrope';
          g.fillText('Send', 227, 641);
          grain(g, w, h, 15000, 0.03);
        });
        add(monitor, new T.PlaneGeometry(74, 42.12), basic(screen), 0, 0.35, 1.18);
        const keys = new T.Group();
        root.add(keys);
        keys.position.set(-6, 1.4, 15);
        keys.rotation.y = 0.12;
        shadow(keys, 0, 0, 89, 19, 0.82);
        box(keys, aluminum, 0, 0, 0, 51, 1.57, 10.3);
        for (let j = -1; j <= 1; j++)
          for (let i = -7; i <= 7; i++) box(keys, dark, i * 3.22, 0.97, j * 3.1, 2.85, 0.68, 2.5);
        const tick = new T.Group();
        root.add(tick);
        tick.position.set(29, 15, 11);
        tick.rotation.y = 0.07;
        const disc = solid(tick, metal, 11, 0, 2.7);
        disc.rotation.x = Math.PI / 2;
        add(tick, new T.TorusGeometry(11, 0.49, 12, 72), edges, 0, 0, 1.15);
        const check = basic(null, { color: 0x9af5cb });
        const pts = [vec(-5, 0.2, 1.7), vec(-1.75, -3.5, 1.7), vec(5.1, 4.2, 1.7)];
        pipe(tick, check, 1.15, pts[0], pts[1]);
        pipe(tick, check, 1.15, pts[1], pts[2]);
        for (const point of pts) add(tick, new T.SphereGeometry(1.15, 16, 12), check, ...point.toArray());
      }
      // Width in scene units, target height and horizontal offset, pitch and yaw.
      const results = [];
      for (const [id, width, Y, X, pitch, yaw] of [
        ['stockclearance', 132, 29, 0, 0.116, 0.015],
        ['shelflife', 117, 25, 1, 0.125, 0.07],
        ['tariffshield', 148, 35.3, 6, 0.13, 0.102],
        ['storechronicle', 128, 30, 0, 0.135, 0.07],
        ['accessshield', 124, 29, 0, 0.148, 0.055],
        ['warrantytracker', 115, 28, -6, 0.173, 0.05],
      ]) {
        const i = ['stockclearance', 'shelflife', 'tariffshield', 'storechronicle'].indexOf(id);
        const base = new T.Group();
        scene.add(base);
        if (i !== -1) {
          const product = display(i, base, knit);
          product.root.position.set(0, 0, 0);
          // The homepage displays sizes S and L on either side of the M.
          if (id === 'stockclearance')
            for (const variant of product.root.children.slice(1)) variant.visible = false;
          product.render(state, 66, 1.75);
          if (id === 'storechronicle') {
            // Keep the tour's live receipt printer and show the Canvas Tee in this example.
            const [knitStack, printer] = product.root.children;
            knitStack.visible = false;
            printer.position.x = 18;
            const rail = new T.Group();
            base.add(rail);
            rail.position.set(-18, 0, -8);
            rail.rotation.y = 0.164;
            shadow(rail, 0, 3, 71, 53, 0.93);
            const fabric = paint(420, 160, (g, w, h) => {
              g.fillStyle = '#1a3642';
              g.fillRect(0, 0, w, h);
              grain(g, w, h, 13000, 0.45);
              for (let x = 0; x < w; x += 4) {
                g.fillStyle = '#e9f8f60b';
                g.fillRect(x, 0, 1, h);
              }
            });
            const cloth = std(0xfdfaf8, { map: fabric });
            for (let layer = 0; layer < 3; layer++) {
              const shape = new T.Shape();
              shape.moveTo(-18, -3.5);
              shape.lineTo(18, -3.5);
              shape.bezierCurveTo(22, -3.5, 23, -2, 23, 0);
              shape.bezierCurveTo(23, 3, 22, 3.5, 18, 3.5);
              shape.lineTo(-18, 3.5);
              shape.bezierCurveTo(-22, 3.5, -23, 2, -23, 0);
              shape.bezierCurveTo(-23, -3, -21, -3.5, -18, -3.5);
              const geo = new T.ExtrudeGeometry(shape, {
                depth: 29,
                bevelThickness: 0.45,
                bevelSize: 0.5,
                bevelSegments: 6,
                steps: 6,
              });
              const uv = geo.attributes.uv;
              const pos = geo.attributes.position;
              for (let k = 0; k < uv.count; k++) {
                let x = pos.getX(k),
                  y = pos.getY(k),
                  z = pos.getZ(k);
                uv.setXY(k, x / 48 + 0.5, (y + 4) / 8);
                pos.setY(
                  k,
                  y +
                    0.38 * Math.sin(0.21 * x + 0.07 * z + layer) +
                    0.084 * Math.cos(0.52 * z + 0.6 * x + layer),
                );
              }
              geo.computeVertexNormals();
              const fold = add(rail, geo, cloth, -1.7 * layer, 4 + layer * 7.91, -14);
              fold.rotation.y = (1 - layer) * 0.046;
            }
            const price = paint(480, 480, (g) => {
              g.fillStyle = '#f8eacb';
              g.fillRect(0, 0, 480, 480);
              g.fillStyle = '#152f34';
              g.textAlign = 'center';
              g.font = '800 48px Manrope';
              g.fillText('CANVAS TEE', 240, 108);
              g.font = '800 144px Manrope';
              g.fillText('$36', 240, 304);
              for (let k = 52; k < 432; k += 8) g.fillRect(k, 364, 1 + (k % 7), 65);
            });
            const ticket = add(rail, new T.PlaneGeometry(16.8, 16.8), basic(price), -4, 15.5, 16);
            ticket.rotation.z = 0.055;
            let receipt;
            printer.traverse((mesh) => {
              const canvas = mesh.material?.map?.image;
              if (canvas?.width === 632 && canvas.height === 836) receipt = mesh;
            });
            if (!receipt) throw Error('Missing price label');
            const map = receipt.material.map,
              g = map.image.getContext('2d');
            g.fillStyle = '#f6e9cd';
            g.fillRect(69, 136, 495, 58);
            g.fillStyle = '#172c32';
            g.textAlign = 'center';
            g.font = '740 39px Manrope';
            g.fillText('CANVAS TEE   /   M', 316, 179);
            map.needsUpdate = true;
          }
        } else if (id === 'accessshield') accessibility(base);
        else if (id === 'warrantytracker') lamp(base);
        else throw Error('Missing scene: ' + id);
        const dist = width / cam.aspect / 2 / Math.tan((cam.fov * Math.PI) / 360);
        cam.position.set(
          X + dist * Math.sin(yaw),
          Y + dist * Math.sin(pitch),
          dist * Math.cos(pitch) * Math.cos(yaw),
        );
        cam.lookAt(X, Y, 0);
        cam.updateMatrixWorld();
        render.render(scene, cam);
        results.push([id, render.domElement.toDataURL('image/png').split(',')[1]]);
        scene.remove(base);
      }
      return results;
    });
    for (const [name, url] of assets) {
      const input = Buffer.from(url, 'base64');
      const meta = await sharp(input)
        .resize(900, 600)
        .webp({ quality: 93, alphaQuality: 94, effort: 6 })
        .toFile(path.join(out, name + '.webp'));
      console.log(name, meta.width, meta.height, meta.size);
    }
  } finally {
    await b.close();
  }
}
if (require.main === module)
  exportLayers().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
