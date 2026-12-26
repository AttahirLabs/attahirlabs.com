import * as T from '../commerce/vendor/three.module.min.js';
import { add, cut, basic, clamp, mix, step, dock, motes, layers, swing } from './craft.js';
// Shape-preserving cubic interpolation; fixed stops are shared in both directions.
function curve(x, pts) {
  const j = pts.findIndex((p) => x <= p[0]);
  if (j === 0 || j === -1) return pts[j === 0 ? 0 : pts.length - 1][1];
  const slope = (i) => (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
  const tangent = (i) => {
    if (i === 0 || i === pts.length - 1) return 0;
    const a = slope(i - 1),
      b = slope(i);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  const [s, a] = pts[j - 1],
    [e, b] = pts[j],
    t = clamp((x - s) / (e - s));
  return mix(a, b, t * t * (3 - 2 * t)) + (e - s) * t * (1 - t) * ((1 - t) * tangent(j - 1) - t * tangent(j));
}
const tex = async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const t = new T.Texture(image);
  t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
function district(scene, poster, reference) {
  // Only the room beyond the opening can write to the canvas.
  const outline = (pts) => pts.map(([x, y]) => new T.Vector2(x, y));
  const contour = new T.Shape(
    outline([
      [-6000, 6000],
      [6000, 6000],
      [6000, -6000],
      [-6000, -6000],
    ]),
  );
  contour.holes.push(
    new T.Path(
      outline([
        [-165, 122],
        [162, 144],
        [161, -149],
        [-164, -149],
      ]),
    ),
  );
  const wall = add(
    scene,
    new T.ShapeGeometry(contour),
    basic(null, { side: T.DoubleSide, colorWrite: false }),
    0,
    0,
    -0.008,
  );
  wall.renderOrder = -10;
  const portal = cut(1440, 960, ['M0 0H1440V960H0Z', '!M939 344 L1266 322 L1265 615 L940 615Z']);
  const mat = basic(poster, {
    transparent: true,
    alphaMap: portal,
    depthWrite: false,
    depthTest: false,
  });
  // Reuse the moving courier in the street film. The doorway has the same
  // registration as the empty moment at 6.7 seconds. Keep occluding pallets.
  const threshold = cut(1440, 960, [
    'M939 495 L946 495 L947 523 L969 523 L980 524 L998 527 L998 544 L1017 547 L1018 600 L1001 604 L996 619 L935 619 Z',
    'M1095 595 L1106 592 L1106 569 L1114 567 L1114 538 L1127 536 L1127 533 L1145 533 L1171 536 L1177 518 L1187 515 L1187 487 L1183 485 L1186 479 L1231 477 L1266 481 L1271 617 L1097 617 Z',
    'M933 619 L1012 614 L1095 607 L1271 599 L1273 633 L933 633 Z',
  ]);
  const alpha = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.enter = alpha;
    s.uniforms.threshold = { value: threshold };
    s.uniforms.clean = { value: reference };
    s.fragmentShader =
      'uniform float enter;uniform sampler2D threshold;uniform sampler2D clean;' +
      s.fragmentShader.replace(
        '#include <alphamap_fragment>',
        `
     vec2 e=min(vMapUv,1.-vMapUv);
     float fade=smoothstep(0.,.07,e.x)*smoothstep(0.,.094,e.y);
     vec2 pixel=(vec2(vMapUv.x,1.-vMapUv.y))*vec2(1440.,960.);
     float outside=texture2D(alphaMap,vAlphaMapUv).g;
     float pallet=texture2D(threshold,vMapUv).g;
     float person=0.;
     if(pixel.x>=984.&&pixel.x<1164.&&pixel.y>=472.&&pixel.y<610.){
       vec2 refUV=(pixel-vec2(939.,320.))/vec2(330.,310.);
       vec3 d=abs(pow(max(texture2D(clean,vec2(refUV.x,1.-refUV.y)).rgb,vec3(0.)),vec3(.4545))-
                  pow(max(diffuseColor.rgb,vec3(0.)),vec3(.4545)));
       float edge=length(d);
       person=smoothstep(.076,.195,edge);
       // Remove spill from the light concrete along the courier's silhouette.
       float floorLight=smoothstep(505.,550.,pixel.y);
       float fringe=floorLight*smoothstep(.12,.24,edge)*(1.-smoothstep(.28,.56,edge));
       diffuseColor.rgb*=1.-fringe*.58;
       person*=1.-smoothstep(604.,610.,pixel.y);
     }
     float sill=smoothstep(565.,602.,pixel.y);
     diffuseColor.rgb*=1.-sill*(1.-pallet)*(1.-outside)*(1.-person)*.33;
     diffuseColor.a*=fade*max(outside,max(sill,max(pallet,person*enter)));
   `,
      );
  };
  const exterior = add(scene, new T.PlaneGeometry(1440, 960), mat, -384, -14, 0);
  exterior.renderOrder = 10;
  const inset = new T.Texture();
  inset.colorSpace = T.SRGBColorSpace;
  inset.generateMipmaps = false;
  inset.minFilter = T.LinearFilter;
  // Using the same sRGB upload path for video frames and photographed plates
  // prevents a material compiled for a still from applying the wrong transfer
  // function when the first video frame becomes available.
  const videoPlate = document.createElement('canvas');
  videoPlate.width = 1440;
  videoPlate.height = 960;
  const ctx = videoPlate.getContext('2d', { alpha: false });
  let lastTime = -1;
  return (p, source) => {
    wall.visible = exterior.visible = p < 0.67;
    if (!exterior.visible) return;
    if (source) {
      if (source instanceof HTMLVideoElement) {
        if (lastTime !== source.currentTime) {
          ctx.drawImage(source, 0, 0, 1440, 960);
          lastTime = source.currentTime;
          inset.image = videoPlate;
          inset.needsUpdate = true;
        }
      } else {
        inset.image = source;
        inset.needsUpdate = true;
      }
      mat.map = inset;
    } else mat.map = poster;
    alpha.value = source ? 1 : 0;
  };
}
export async function makeCamera({ canvas, video, el, streetImage }) {
  // Some in-app browsers expose a canvas without a WebGL context.
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('Use the poster sequence');
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const [outer, room, empty, yarn, reference] = await Promise.all(
    [
      streetImage.currentSrc || streetImage.src,
      ...['warehouse', 'empty', 'knit', 'threshold'].map(
        (name) => new URL(name + '.webp', import.meta.url).href,
      ),
    ]
      .map(tex)
      .concat(document.fonts.load('800 18px Manrope'), document.fonts.ready),
  );
  const cam = new T.PerspectiveCamera(42, 1, 0.08, 9000);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xffefd7, 0xe1af92, 1.6));
  const sun = new T.DirectionalLight(0xfff0d9, 1.85);
  sun.position.set(-2, 4, 3);
  scene.add(sun);
  // Yield between lighting, set construction and texturing so a mouse wheel or
  // swipe can still reach the browser while the camera is getting ready.
  const yieldFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
  const street = district(scene, outer, reference);
  await yieldFrame();
  const tunnel = dock(scene),
    dust = motes(scene);
  await yieldFrame();
  const warehouse = layers(scene, room, empty, yarn),
    tag = await swing(scene, yieldFrame);
  await yieldFrame();
  await renderer.compileAsync(scene, cam);
  const textures = new Set([outer, room, empty, yarn, reference]);
  scene.traverse((object) => {
    if (!object.material) return;
    for (const material of [object.material].flat()) {
      for (const texture of [material.map, material.alphaMap]) if (texture) textures.add(texture);
    }
  });
  let budget = performance.now();
  for (const texture of textures) {
    renderer.initTexture(texture);
    if (performance.now() - budget > 6) {
      await yieldFrame();
      budget = performance.now();
    }
  }
  const hRatio = 2 * Math.tan((21 * Math.PI) / 180);
  let W, H, phone, aspect, heroX, heroY, A, baseX, baseY, homeZ, view, scale;
  function resize() {
    W = el.clientWidth;
    H = el.clientHeight;
    phone = W <= H;
    aspect = W / H;
    scale = Math.min(1.65, devicePixelRatio, Math.sqrt(2250000 / (W * H)));
    if (renderer) {
      renderer.setPixelRatio(scale);
      renderer.setSize(W, H, false);
    }
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    const sw = phone ? Math.min(1.095 * W, 0.646 * H) : Math.min(0.646 * W, 1.3 * H);
    const rh = (1440 * H) / sw;
    homeZ = rh / hRatio;
    heroX = -384 + (phone ? 0 : -0.235 * rh * aspect);
    heroY = -14 + (phone ? 0.19 : 0.009) * rh;
    view = phone ? Math.min(267, Math.max(212, 100 / aspect)) : Math.min(168, Math.max(127, 238 / aspect));
    baseX = phone ? 36 : -16;
    baseY = phone ? 18 + 0.164 * view : 18;
    A = -232 + view / hRatio;
  }
  resize();
  let current = -1;
  function draw(p, t) {
    const v = phone;
    let x, y, z;
    if (p <= 0.54) {
      const z0 = homeZ + 232,
        early = v ? Math.max(A + 128, 175) : 80;
      const rel = curve(p, [
        [0, Math.log(z0)],
        [0.19, Math.log(v ? 1135 : 940)],
        [0.31, Math.log(v ? 620 : 504)],
        [0.401, Math.log(early + 232)],
        [0.505, Math.log(A + 234)],
        [0.54, Math.log(A + 232)],
      ]);
      z = Math.exp(rel) - 232;
      x = curve(p, [
        [0, heroX],
        [0.153, v ? -158 : -338],
        [0.246, v ? -60 : -129],
        [0.33, -22],
        [0.409, baseX + 5],
        [0.54, baseX],
      ]);
      y = curve(p, [
        [0, heroY],
        [0.163, v ? 70 : 43],
        [0.26, v ? 28 : 18],
        [0.35, 14],
        [0.465, baseY - 2],
        [0.54, baseY],
      ]);
    } else {
      const q = step(0.56, 0.805, p),
        r = step(0.83, 0.9, p);
      const magnify = v ? Math.max(18, 13.6 / aspect) : 17.9;
      z =
        -231.0 +
        Math.exp(
          mix(
            mix(Math.log(A + 231.0), Math.log(magnify / hRatio), q),
            Math.log(Math.max(7.9, 5.18 / aspect) / hRatio),
            r,
          ),
        );
      const fraction = (z + 231.0) / (A + 231.0);
      x = 30.17 + (baseX - 30.17) * fraction * (1 - q) + Math.sin(q * Math.PI) * 1.8;
      y = -14.24 + (baseY + 14.24) * fraction * (1 - q) - Math.sin(q * Math.PI) * 0.65;
    }
    const tilt = step(0.02, 0.31, p) * (1 - step(0.31, 0.52, p));
    // Keep enough depth precision on mobile for the eyelet, cord and printed paper.
    cam.near = Math.max(0.12, Math.min(32, (z + 231) * 0.025));
    cam.updateProjectionMatrix();
    cam.position.set(x, y, z);
    cam.rotation.set(0, 0, 0.009 * Math.sin(Math.PI * 2 * tilt) * tilt);
    const isInterior = p < 0.952;
    street(p, video.readyState >= 2 ? video : null);
    tunnel.visible = isInterior && z > -277;
    warehouse(p, t);
    tag(p, t);
    dust.visible = isInterior && p < 0.7;
    dust.material.opacity = 0.6 * step(0.215, 0.37, p) * (1 - step(0.58, 0.69, p));
    dust.position.y = Math.sin(t * 0.45) * 1.3;
    dust.position.x = 5 * Math.sin(t * 0.17);
    if (p < 0.953 || current < 0.953) renderer.render(scene, cam);
    current = p;
  }
  return { draw, resize };
}
