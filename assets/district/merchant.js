import * as T from '../commerce/vendor/three.module.min.js';
import { step, mix, clamp, vec, add, basic } from './kit.js';
import { cast } from './cast.js';
import { face, front, at, rows, skinned, volume, still, segment, move } from './fitting.js';
import { activity, pt } from './acting.js';
import { props } from './props.js';
import { shadowMap } from './anatomy.js';

// Extend real fabric into areas hidden in the reference pose. Separate the inner
// shirt and neck from the collar so a turn never carries the throat onto the cloth.
const clothUV = {
  tea: `
   float a=smoothstep(694.,711.,y)*(1.-smoothstep(1182.,1209.,y));
   vec2 uv=vec2(667.+(x-445.)*.18,909.+(y-934.)*.49);
   // Keep the sample inside the dark apron weave, clear of the hand under the tin.
   uv.x=clamp(uv.x,638.,700.);
   uv.y=min(uv.y,977.);
   float tie=smoothstep(1110.,1158.,y);
   fill=mix(get(uv)*.87,get(vec2(clamp(x,326.,657.),1202.+(y-1153.)*.25))*.86,tie);
   hide=a;
   if(y<542.){
    float m=smoothstep(407.,440.,x)*(1.-smoothstep(591.,611.,x));
    fill=get(vec2(490.+(x-490.)*.6,557.+(y-562.)*.35))*.86;
    hide=m*(1.-smoothstep(507.,542.,y));
   }
 `,
  dispatch: `
   // Continue the button placket behind the sealed package using a clean strip of indigo.
   float a=smoothstep(577.,604.,y)*(1.-smoothstep(1014.,1047.,y));
   vec2 uv=vec2(514.+(x-514.)*.86,1066.+(y-698.)*.52);
   fill=get(uv)*(.85-.29*exp(-pow(abs(x-521.)/200.,2.)));
   hide=a;
   if(y<447.){
     fill=get(vec2(513.+(x-513.)*.58,447.+(y-440.)*.43))*.91;
     hide=smoothstep(388.,422.,x)*(1.-smoothstep(599.,622.,x))*(1.-smoothstep(406.,447.,y));
   }
 `,
  ledger: `
   float a=smoothstep(710.,748.,y)*(1.-smoothstep(1016.,1071.,y));
   float seam=453.-(y-726.)*.114;
   float right=579.+(y-726.)*.024;
   vec2 uv=vec2(x+(453.-seam),647.+(y-719.)*.29);
   vec3 left=get(uv);
   vec3 centre=get(vec2(484.+(x-471.)*.4,1093.+(y-887.)*.32));
   vec3 side=get(vec2(x+(579.-right),722.-(y-706.)*.45));
   fill=mix(mix(left,centre,smoothstep(seam-11.,seam+4.,x)),side,smoothstep(right-9.,right+9.,x))*(.92-.29*a);
   hide=a;
   if(y<483.){
     fill=get(vec2(503.+(x-512.)*.6,523.+(y-460.)*.48))*.92;
     hide=smoothstep(397.,428.,x)*(1.-smoothstep(582.,604.,x))*(1.-smoothstep(439.,483.,y));
   }
 `,
};
function uniform(mat, role) {
  const m = mat.clone();
  m.customProgramCacheKey = () => role + '-costume';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_pars_fragment>',
        '#include <map_pars_fragment>\nvec3 get(vec2 p){return texture2D(map,vec2(p.x/1024.,1.-p.y/1536.)).rgb;}',
      )
      .replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   float x=vMapUv.x*1024.,y=(1.-vMapUv.y)*1536., hide=0.;
   vec3 fill=diffuseColor.rgb;
   ${clothUV[role]}
   diffuseColor.rgb=mix(diffuseColor.rgb,fill,hide);
  `,
      );
  };
  return m;
}

function sleeves(group, mat, d, i) {
  const s = d.sleeves[i];
  const jacket = volume(
    rows(s),
    pt,
    (p) => {
      const lower = step(0.32, 0.79, p.t);
      const a = d.id === 0 ? [177, 772, 165, 792] : d.id === 1 ? [143, 677, 143, 648] : [139, 746, 155, 739];
      const left = a[0],
        right = 1024 - a[2],
        row = i ? a[3] : a[1];
      const clip = step([818, 778, 832][d.id], [958, 901, 939][d.id], p.y);
      const blend = clip * step(0.12, 0.53, i ? 1 - p.u : p.u);
      p.U = mix(p.x, (i ? right : left) + 0.24 * (p.x - (i ? right : left)), blend);
      p.V = mix(p.y, row + 0.38 * (p.y - row), blend);
      p.light *= 1 - 0.21 * lower;
    },
    42,
    4,
  );
  return skinned(group, mat, jacket, (t) => {
    const b = step(0.026, 0.366, t);
    return [1 - b, b];
  });
}

function arm(group, mat, d, i) {
  const a = d.arms[i],
    n = a.shape.length;
  const upper = sleeves(group, mat, d, i);
  const skin = volume(
    a.shape,
    pt,
    (p) => {
      // The palm stays behind the articulated fingertips at every bend.
      if (d.id === 0 && i === 0 && p.line > 7.8) {
        p.U = Math.min(p.x, 377);
        p.V = Math.min(812, Math.max(750, p.y));
        p.z -= step(8.8, 11, p.line) * 66;
      }
      if (d.id === 0 && i === 1 && p.line > 4.5) {
        const s = step(4.5, 6.56, p.line);
        const thumb = 1 - step(1045, 1093, p.y);
        p.z -= s * (33 + 42 * thumb);
        p.y += s * thumb * 18;
        p.U = mix(p.x, 626 + (p.x - 626) * 0.22, s);
        p.V = mix(p.y, 1098 + (p.y - 1081) * 0.29, s);
        if (p.line > 4.75 && p.y < 1074) {
          const turn = step(4.75, 5.77, p.line) * (1 - step(1049, 1074, p.y));
          p.U = mix(p.U, 655 + (p.x - 620) * 0.29, turn);
          p.V = mix(p.V, 1058 + (p.y - 1060) * 0.18, turn);
        }
      }
      if (d.id === 1 && p.line > 5.25) {
        const rise = step(5.25, 6.86, p.line);
        p.y += rise * ((i ? 838 : 820) - p.y) * 0.28 * (1 - step(828, 861, p.y));
        const s = step(5.25, 7.22, p.line);
        p.U = mix(p.x, i ? 759 + 0.37 * (p.x - 733) : 272 + 0.31 * (p.x - 264), s);
        p.z -= s * (33 + 53 * step(7.15, 8.6, p.line));
      }
      if (d.id === 2 && i === 1 && p.line < 4.1) {
        // Sample below the folded cuff so the fold stays on the shirt.
        const d = step(1, 1.92, p.line) * (1 - step(2.86, 4.1, p.line));
        p.V = mix(p.y, Math.max(p.y, 1007), d);
      }
      if (d.id === 2 && i === 1 && p.line > 4.84) {
        const s = step(4.84, 6.47, p.line);
        p.U = mix(p.x, 752 + 0.33 * (p.x - 736), s);
        p.V = Math.min(p.y, 968);
        p.y += 18 * s;
        p.z -= s * 46;
      }
      if (d.id === 2 && i === 0 && p.line > 7.65) {
        p.V = Math.min(p.y, 829);
      }
    },
    48,
    5,
  );
  const forearm = skinned(group, mat, skin, (t, x, y, z, line) => {
    const h = step(n >= 12 ? 4.7 : 3.4, n >= 12 ? 7.8 : 5.35, line);
    const elb = 0.49 * (1 - step(0.2, 2.23, line));
    return [elb, 1 - h - elb, h];
  });
  return (a, body) => {
    upper(body, a.upper);
    forearm(a.upper, a.fore, a.hand);
  };
}
export function makeMerchant(world, map, name) {
  const d = cast[name],
    group = new T.Group();
  world.add(group);
  group.name = name + ' merchant';
  const material = front(map);
  const cloth = skinned(group, uniform(material, name), volume(rows(d.shirt), pt, null, 66, 6), (t, x, y) => {
    const lower = step(653, 1361, y);
    return [1 - lower, lower];
  });
  const throat = skinned(
    group,
    material,
    volume(
      rows(d.neck),
      pt,
      (p) => {
        const n = d.id;
        const joint = step(0.17, 0.79, p.t);
        p.U = mix([518, 498, 524][n] + (p.x - 512) * 0.58, p.x, joint);
        p.V = mix([563, 442, 499][n] + (p.y - [550, 410, 474][n]) * 0.29, p.y, joint);
        p.light *= 0.81 + 0.19 * joint;
        p.z -= joint * 19;
      },
      44,
      4,
    ),
    (t) => {
      const skull = 1 - step(0.18, 0.56, t);
      return [1 - skull, skull];
    },
  );
  const act = face(group, material, pt, d.head, d.features, (p) => {
    if (d.id === 2 && p.y >= 381 && p.x < 423) {
      p.V = Math.min(p.y, 401);
      p.light *= 0.83;
    }
    if (d.id === 0 && p.y > 394 && p.x < 436 && p.y < 422) p.U += 2.4;
    if (d.id === 0 && p.y < 270) p.z -= Math.sin(p.u * 11.2) * 8;
  });
  const hands = [arm(group, material, d, 0), arm(group, material, d, 1)];
  const prop = props[name](group, material);
  const shadow = shadowMap();
  // Ambient occlusion follows the item instead of remaining on the shirt.
  const fall = add(
    group,
    new T.PlaneGeometry(name === 'tea' ? 545 : 745, 595),
    basic(shadow, { transparent: true, depthWrite: false, opacity: 0.65 }),
    0,
    330,
    140,
  );
  return (time, gain = 1, size) => {
    const a = activity(name, time, gain);
    cloth(a.body, still);
    throat(a.body, a.face);
    act(a.face, time + d.id * 1.73, a.seek, 0.42 * a.turn + 0.33 * a.load);
    hands[0](a.arms[0], a.body);
    hands[1](a.arms[1], a.body);
    fall.position.set(a.hinge.x + 42, a.hinge.y - 59, 148);
    const focus = prop(a, time, size);
    return {
      focus,
      eyes: move(a.face, pt(534, d.features.eyes[0][1], 210)),
      grip: a.arms.map((x) => x.gap),
      turn: a.turn,
      tap: a.tap,
      twist: a.twist,
      slip: a.slip,
      lift: a.lift,
    };
  };
}
