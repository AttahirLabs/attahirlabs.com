// Depth-aware focus and a short shutter along the actual camera trajectory.
import * as T from '../commerce/vendor/three.module.min.js';
import { clamp } from './kit.js';
export function focusPass(renderer, scene, camera) {
  const gl = renderer.getContext();
  let buffer,
    width,
    height,
    dpr = 1;
  const layer = new T.Scene(),
    full = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const values = {
    picture: { value: null },
    depth: { value: null },
    unitSize: { value: new T.Vector2() },
    lens: { value: new T.Vector4() },
    soft: { value: 0 },
    radius: { value: 0 },
    prevFromNDC: { value: new T.Matrix4() },
    pulse: { value: 0 },
    shutter: { value: 0 },
  };
  const program = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: values,
    vertexShader: `varying vec2 at;
      void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 at;
      uniform sampler2D picture;
      uniform highp sampler2D depth;
      uniform vec2 unitSize;
      uniform vec4 lens;
      uniform float soft,radius;
      uniform mat4 prevFromNDC;
      uniform float pulse,shutter;
      // Reproject the SAME world point onto the previous sensor. Only taps
      // from this frame are used, so changes of direction never leave a trail.
      vec2 streak(float depthHere){
        vec4 cp=vec4(at*2.-1.,depthHere*2.-1.,1.);
        vec4 q=prevFromNDC*cp;
        vec2 travel=(.5+.5*q.xy/max(.01,q.w)-at)*shutter;
        float n=length(travel/unitSize);
        return travel*min(1.,pulse/max(.01,n));
      }
      float circle(vec2 uv){
        float z=texture2D(depth,uv).x;
        float inverseDistance=mix(lens.x,lens.y,z);
        return clamp((inverseDistance-lens.z)*lens.w,-1.,1.);
      }
      void main() {
        vec4 center=texture2D(picture,at);
        if(soft<.0001){
          gl_FragColor=center;
          #include <colorspace_fragment>
          return;
        }
        float front=circle(at);
        vec2 velocity=streak(texture2D(depth,at).x);
        float flow=length(velocity/unitSize);
        float aperture=abs(front);
        vec3 color=center.rgb;
        if(aperture>.023 || flow>.46){
          float sum=1.;
          // Every offset is fixed in lens space. No temporal noise or history buffer.
          vec2 dir=vec2(.965926,.258819);
          mat2 stepper=mat2(-.737369,.675490,-.675490,-.737369);
          for(int i=0;i<9;i++){
            dir=stepper*dir;
            float r=sqrt((float(i)+.53)/9.);
            float slice=(mod(float(i)*7.,9.)-4.)/9.;
            vec2 pos=at+unitSize*radius*aperture*r*dir+velocity*slice;
            float here=circle(pos);
            float w=(front>0.)?1.:smoothstep(.07,.32,abs(here)+.12*(1.-r));
            w=mix(w,1.-smoothstep(.12,.58,abs(here-front)),smoothstep(.37,1.5,flow))*(1.-1.96*slice*slice);
            color+=texture2D(picture,pos).rgb*w;
            sum+=w;
          }
          color=mix(center.rgb,color/sum,soft*max(smoothstep(.015,.21,aperture),smoothstep(.45,1.44,flow)));
        }
        gl_FragColor=vec4(color,center.a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), program);
  mesh.frustumCulled = false;
  layer.add(mesh);
  let complete = true;
  const setSize = (w, h, pixelRatio) => {
    if (!complete) return;
    dpr = pixelRatio;
    width = Math.floor(w * dpr);
    height = Math.floor(h * dpr);
    if (buffer && buffer.width === width && buffer.height === height) return;
    buffer?.dispose();
    buffer = new T.WebGLRenderTarget(width, height, {
      samples: Math.min(2, gl.getParameter(gl.MAX_SAMPLES)),
      depthTexture: new T.DepthTexture(width, height, T.UnsignedIntType),
      colorSpace: T.SRGBColorSpace,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    values.picture.value = buffer.texture;
    values.depth.value = buffer.depthTexture;
    values.unitSize.value.set(1 / width, 1 / height);
    renderer.setRenderTarget(buffer);
    complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    renderer.setRenderTarget(null);
    if (!complete) {
      buffer.dispose();
      return;
    }
    // Compilation is done by warm() once, the shaders also work after resize.
  };
  // WebGL drivers can defer compilation until the first framebuffer draw.
  // Build scene shaders for the target used throughout the trip, then wait
  // for completion in parallel with the opening plate.
  async function warm() {
    if (!complete || !buffer) return renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(buffer);
    const room = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    const glass = renderer.compileAsync(layer, full);
    await Promise.all([room, glass]);
  }
  const inv = new T.Matrix4(),
    last = new T.Matrix4();
  let previousP = null,
    previousT = 0;
  const draw = (p, t, focal, amount, strength) => {
    if (!complete || !buffer) {
      previousP = null;
      renderer.render(scene, camera);
      return {
        focus: 0,
        radius: 0,
        calls: renderer.info.render.calls,
        faces: renderer.info.render.triangles,
      };
    }
    const dt = t - previousT;
    const speed = previousP != null && dt > 0 && dt < 0.087 && Math.abs(previousP - p) < 0.04;
    inv.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    values.prevFromNDC.value.multiplyMatrices(last, inv);
    values.pulse.value = Math.min(dpr * 3.2, 6);
    values.shutter.value = speed ? Math.min(0.72, 1 / (dt * 132)) : 0;
    last.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    previousP = p;
    previousT = t;
    const r = clamp(height / dpr / 960) * 4.75 + 0.55;
    values.lens.value.set(1 / camera.near, 1 / camera.far, 1 / focal, focal * amount);
    values.soft.value = strength;
    values.radius.value = Math.min(7.2, r * dpr);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    const { calls, triangles } = renderer.info.render;
    renderer.setRenderTarget(null);
    renderer.render(layer, full);
    return {
      focus: focal,
      exposure: values.shutter.value,
      radius: values.radius.value,
      calls: calls + 1,
      faces: triangles + 2,
    };
  };
  return {
    setSize,
    warm,
    draw,
    dispose: () => {
      buffer?.dispose();
      mesh.geometry.dispose();
      program.dispose();
    },
  };
}
