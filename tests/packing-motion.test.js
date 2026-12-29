#!/usr/bin/env node
// No DOM or browser dependencies. The only canvas is the throwaway shadow map.
const assert = require('node:assert/strict');
const T = require('../assets/commerce/vendor/three.module.min.js');
const { walkAt, footPose } = require('../assets/district/porter.js');
const { walk } = require('../assets/district/walk.js');
const { world } = require('../assets/district/anatomy.js');
const { poseFor } = require('../assets/district/gesture.js');
const { checkPose, fingerPositions } = require('../assets/district/pick.js');
const { makeBody } = require('../assets/district/packer.js');
const {
  atSecond,
  atPosition,
  path,
  shotDuration,
  crossingCue,
  crane,
} = require('../assets/district/journey.js');
globalThis.document = {
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
};
const { performanceAt } = require('../assets/district/expression.js');
const report = {};
const round = (x) => +x.toPrecision(6);
const monotonicRate = 240;
const dims = [
  [1440, 900],
  [1920, 800],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [320, 568],
  [375, 900],
];
const journeys = dims.map(([w, h]) => path(w, h));
const last = [];
let maxFieldStep = 0,
  maxTurn = 0,
  maxDeviation = 0,
  maxAim = 0,
  progress = -1;
for (let i = 0; i <= monotonicRate * shotDuration; i++) {
  const t = i / monotonicRate,
    p = atSecond(t);
  assert(p >= 0 && p <= 1 && p >= progress, 'Monotone track');
  progress = p;
  if (t < 17.62) maxDeviation = Math.max(maxDeviation, Math.abs(atPosition(p) - t));
  journeys.forEach((fn, k) => {
    const s = fn(p);
    assert(Object.values(s).every(Number.isFinite) && s.dist > 0 && s.fov > 35 && s.fov < 50);
    const v = last[k];
    if (v) {
      maxFieldStep = Math.max(maxFieldStep, Math.abs(Math.log(s.field / v.field)));
      maxTurn = Math.max(
        maxTurn,
        Math.abs(s.roll - v.roll),
        Math.abs(Math.atan2(s.x - s.ax, s.z + 231) - Math.atan2(v.x - v.ax, v.z + 231)),
      );
      maxAim = Math.max(maxAim, Math.hypot(s.ax - v.ax, s.ay - v.ay) / s.field);
    }
    last[k] = s;
  });
}
report.camera = {
  layouts: dims.length,
  poses: (shotDuration * monotonicRate + 1) * dims.length,
  maxAimStepOfFrame: round(maxAim),
  maxLogMagnificationStep: round(maxFieldStep),
  maxTurnRadians: round(maxTurn),
  inverseErrorSeconds: round(maxDeviation),
};
let floor = Infinity,
  maxMovement = 0,
  maxPlant = 0,
  maxSeam = 0,
  planted = 0,
  steps = 0;
const cycle = walk.time / 1.075;
for (const side of ['l', 'r']) {
  let previous;
  for (let k = -2; k < 2; k++) {
    let heel, tip;
    for (let frame = 0; frame < 1200; frame++) {
      const t = (k + (side === 'r' ? 0.5 : 0) + frame / 1200) * cycle;
      const foot = footPose(walkAt(t), side, t);
      floor = Math.min(floor, foot.heel.y, foot.joint.y, foot.toeTip.y);
      if (previous) {
        for (const n of ['heel', 'joint', 'sole', 'toeTip']) {
          const dx = previous[n].distanceTo(foot[n]);
          maxMovement = Math.max(maxMovement, dx);
          if (frame === 0) maxSeam = Math.max(maxSeam, dx);
        }
      }
      const f = frame / 30;
      if (f <= 4.4) {
        heel ??= foot.heel;
        maxPlant = Math.max(maxPlant, foot.heel.distanceTo(heel), Math.abs(foot.heel.y));
        planted++;
      }
      if (f >= 5.1 && f <= 20.9) {
        tip ??= foot.toeTip;
        maxPlant = Math.max(maxPlant, foot.toeTip.distanceTo(tip), Math.abs(foot.toeTip.y));
        planted++;
      }
      previous = foot;
      steps++;
    }
  }
}
report.gait = {
  samples: steps,
  plantedSamples: planted,
  minHeightM: round(floor),
  maxPlantSlipM: round(maxPlant),
  maxStepM: round(maxMovement),
  maxSeamM: round(maxSeam),
};
const body = makeBody(new T.Scene(), null);
let contactError = 0,
  padError = 0,
  closed = 0,
  arms = 0,
  rest = [],
  stretch = [0, 0, 0, 0],
  maxTag = 0;
for (const progressAt of [atSecond, () => 0.53, () => 0.672, () => 0.722]) {
  let prev;
  for (let i = 0; i <= 18 * 120; i++) {
    const t = i / 120,
      p = progressAt(t),
      g = poseFor(p, t);
    if (prev) maxTag = Math.max(maxTag, prev.distanceTo(g.tagPosition));
    prev = g.tagPosition;
    const armsNow = body(p, t, g);
    if (!armsNow) continue;
    const { lengthsA: a, lengthsB: b } = armsNow;
    [a[0], a[1], b[0], b[1]].forEach((v, k) => {
      rest[k] ??= v;
      stretch[k] = Math.max(stretch[k], Math.abs(v / rest[k] - 1));
    });
    arms++;
    if (g.attach === 1) {
      closed++;
      contactError = Math.max(
        contactError,
        g.endA.distanceTo(world(g.aHand).add(new T.Vector3(-0.16, 0.16, 0))),
        g.endB.distanceTo(world(g.bHand).add(new T.Vector3(0.22, 0.015, 0))),
      );
      padError = Math.max(padError, a[2], b[2]);
    }
  }
}
report.contact = {
  poses: arms,
  bothHandsHolding: closed,
  pinchError: round(padError),
  cordAnchorError: round(contactError),
  armLengthDeviation: stretch.map(round),
  maxTagStep: round(maxTag),
};
// Test both load transfers at the rack, including the frame at the loop boundary.
const startStand = checkPose(0);
let rackReach = 0,
  rackFoot = 0,
  rackGrip = 0,
  fingertipClearance = 1,
  padDepth = 0,
  fingerChecks = 0,
  held = 0,
  support = 1,
  restY = 0,
  loadSteps = 0,
  firstGlance,
  firstTurn;
const helperLength = [0.413, 0.41, 0.326, 0.319];
for (let sample = 0; sample <= 2 * 9.2 * 240; sample++) {
  const time = sample / 240;
  const { sides, parcel, tilt, draw, turn, lift, focus } = checkPose(time);
  if (time > 4.46 && focus.x > 0.4) firstGlance ??= time;
  if (time > 4.46 && turn > 0.1) firstTurn ??= time;
  sides.forEach((limb, k) => {
    const { sock, knee, hip, shoulder, elbow, wrist, corner } = limb;
    const lengths = [
      hip.distanceTo(knee),
      knee.distanceTo(sock),
      shoulder.distanceTo(elbow),
      elbow.distanceTo(wrist),
    ];
    for (let i = 0; i < lengths.length; i++)
      rackReach = Math.max(rackReach, Math.abs(lengths[i] - helperLength[i]));
    rackFoot = Math.max(rackFoot, sock.distanceTo(startStand.sides[k].sock));
    for (const { tip, radius } of fingerPositions(limb, k * 2 - 1)) {
      if (tip.z + radius > 0.644) fingertipClearance = Math.min(fingertipClearance, tip.y - radius - 1.205);
      const relative = tip.sub(parcel).applyQuaternion(tilt.clone().invert());
      if (Math.abs(relative.z) < 0.106 + radius && Math.abs(relative.y) < 0.085 + radius) {
        const gap = Math.abs(relative.x) - 0.147;
        assert(gap > 0.0069, 'Hand passes through package');
        if (lift > 0 || draw > 0) {
          padDepth = Math.max(padDepth, Math.abs(gap - 0.007));
          fingerChecks++;
        }
      }
    }
    if (lift > 0 || draw > 0) {
      held++;
      rackGrip = Math.max(rackGrip, wrist.distanceTo(corner));
    }
  });
  // The top of the shelf is at y=1.205. The loaded carton must never
  // pass through the shelf, including when its label tips toward the checker.
  for (const x of [-0.147, 0.147])
    for (const z of [-0.106, 0.106]) {
      const v = new T.Vector3(x, -0.085, z).applyQuaternion(tilt).add(parcel);
      if (v.z >= 0.688) support = Math.min(support, v.y - 1.205);
      if (!draw && !lift) restY = Math.max(restY, Math.abs(v.y - 1.205));
    }
  loadSteps++;
}
report.shelf = {
  poses: loadSteps,
  loadedHands: held,
  loadedFingerSamples: fingerChecks,
  minFingerShelfClearanceM: round(fingertipClearance),
  maxFingerPadDeviationM: round(padDepth),
  maxFixedFootSlipM: round(rackFoot),
  maxBoneLengthErrorM: round(rackReach),
  maxWristAnchorErrorM: round(rackGrip),
  shelfClearanceM: round(support),
  maxRestingHeightErrorM: round(restY),
  gazeLeadSeconds: round(firstTurn - firstGlance),
};
assert(
  held > 4000 &&
    fingerChecks === 4 * held &&
    fingertipClearance > 0.004 &&
    padDepth < 1e-7 &&
    firstTurn - firstGlance > 0.12 &&
    firstTurn - firstGlance < 0.48 &&
    support > -1e-7 &&
    Math.max(rackReach, rackGrip, rackFoot, restY) < 1e-6,
  'Shelf grip, gaze, fixed legs and unloaded support',
);
// Fast and slow scrolls, a stopped camera with a running walk cycle, and
// a reverse across the doorway. The figure can only be re-staged off camera.
let cases = 0,
  upperTrack = 0,
  lowest = Infinity,
  worst = null,
  strideError = 0,
  skipped = 0,
  normal = 0,
  normalError = 0;
for (const rate of [0.63, 1, 1.05, 1.15, 1.27, 1.45, 1.85, 2.4, 3.3, 4.5, 6.4, 8, 11, 17, 24, 50, 90]) {
  for (const turn of [0, 0.21, 0.35, 0.53, 0.65, 0.686, 0.84]) {
    const cue = crossingCue();
    const dt = 1 / 60;
    let last = 0,
      retreat = 0;
    for (let i = 0; i < 940; i++) {
      const cursor = atSecond(i * dt * rate),
        f = i * dt;
      if (turn && cursor > turn && !retreat) retreat = i;
      const age = (i - retreat) * dt;
      let p = !retreat
        ? cursor
        : age < 1.45
          ? turn
          : age < 2.45
            ? turn - (turn - 0.082) * (age - 1.45)
            : Math.min(1, 0.082 + (age - 2.45) * 1.7);
      const { seconds, clearance } = cue(p, dt);
      if (last > 2.12 && last < 6.64 && p < 0.748)
        strideError = Math.max(strideError, Math.abs(seconds - last - dt));
      if (p > 0.05 && last > 0 && seconds - last > 1) skipped++;
      last = seconds;
      if (p > 0.014 && p < 0.748 && seconds > 2.26 && seconds < 6.49) {
        if (clearance > 0.8 && p >= 0.4) upperTrack++;
        if (rate === 1 && turn === 0 && p > 0.17) {
          normal++;
          normalError = Math.max(Math.abs(f - seconds), normalError);
          assert(clearance === 0 || p < 0.312);
        }
        const xBody = (-(seconds - 4.16) * 1.3 * 94 * 1.075) / walk.time;
        // Conservative box around head, torso and carton. Only passes at the
        // courier's depth can intersect the camera. Test the optical centre.
        for (const [k, route] of journeys.entries()) {
          const { x, y, z } = route(p);
          const carriage = y + crane(p, y, clearance, z);
          const clearanceToHuman = Math.max(
            x - (xBody + 18),
            xBody - 52 - x,
            carriage - 43,
            Math.abs(z + 89.4) - 23,
          );
          if (clearanceToHuman < lowest) {
            lowest = clearanceToHuman;
            worst = { p, seconds, clearance, carriage, x, xBody, z, k, turn, rate };
          }
          cases++;
        }
      }
      if (p >= 0.9999) break;
    }
  }
}
const eyes = Array.from({ length: 600 }, (_, i) => performanceAt(i / 60 + 3, poseFor(0.53, i / 60 + 3)));
report.aisle = {
  checks: cases,
  highPasses: upperTrack,
  protectedSkips: skipped,
  normal,
  normalError: round(normalError),
  strideError: round(strideError),
  clearance: round(lowest),
};
report.face = {
  closedLeft: eyes.filter((x) => x.eyeL < 0.05).length,
  closedRight: eyes.filter((x) => x.eyeR < 0.05).length,
  glances: eyes.filter((x) => Math.abs(x.seek) > 0.3).length,
};
// The first rig has its own clock. Sample the new 70-second production rail
// separately, including every optical match, title and example.
const tour = require('../assets/district/chapters.js');
const { shopCamera, knitX, knitY, knitZ, sweaterWidth } = require('../assets/district/travel.js');
const { activity } = require('../assets/district/acting.js');
const captions = tour.stops;
const published = ['stockclearance', 'shelflife', 'tariffshield', 'storechronicle'];
assert.deepEqual(
  captions.map((item) => item.id),
  published,
);
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const rail = html.slice(html.indexOf('<div id="route">'), html.indexOf('<section id="apps"'));
assert.deepEqual(
  [...rail.matchAll(/data-chapter="([^"]+)"/g)].map((m) => m[1]),
  published,
);
assert.doesNotMatch(rail, /data-demo-index|Try it|Try more discounts/i);
assert.deepEqual(
  [...rail.matchAll(/data-install="([^"]+)"/g)].map((m) => m[1]),
  published.flatMap((slug) => [slug, slug]),
);
assert.doesNotMatch(rail, /data-stop=|id="(?:rail|play|jump)"|tour-skip|tour-index/);
assert.doesNotMatch(rail, /AccessShield|WarrantyTracker|Only M goes on sale|quartz|slab|HTSUS/i);
assert.match(
  rail,
  /id="pricing"[^]*?import costs[^<]+target margin[^]*?data-exercise="margin"[^]*?\$28 left · 35% margin.[^]*?\$86\.67 for 40%/,
);
assert.match(rail, /StockClearance<\/a><em>[^]*?Shopify app[^<]+slow sellers[^<]+clearance sale[^]*?id="demo"/);
const handles = ['stockclearance', 'shelflife', 'tariffshield', 'storechangelog'];
assert.deepEqual(
  [...rail.matchAll(/href="https:\/\/apps\.shopify\.com\/([^"?]+)/g)].map((m) => m[1]),
  handles.flatMap((handle) => [handle, handle]),
);
for (const [i, stop] of captions.entries()) {
  const intro = tour.chapter(tour.atSecond(stop.title)),
    example = tour.chapter(tour.atSecond(stop.example));
  assert(intro.i === i && intro.intro === 1 && intro.example === 0);
  assert(example.i === i && example.intro === 0 && example.example === 1 && stop.title < stop.example);
  assert(stop.explain[0] - stop.enter[1] > 3.8 && stop.leave[0] - stop.demo[1] > 4);
  assert.equal(intro.at.id, published[i]);
  assert.equal(example.at.id, published[i]);
  if (i + 1 < captions.length) assert(stop.example < captions[i + 1].title);
}
assert.deepEqual(
  [6, 12, 18, 30].map(tour.teaPick).map((q) => [q.a, q.b]),
  [
    [6, 0],
    [12, 0],
    [12, 6],
    [12, 18],
  ],
);
assert.deepEqual(
  [8, 12, 16].map(tour.margin).map((q) => [q.gross, q.percent, q.target]),
  [
    [32, 40, 80],
    [28, 35, 86.67],
    [24, 30, 93.34],
  ],
);
assert.deepEqual(
  [35, 36].map(tour.review).map((q) => [q.current, q.recorded, q.previous, q.changed]),
  [
    [35, 36, 48, true],
    [36, 36, 48, false],
  ],
);
for (const fn of [tour.teaPick, tour.margin, tour.review])
  for (const input of ['unknown', -1, 0, 999, NaN]) assert.equal(fn(input), null);
assert.deepEqual(tour.varieties, { S: 'Sencha', M: 'Matcha', L: 'Longjing' });
// The actual production camera no longer hands off between two unrelated
// rails. Exercise the entire move in each direction, including the macro,
// studio pullback, and the three passages between product counters.
const rate = 240,
  shopPaths = dims.map(([w, h]) => shopCamera(w, h)),
  lastAim = [],
  titles = [];
let sampleTotal = 0,
  largestSlide = 0,
  largestZoom = 0,
  largestRoll = 0,
  largestPan = 0,
  largestFade = 0,
  previous;
for (let k = 0; k <= tour.shotDuration * rate; k++) {
  const t = k / rate,
    q = tour.atSecond(t),
    frame = tour.chapter(q);
  assert(Math.abs(frame.s - t) < 1e-10);
  assert(!(frame.intro > 0 && frame.example > 0));
  assert(frame.i === 0 || (!frame.studio && !frame.storefront));
  if (previous?.i !== frame.i) {
    const boundary = tour.chapter(tour.atSecond(frame.at.enter[0]));
    assert(boundary.intro < 1e-9 && boundary.example < 1e-9, 'Change captions only at the editorial break');
    titles.push(frame.at.name);
  }
  for (const part of ['intro', 'example', 'storefront', 'studio']) {
    assert(frame[part] >= 0 && frame[part] <= 1);
    if (previous) largestFade = Math.max(largestFade, Math.abs(frame[part] - previous[part]));
  }
  previous = frame;
  for (const [i, [w, h]] of dims.entries()) {
    const sample = shopPaths[i](t);
    const { ax, ay, az, field, dist, roll, fov, yaw, u, v } = sample;
    assert(Object.values(sample).every(Number.isFinite));
    assert(field > 0 && dist > 0 && fov > 25 && fov < 51);
    assert(0 < u && u < 1 && 0 < v && v < 1);
    if (t >= 14.2 && t <= 24.55) {
      assert(Math.abs(ax - knitX) + Math.abs(ay - knitY) + Math.abs(az - knitZ) < 1e-5);
      assert(
        (sweaterWidth * 136) / 1080 / ((field * w) / h) < 0.38,
        'Never fill the frame with a bright paper tag',
      );
    }
    if (frame.i === 0 && frame.example === 1) assert.equal(frame.studio, 1);
    const before = lastAim[i];
    if (before) {
      largestSlide = Math.max(
        largestSlide,
        Math.hypot(ax - before.ax, ay - before.ay, az - before.az) / field,
      );
      largestZoom = Math.max(largestZoom, Math.abs(Math.log(field / before.field)));
      largestRoll = Math.max(largestRoll, Math.abs(roll - before.roll));
      largestPan = Math.max(largestPan, Math.abs(yaw - before.yaw));
    }
    lastAim[i] = sample;
    sampleTotal++;
  }
}
for (const [i, [w, h]] of dims.entries()) {
  const box = { x: 0.51, y: 0.46, w: w * 0.45 };
  const camera = shopCamera(w, h, box);
  for (let t = tour.shotDuration; t >= 0; t -= 0.25) {
    assert.deepEqual(shopPaths[i](t), shopCamera(w, h)(t), 'Position is independent of scroll direction');
    if (t < 19.5 || t > 23.5) continue;
    const { u, v, field } = camera(t);
    assert.equal(u, box.x);
    assert.equal(v, box.y);
    assert(Math.abs((sweaterWidth * h) / field - box.w) < 0.001);
  }
}
assert.deepEqual(
  titles,
  captions.map((s) => s.name),
);
assert(
  largestSlide < 0.01 &&
    largestZoom < 0.011 &&
    largestPan < 0.002 &&
    largestRoll < 0.002 &&
    largestFade < 0.007,
  'Lens continuity',
);
report.tour = {
  titles,
  duration: tour.shotDuration,
  Hz: rate,
  cameraSamples: sampleTotal,
  largestSlide: round(largestSlide),
  largestZoom: round(largestZoom),
  largestPan: round(largestPan),
  largestRoll: round(largestRoll),
  largestFade: round(largestFade),
};
// Legacy asset checks below are separate from the homepage rendering path.
report.merchants = {};
for (const role of ['tea', 'dispatch', 'ledger']) {
  let wrist = 0,
    maxGap = 0,
    shift = 0,
    minLift = 1,
    highLift = -1,
    maxRotation = 0,
    maxAction = 0,
    travel = 0;
  const steps = rate * 19;
  let last;
  for (let k = 0; k <= steps; k++) {
    const t = k / rate;
    // The label is locked to the lens until the optical match is complete.
    const gain = role === 'tea' ? Math.min(1, Math.max(0, (t - 0.71) / 1.81)) : 1;
    const a = activity(role, t + 25.7, gain);
    maxRotation = Math.max(maxRotation, Math.abs(a.turn));
    maxAction = Math.max(maxAction, role === 'tea' ? a.slip : role === 'ledger' ? a.tap : a.lift);
    minLift = Math.min(a.lift, minLift);
    highLift = Math.max(a.lift, highLift);
    assert(
      [a.face, a.body, a.prop].every(
        (m) => m.elements.every(Number.isFinite) && Math.abs(m.determinant() - 1) < 1e-5,
      ),
    );
    for (const [j, arm] of a.arms.entries()) {
      maxGap = Math.max(maxGap, arm.gap);
      if (last) wrist = Math.max(wrist, arm.wrist.distanceTo(last.arms[j].wrist));
    }
    if (last) {
      const change = a.hinge.distanceTo(last.hinge);
      shift = Math.max(shift, change);
      travel += change;
    }
    last = a;
  }
  report.merchants[role] = {
    poses: steps + 1,
    maxWristChangeMm: round(wrist),
    reachErrorMm: round(maxGap),
    maxPropChangeMm: round(shift),
    totalPropPathMm: round(travel),
    maxGesture: round(maxAction),
    liftRange: [minLift, highLift].map(round),
  };
  assert(
    maxGap < 1e-7 &&
      wrist < 1.4 &&
      shift < 0.6 &&
      maxRotation > 0.4 &&
      maxAction > 0.91 &&
      highLift - minLift > 0.92 &&
      travel > 310,
    role + ' pose continuity and contact',
  );
}

console.log(JSON.stringify(report, null, 2));
if (lowest < 0) console.log(worst);
assert(
  upperTrack && cases > 10000 && normal && normalError < 0.02 && strideError < 0.0001 && lowest > 0,
  'Crossing guard',
);
assert(
  report.face.glances > 100 && report.face.closedLeft > 2 && report.face.closedRight > 2,
  'Lid and eye rig',
);
assert(
  maxAim < 0.01 && maxTurn < 0.002 && maxFieldStep < 0.01 && maxDeviation < 0.00001,
  'Camera continuity',
);
assert(
  floor >= -1e-8 && maxPlant < 1e-7 && maxMovement < 0.009 && maxSeam < 0.003,
  'Heel strike, planted toe, swing and loop seam',
);
assert(
  closed > 2000 && contactError < 1e-7 && padError < 1e-7 && maxTag < 0.17 && Math.max(...stretch) < 0.01,
  'Reach and fixed bone lengths while holding a moving prop',
);
