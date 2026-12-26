import { arcade, images } from './arcade.js';
import { shopCamera } from './travel.js';
import { focusPass } from './lens.js';
import { bakeSet } from './merge.js';
import * as T from '../commerce/vendor/three.module.min.js';
import { add, cut, basic, clamp, mix, step, dock, motes, layers, swing } from './craft.js?v=ce40b8fac6d5';
import { crossing } from './porter.js';
import { path, crane } from './journey.js';
import { poseFor } from './gesture.js';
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
  // The rolling door, sill and pallets occlude a fully articulated porter inside the dock.
  const threshold = cut(1440, 960, [
    'M939 495 L946 495 L947 523 L969 523 L980 524 L998 527 L998 544 L1017 547 L1018 600 L1001 604 L996 619 L935 619 Z',
    'M1095 595 L1106 592 L1106 569 L1114 567 L1114 538 L1127 536 L1127 533 L1145 533 L1171 536 L1177 518 L1187 515 L1187 487 L1183 485 L1186 479 L1231 477 L1266 481 L1271 617 L1097 617 Z',
    'M933 619 L1012 614 L1095 607 L1271 599 L1273 633 L933 633 Z',
  ]);
  const reveal = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.openDoor = reveal;
    s.uniforms.threshold = { value: threshold };
    s.uniforms.clean = { value: reference };
    s.fragmentShader =
      'uniform float openDoor;uniform sampler2D threshold;uniform sampler2D clean;' +
      s.fragmentShader.replace(
        '#include <alphamap_fragment>',
        `
     vec2 e=min(vMapUv,1.-vMapUv);
     float fade=smoothstep(0.,.07,e.x)*smoothstep(0.,.094,e.y);
     vec2 pixel=(vec2(vMapUv.x,1.-vMapUv.y))*vec2(1440.,960.);
     float outside=texture2D(alphaMap,vAlphaMapUv).g;
     float pallet=texture2D(threshold,vMapUv).g;
     vec2 refUV=(pixel-vec2(939.,320.))/vec2(330.,310.);
     if(all(greaterThanEqual(refUV,vec2(0.)))&&all(lessThanEqual(refUV,vec2(1.)))){
       float inside=smoothstep(940.,954.,pixel.x)*(1.-smoothstep(1248.,1265.,pixel.x))*smoothstep(480.,505.,pixel.y)*(1.-smoothstep(613.,628.,pixel.y));
       vec3 take=texture2D(clean,vec2(refUV.x,1.-refUV.y)).rgb;
       diffuseColor.rgb=mix(diffuseColor.rgb,take,inside*openDoor);
     }
     float sill=smoothstep(568.,606.,pixel.y);
     diffuseColor.rgb*=1.-sill*(1.-pallet)*(1.-outside)*.28;
     diffuseColor.a*=fade*mix(1.,max(outside,max(sill,pallet)),openDoor);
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
    reveal.value = step(0.017, 0.104, p);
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
  const [outer, room, empty, yarn, reference, courier, assistant, ...shops] = await Promise.all(
    [
      streetImage.currentSrc || streetImage.src,
      ...['warehouse', 'empty', 'knit', 'threshold'].map((name) => '/assets/district/' + name + '.webp'),
      '/assets/district/atelier/porter.webp',
      '/assets/district/atelier/shelfworker.webp',
      ...images.map((n) => '/assets/district/atelier/' + n + '.webp'),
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
  const loadingBay = new T.Group(),
    shopsGroup = new T.Group();
  scene.add(loadingBay, shopsGroup);
  const street = district(loadingBay, outer, reference);
  const porter = crossing(loadingBay, courier);
  await yieldFrame();
  const tunnel = dock(loadingBay),
    dust = motes(loadingBay);
  bakeSet(tunnel);
  await yieldFrame();
  const warehouse = layers(loadingBay, room, empty, yarn, assistant),
    tag = await swing(loadingBay, yieldFrame);
  await yieldFrame();

  const nextShops = await arcade(
    shopsGroup,
    Object.fromEntries(images.map((n, i) => [n, shops[i]])),
    yieldFrame,
  );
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

  const lens = focusPass(renderer, scene, cam);
  let W, H, aspect, scale, trajectory, track;
  function resize() {
    W = el.clientWidth;
    H = el.clientHeight;
    aspect = W / H;
    scale = Math.min(2, devicePixelRatio, Math.sqrt(2250000 / (W * H)));
    if (renderer) {
      if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale);
      renderer.setSize(W, H, false);
    }
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    trajectory = path(W, H);
    track = shopCamera(W, H);
    lens.setSize(W, H, scale);
  }
  resize();
  await lens.warm();
  await yieldFrame();
  let current = -1;
  function draw(p, t, frame, cue, clearance = 0, route, letter) {
    loadingBay.visible = !route.shop;
    shopsGroup.visible = route.shop;
    if (route.shop) {
      const scan = nextShops(cam, track, route.s, t, letter);
      const report = lens.draw(1 + route.s / 70, t, null, null, scan.lens);
      current = -1;
      if (globalThis.__MC_VERIFY__) window.__mcPose = { p, t, ...scan, ...report };
      return;
    }
    cam.far = 9000;
    const { x, y, z, ax, ay, dist, field, fov, roll } = trajectory(p);
    const lift = crane(p, y, clearance, z);
    cam.near = Math.max(0.105, Math.min(29, dist * 0.019));
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.position.set(x, y + lift, z);
    cam.lookAt(ax, ay, -231);
    cam.rotateZ(roll);
    const clock = t + 6.62;
    const action = poseFor(p, clock);
    const isInterior = p < 0.94;
    street(p, frame || (video.readyState >= 2 ? video : null));
    tunnel.visible = isInterior && z > -277;
    const worker = porter(p, cue ?? t);
    const joints = warehouse(p, clock, action);
    tag(p, clock, action, letter);
    dust.visible = isInterior && p < 0.7;
    dust.material.opacity = 0.6 * step(0.215, 0.37, p) * (1 - step(0.58, 0.69, p));
    dust.position.y = Math.sin(t * 0.45) * 1.3;
    dust.position.x = 5 * Math.sin(t * 0.17);
    const report = p < 0.953 || current < 0.953 ? lens.draw(p, t, action, worker) : {};
    current = p;
    if (globalThis.__MC_VERIFY__) {
      const pr = (v) => v.clone().project(cam).toArray();
      window.__mcPose = {
        p,
        t,
        cue,
        clearance,
        worker,
        field,
        fov,
        cam: [x, y + lift, z],
        lift,
        aim: [ax, ay],
        joints,
        knot: pr(action.knot),
        tag: pr(action.tagPosition),
        left: pr(action.endA),
        right: pr(action.endB),
        grip: action.attach,
        ...report,
      };
    }
  }
  return { draw, resize };
}
