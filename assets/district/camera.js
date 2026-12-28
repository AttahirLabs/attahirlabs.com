import { arcade, images } from './arcade.js?v=6f6b61150ffb';
import { focusPass } from './lens.js?v=7cfa997b44f7';
import { bakeSet } from './merge.js';
import * as T from '../commerce/vendor/three.module.min.js';
import { add, cut, basic, step, mix } from './kit.js';
import { dock, motes } from './craft.js?v=f416dba27958';
const tex = async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const t = new T.Texture(image);
  t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
function district(scene, poster, video) {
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
  // Retain only the sill and the parcels as the camera passes the opening.
  const threshold = cut(1440, 960, [
    'M939 495 L946 495 L947 523 L969 523 L980 524 L998 527 L998 544 L1017 547 L1018 600 L1001 604 L996 619 L935 619 Z',
    'M1095 595 L1106 592 L1106 569 L1114 567 L1114 538 L1127 536 L1127 533 L1145 533 L1171 536 L1177 518 L1187 515 L1187 487 L1183 485 L1186 479 L1231 477 L1266 481 L1271 617 L1097 617 Z',
    'M933 619 L1012 616 L1095 614 L1271 599 L1273 633 L933 633 Z',
  ]);
  const reveal = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.openDoor = reveal;
    s.uniforms.threshold = { value: threshold };
    s.fragmentShader =
      'uniform float openDoor;uniform sampler2D threshold;' +
      s.fragmentShader.replace(
        '#include <alphamap_fragment>',
        `
     vec2 e=min(vMapUv,1.-vMapUv);
     float fade=smoothstep(0.,.07,e.x)*smoothstep(0.,.094,e.y);
     vec2 pixel=(vec2(vMapUv.x,1.-vMapUv.y))*vec2(1440.,960.);
     float outside=texture2D(alphaMap,vAlphaMapUv).g;
     float pallet=texture2D(threshold,vMapUv).g;
     float sill=smoothstep(605.,615.,pixel.y);
     diffuseColor.rgb*=1.-sill*(1.-pallet)*(1.-outside)*.28;
     diffuseColor.a*=fade*mix(1.,max(outside,max(sill,pallet)),openDoor);
   `,
      );
  };
  const exterior = add(scene, new T.PlaneGeometry(1440, 960), mat, -384, -14, 0);
  exterior.renderOrder = 10;
  // The DOM plays the storefront at rest. VideoTexture uses the browser's
  // decoded frame directly while the camera is crossing the threshold.
  const inset = new T.VideoTexture(video);
  inset.colorSpace = T.SRGBColorSpace;
  return (s) => {
    reveal.value = step(0.9, 2.94, s);
    mat.map = video.readyState >= 2 && video.videoWidth ? inset : poster;
  };
}
// Paint the studio *behind* the very same knit during the macro move.
// World geometry and highlights draw first, then this background, then the
// featured folds and tag. A second DOM garment would drift during the zoom.
function backdrop(scene, el) {
  const palette = getComputedStyle(el);
  const uniforms = {
    edge: { value: new T.Color('#061823') },
    base: { value: new T.Color(palette.getPropertyValue('--studio').trim()) },
    light: { value: new T.Color(palette.getPropertyValue('--pool').trim()) },
    strength: { value: 0 },
    hotspot: { value: new T.Vector2() },
    surface: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 at;
      void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 at;
      uniform vec3 edge,base,light;
      uniform float strength;
      uniform vec2 hotspot,surface;
      void main(){
        float r=length((at-hotspot)*vec2(1.,1.18));
        vec3 pool=mix(light,base,smoothstep(0.,.46,r));
        vec3 color=mix(pool,edge,smoothstep(.36,.91,r));
        vec2 offset=(at-hotspot)*surface;
        float contact=pow(abs(offset.x)/42.,4.)+pow(abs(offset.y+26.)/3.7,2.);
        color*=1.-.59*exp(-contact);
        gl_FragColor=vec4(color,strength);
        #include <colorspace_fragment>
      }`,
  });
  const group = new T.Group();
  group.renderOrder = 5;
  scene.add(group);
  const plane = add(group, new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  return (a, view, aspect) => {
    plane.visible = a > 0;
    uniforms.strength.value = a;
    uniforms.surface.value.set(view.field * aspect, view.field);
    uniforms.hotspot.value.set(view.u, 1 - view.v);
  };
}

export async function makeCamera({ canvas, video, el, streetImage, path, sample }) {
  // Some in-app browsers expose a canvas without a WebGL context.
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    powerPreference: 'default',
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: false,
    powerPreference: 'default',
  });

  const names = ['sweater', ...images];
  const [outer, ...maps] = await Promise.all(
    [
      streetImage.currentSrc || streetImage.src,
      '/assets/district/sweater.webp',
      ...images.map((name) => '/assets/district/atelier/' + name + '.webp'),
    ].map(tex),
  );
  const atlas = Object.fromEntries(names.map((k, i) => [k, maps[i]]));
  const cam = new T.PerspectiveCamera(42, 1, 0.32, 6400);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xffefe2, 0xc8c9bc, 1.41));
  const sun = new T.DirectionalLight(0xffedd5, 1.45);
  sun.position.set(-2, 4, 3);
  scene.add(sun);
  const yieldFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const entrance = new T.Group();
  scene.add(entrance);
  const street = district(entrance, outer, video);
  await yieldFrame();
  const tunnel = dock(entrance);
  // Keep the lighting rig in the scene for the full move, so crossing the
  // threshold never requires a different set of GPU programs.
  for (const item of [...tunnel.children]) if (item.isLight) scene.add(item);
  bakeSet(tunnel);
  const dust = motes(entrance);
  await yieldFrame();
  await document.fonts.load('800 18px Manrope').catch(() => {});
  const visit = await arcade(scene, atlas, yieldFrame);
  const textures = new Set([outer, ...maps]);
  scene.traverse((object) => {
    if (!object.material) return;
    for (const material of [object.material].flat())
      for (const map of [material.map, material.alphaMap]) if (map && !map.isVideoTexture) textures.add(map);
  });
  let start = performance.now();
  for (const map of textures) {
    renderer.initTexture(map);
    if (performance.now() - start > 5) {
      await yieldFrame();
      start = performance.now();
    }
  }
  const background = backdrop(scene, el);
  const lens = focusPass(renderer, scene, cam);
  let track, aspect;
  function resize(path) {
    const width = el.clientWidth,
      height = el.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    const scale = Math.min(devicePixelRatio, 1.85, Math.sqrt(1560000 / (width * height)));
    if (renderer.getPixelRatio() !== scale) renderer.setPixelRatio(scale);
    renderer.setSize(width, height, false);
    cam.aspect = aspect;
    track = path;
    lens.setSize(width, height, scale);
  }
  resize(path);
  street(0);
  await lens.warm();
  await yieldFrame();
  function draw(route, time, state) {
    const { s } = route;
    const view = track(s);
    // A small, damped arc about the optical target keeps the counter still
    // while highlights and more distant shelves settle after a scroll.
    // Zero at the studio, threshold, and every inter-shop transition.
    const drift = route.intro + (route.i ? route.example : 0);
    if (drift) {
      const pan = view.yaw + drift * 0.009 * Math.sin(0.94 * time);
      const elevation = view.tilt + drift * 0.004 * Math.cos(0.94 * time);
      view.x = view.ax + view.dist * Math.sin(pan) * Math.cos(elevation);
      view.y = view.ay + view.dist * Math.sin(elevation);
      view.z = view.az + view.dist * Math.cos(pan) * Math.cos(elevation);
    }
    const { x, y, z, ax, ay, az, roll, u, v, fov, dist } = view;
    cam.position.set(x, y, z);
    cam.lookAt(ax, ay, az);
    cam.rotateZ(roll);
    cam.near = Math.max(0.35, dist * 0.003);
    cam.far = 6200;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    // Off-axis projection places the point of interest exactly at (u,v).
    cam.projectionMatrix.elements[8] = 1 - u * 2;
    cam.projectionMatrix.elements[9] = v * 2 - 1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld(true);
    if (s < 15.43) street(s);
    background(route.studio, view, aspect);
    // Only retire the entrance once the camera is between the shelves.
    // Earlier cuts remove a corner of the loading bay on wide displays.
    entrance.visible = s < 15.43;
    dust.position.y = 2.96 * Math.sin(time * 0.36);
    dust.position.x = Math.sin(time * 0.43) * 3.8;
    const visible = visit(view, route, time, state);
    const focal = dist;
    const aperture =
      mix(0.3, 2.13, step(1.15, 6.8, s)) * (1 - 0.75 * step(13, 15, s) * (1 - step(24.2, 27.4, s)));
    const report = lens.draw(s / 70, time, focal, aperture, step(0.45, 2.6, s));
    if (globalThis.__MC_VERIFY__) window.__mcPose = { s, p: s / 70, t: time, ...view, ...report, visible };
  }
  // One hidden frame also primes video upload and dynamic label textures.
  draw({ s: 0, studio: 0, intro: 0, example: 0, i: 0 }, 0, sample);
  return { draw, resize };
}
