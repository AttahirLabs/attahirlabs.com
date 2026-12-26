import * as T from '../commerce/vendor/three.module.min.js';
import { box, add, basic, cut, vec, paint, step, mix, std } from './kit.js';
import { makeMerchant } from './merchant.js';
import { shadowMap } from './anatomy.js';
import { bakeSet } from './merge.js';
import { span, offset } from './travel.js';

const names = ['tea', 'dispatch', 'ledger'];
const walls = ['tearoom', 'harbor', 'boutique'];
const W = 1672,
  H = 941;
export const images = [...names, ...walls];
const backHeight = 1865,
  desk = 235,
  edge = 1210;
const black = std(0x110f0d),
  timber = std(0x321c13),
  enamel = std(0x11201b);
const bronze = std(0xaa733c, { metalness: 0.42, roughness: 0.43 });
const rib = std(0x5c3b21, { roughness: 0.61 });
const areas = [
  // silhouettes projected onto counter space, ordered from far to near
  [
    [
      -1560,
      809,
      1930,
      'M0 276 Q73 218 157 371L137 466 84 498 80 537 Q24 541 28 595L114 608 108 645 153 645 150 592 Q100 590 108 554 Q167 530 306 548 Q292 587 226 591L225 621 258 635 297 656 309 720 312 730 288 741 236 744 223 768 12 770 0 762 Z',
      0.92,
    ],
    [
      1557,
      843,
      1865,
      'M1353 770 L1408 749 1407 609 1412 603 1412 586 Q1415 578 1449 578 L1449 547 1453 542 1455 524 Q1471 515 1546 520 L1546 484 1551 480 1551 469 Q1608 458 1667 470 L1667 486 1672 489 1672 763 1637 744 1631 776 1593 782 1523 770 1475 787 1352 777Z',
      1,
    ],
  ],
  [
    [
      -1578,
      805,
      1920,
      'M0 581 L101 581 104 579 146 579 145 581 255 581 257 585 257 636 253 640 277 640 279 644 279 683 289 687 289 734 235 802 231 802 215 801 0 802Z',
      1,
    ],
    [
      1584,
      811,
      1750,
      'M1285 755 Q1289 747 1313 745 L1380 698 1441 698 1441 691 1433 685 1433 611 1446 611 1425 556 1433 555 1457 606 1442 540 1453 542 1468 607 1488 536 1502 534 1480 607 1513 539 1525 543 1498 609 1512 613 1512 653 1562 643 1562 610 1546 606 1547 588 1617 417 1613 401 1521 316 1506 315 Q1522 355 1512 389 Q1502 407 1403 383 Q1332 370 1339 352 Q1367 298 1415 292 L1428 249 1455 237 1459 220 1469 222 1465 239 1481 254 1478 278 1513 282 1532 294 1627 377 1659 391 1655 410 1645 417 1588 588 1595 606 1583 619 1585 642 Q1651 647 1649 678 L1649 694 1672 709 1672 782 1654 817 1305 788 1305 771 1288 765Z M1480 295L1495 314 1490 297Z M1628 423L1561 584 1569 584 1634 424Z',
      1,
    ],
  ],
  [
    [
      -1576,
      824,
      1876,
      'M0 736 L16 736 16 628 26 627 Q-6 562 19 561 Q42 558 41 601 Q40 562 57 558 Q81 559 51 628 L72 628 97 563 106 558 135 446 125 431 128 416 156 411 309 326 Q325 303 341 324 L360 323 357 293 373 277 373 265 382 263 386 275 408 283 430 339 Q494 359 502 408 Q481 432 332 447 Q321 438 335 398 L365 354 336 349 177 437 159 459 121 645 126 673 Q180 674 195 690 L199 659 223 641 251 620 371 647 380 693 348 740 314 741 325 750 297 842 0 841Z M315 335L176 418 185 419 315 347Z M138 467L104 598 115 598 148 462Z M17 574Q8 582 23 607 L34 604 Q33 562 17 574Z M56 563 Q40 575 49 598 Q72 570 56 563 Z',
      1,
    ],
    [
      685,
      631,
      1590,
      'M1306 767Q1295 741 1313 715 L1312 682 Q1320 642 1355 604 L1416 580 1488 594 1515 591 1555 588 1621 605 Q1665 625 1644 689 L1667 722 1643 794 1318 784 Z',
      1,
    ],
  ],
];
function rect(w, h, left, top, right, bottom) {
  const g = new T.PlaneGeometry(w, h),
    uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) {
    uv.setXY(i, mix(left, right, uv.getX(i)) / W, 1 - mix(bottom, top, uv.getY(i)) / H);
  }
  return g;
}
function batchLight(p) {
  const lamp = paint(96, 96, (g) => {
    const ramp = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [t, a] of [
      [0, 0.83],
      [0.27, 0.46],
      [0.54, 0.16],
      [1, 0],
    ])
      ramp.addColorStop(t, 'rgba(255,164,53,' + a + ')');
    g.fillStyle = ramp;
    g.fillRect(0, 0, 96, 96);
  });
  const material = basic(lamp, {
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.18,
    depthWrite: false,
  });
  return (x, y, z, w, h) => add(p, new T.PlaneGeometry(w, h), material, x, y, z);
}
function sill(p, x, z, colour) {
  box(p, colour, x, 950, z, 93, 3780, 64);
  for (const side of [-1, 1]) {
    box(p, black, x + side * 49, 950, z + 4, 12, 3780, 74);
    box(p, rib, x + side * 36, 950, z + 35, 7, 3780, 8);
    box(p, bronze, x + side * 31, 950, z + 38, 2, 3780, 5);
  }
  for (const y of [-290, 31, 49, 1486, 1516]) {
    box(p, bronze, x, y, z, 116, 6, 92);
    box(p, colour, x, y + 11, z, 113, 16, 88);
  }
}
function room(parent, name, layer, fabric, j, shadow) {
  const shell = new T.Group(),
    actor = new T.Group(),
    scenery = new T.Group();
  shell.position.x = j * span;
  actor.position.set(offset, 0, 0);
  shell.add(scenery, actor);
  parent.add(shell);
  const glow = batchLight(scenery);
  const wood = j === 0 ? enamel : j === 1 ? black : timber;
  const base = basic(layer);

  // The top of the arch, the wall panels behind the clerk, the returns at
  // the corners and the top of the desk all meet at different depths.
  box(scenery, wood, 0, 1180, -1200, span + 1, 4300, 110);
  const cropL = [303, 289, 515][j],
    cropR = [1383, 1308, 1302][j];
  const wall = add(
    scenery,
    new T.PlaneGeometry(span, backHeight, 32, 12),
    base,
    0,
    backHeight / 2 - 161,
    -1060,
  );
  // Place the photographed walls around a gentle radius to lift the side racks.

  const pos = wall.geometry.attributes.position,
    uv = wall.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const xx = uv.getX(i),
      yy = uv.getY(i);
    const x = mix(cropL, cropR, xx),
      y = mix(651, 0, yy);
    const corner = step(0.2, 0.53, Math.abs(xx - 0.5));
    const depth = corner * 310 + [80, 0, 56][j] * step(0.25, 0.4, yy);
    pos.setZ(i, depth);
    uv.setXY(i, x / W, 1 - y / H);
  }
  add(scenery, rect(span, 2550, cropL, 1, cropR, 119), basic(layer, { color: 0x43372e }), 0, 2957, -1043);
  box(scenery, wood, 0, 1722, -817, span, 68, 533);
  for (const y of [1677, 1761]) box(scenery, rib, 0, y, -549, span, 11, 35);
  box(scenery, black, 0, 1655, -716, span, 56, 215);
  for (const side of [-1, 1]) {
    box(scenery, wood, side * (span * 0.5 - 34), 562, -398, 63, 2268, 1584);
    const panel = add(
      scenery,
      rect(1120, 1900, side < 0 ? 584 : 816, 8, side < 0 ? 969 : 1266, 649),
      base,
      side * (span * 0.5 - 73),
      785,
      -170,
    );
    panel.rotation.y = -side * Math.PI * 0.5;
    sill(scenery, side * (span * 0.5 - 114), -732, wood);
    sill(scenery, side * (span * 0.5 - 76), 390, wood);
  }
  // Continuous tabletop. Use only bare timber for the horizontal projection.
  const table = add(
    scenery,
    rect(
      span,
      edge - desk,
      ...[
        [342, 682, 1331, 925],
        [340, 686, 1260, 896],
        [418, 677, 1277, 880],
      ][j],
    ),
    base,
    0,
    0,
    (desk + edge) * 0.5,
  );
  table.rotation.x = -Math.PI / 2;
  box(scenery, wood, 0, -714, (desk + edge) * 0.5, span + 1, 1419, edge - desk);
  box(scenery, timber, 0, -36, edge - 9, span, 69, 35);
  add(scenery, rect(span, 41, 337, 826, 1295, 871), basic(layer, { color: 0xa67d66 }), 0, -20, edge + 9.8);
  box(scenery, bronze, 0, -52, edge + 9, span, 4, 5);
  box(scenery, black, 0, -84, edge - 8, span, 17, 25);
  for (let i = -1; i <= 1; i++) {
    box(scenery, wood, (i * span) / 3, -668, edge + 12, 919, 903, 32);
    for (const side of [-1, 1]) box(scenery, rib, (i * span) / 3 + side * 485, -652, edge + 16, 15, 989, 26);
    for (const y of [-173, -1139]) box(scenery, rib, (i * span) / 3, y, edge + 13, 982, 18, 35);
  }
  const contact = (x, z, w, h, opacity, y = 3) => {
    const a = add(
      scenery,
      new T.PlaneGeometry(w, h),
      basic(shadow, { transparent: true, opacity, depthWrite: false }),
      x,
      y,
      z,
    );
    a.rotation.x = -Math.PI / 2;
    return a;
  };
  contact(offset, 391, 1760, 1349, 0.64);
  const cast = contact(offset, 571, 790, 625, 0.41, 7);
  for (const [k, [cx, z, height, outline, tint]] of areas[j].entries()) {
    const unit = height / H,
      pivot = k === 0 ? 167 : 1494,
      anchor = [
        [766, 783],
        [808, 820],
        [842, 791],
      ][j][k];
    const mask = cut(W, H, [outline]);
    const mat = basic(layer, { alphaMap: mask, alphaTest: 0.53, side: T.DoubleSide });
    // Seat the cropped back edge inside the vertical frame.
    const object = add(
      scenery,
      new T.PlaneGeometry(W * unit, height, 44, 15),
      mat,
      cx + (W / 2 - pivot) * unit,
      (anchor - H / 2) * unit - 5,
      z,
    );
    object.material.color.multiplyScalar(tint);
    const points = object.geometry.attributes.position;
    for (let a = 0; a < points.count; a++) {
      const dx = points.getX(a) + object.position.x - cx;
      points.setZ(a, -0.00028 * dx * dx - 38 * Math.cos(0.0038 * dx));
    }
    contact(cx, z - 26, 1070, 508, 0.86);
    if ((j === 2 && !k) || (j === 1 && k)) {
      const X = j === 2 ? 418 : 1424,
        Y = j === 2 ? 417 : 380;
      glow(cx + (X - pivot) * unit, (anchor - Y) * unit, z + 8, 583, 496);
    }
  }
  if (j === 0) {
    add(
      scenery,
      rect(446, 615, 105, 0, 297, 264),
      basic(layer, {
        alphaMap: cut(W, H, [
          'M197 0H205V96L214 107 226 115 229 144 Q295 164 289 207L272 230 233 249 160 247 124 233 111 211 Q96 165 172 146 L174 120 193 105 Z',
        ]),
        alphaTest: 0.46,
      }),
      -918,
      1598,
      511,
    );
    // Give the cord its own length. Keep the shade, rings and glass in proportion.
    box(scenery, bronze, -918, 2321, 511, 9, 920, 9);
    glow(-918, 1440, 570, 1015, 940);
  }
  if (j === 2) {
    // Print the previously selected sweater size on the same paper in the last shop.
    const [cx, z, height] = areas[2][1];
    const x = cx + ((1478 - 1494) * height) / H,
      y = ((791 - 663) * height) / H;
    const plate = paint(144, 164, (g, w, h) => {
      g.fillStyle = '#33261c';
      g.textAlign = 'center';
      g.font = '800 107px Manrope';
      g.fillText('M', w / 2, 114);
    });
    const mark = add(
      scenery,
      new T.PlaneGeometry(99, 113),
      basic(plate, { transparent: true, depthWrite: false }),
      x + 5,
      y - 21,
      z - 34,
    );
    mark.rotation.z = -0.19;
    shell.userData.setLetter = (size) => {
      const g = plate.image.getContext('2d');
      g.clearRect(0, 0, 144, 164);
      g.fillText(size, 72, 114);
      plate.needsUpdate = true;
    };
  }
  const haze = paint(32, 256, (g, w, h) => {
    let gradient = g.createLinearGradient(0, 0, 0, h);
    for (const [t, a] of [
      [0, 0.96],
      [0.25, 0.71],
      [0.65, 0.07],
      [0.81, 0.11],
      [1, 0.66],
    ])
      gradient.addColorStop(t, 'rgba(3,15,19,' + a + ')');
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
  });
  add(
    scenery,
    new T.PlaneGeometry(span, 3660),
    basic(haze, { transparent: true, depthWrite: false }),
    0,
    1310,
    -507,
  );
  bakeSet(scenery);
  const perform = makeMerchant(actor, fabric, name);
  return {
    shell,
    at: actor.position,
    act(t, gain, letter) {
      const r = perform(t, gain, letter);
      cast.position.x = offset + r.focus.x * 0.81;
      cast.position.z = 549 + (r.focus.z - 379) * 0.63;
      return r;
    },
  };
}

export async function arcade(set, atlas, yieldFrame) {
  const shadow = shadowMap(256),
    rooms = [];
  for (let j = 0; j < 3; j++) {
    const a = atlas[names[j]],
      layer = atlas[walls[j]];
    a.anisotropy = 4;
    layer.anisotropy = 8;
    rooms.push(room(set, names[j], layer, a, j, shadow));
    await yieldFrame();
  }
  const details = new T.Group();
  set.add(details);
  // The three front windows look through to the next one. No opaque wall
  // crosses the glass, even at the middle of a travelling shot.
  for (let i = -1; i < 3; i++) {
    const x = (i + 0.5) * span;
    sill(details, x, 1014, enamel);
    for (const s of [-1, 1]) {
      box(details, timber, x + 43 * s, 755, 720, 28, 1960, 531);
      box(details, bronze, x + 58 * s, 186, 791, 4, 17, 447);
      box(details, rib, x + 58 * s, 1150, 791, 4, 17, 447);
    }
  }
  bakeSet(details);
  let size = 'M';
  return (cam, path, s, t, letter) => {
    const { x, y, z, ax, ay, az, field, fov, dist, roll, rack, phone } = path(s);
    cam.fov = fov;
    cam.near = Math.max(1, Math.min(dist * 0.045, 100));
    cam.far = 16000;
    cam.updateProjectionMatrix();
    cam.position.set(x, y, z);
    cam.lookAt(ax, ay, az);
    cam.rotateZ(roll);
    cam.updateMatrixWorld();
    if (letter !== size) {
      size = letter;
      rooms[2].shell.userData.setLetter(letter);
    }
    const gain = step(27.12, 28.93, s);
    const optical = vec(ax, ay, az),
      forward = cam.getWorldDirection(vec());
    const seen = [],
      poses = [];
    for (let i = 0; i < 3; i++) {
      const { shell, act, at } = rooms[i];
      shell.visible = Math.abs(shell.position.x - ax) < span * 0.62 + field * cam.aspect * 0.92;
      if (!shell.visible) continue;
      const v = act(t, i === 0 ? gain : 1, letter);
      const point = vec(at.x + i * span, 0, 0);
      const focus = v.focus.add(point),
        eyes = v.eyes.add(point);
      const face = eyes.clone().lerp(focus, rack);
      const nearWeight = 1 - step(955, 2250, Math.abs(ax - (offset + i * span)));
      optical.lerp(face, nearWeight * step(26.78, 27.34, s));
      seen.push(i);
      if (globalThis.__MC_VERIFY__) {
        poses.push({
          name: names[i],
          turn: v.turn,
          tap: v.tap,
          slip: v.slip,
          lift: v.lift,
          grip: v.grip,
          focus: focus.clone().project(cam).toArray(),
          eyes: eyes.clone().project(cam).toArray(),
        });
      }
    }
    const onMark = step(26.7, 28.03, s);
    const amount = mix(0.45, phone ? 2.7 : 1.99, onMark);
    return {
      field,
      fov,
      cam: [x, y, z],
      aim: [ax, ay, az],
      views: seen,
      poses,
      lens: {
        focal: Math.max(0.15, optical.sub(cam.position).dot(forward)),
        amount,
        strength: step(26.14, 26.68, s),
      },
    };
  };
}
