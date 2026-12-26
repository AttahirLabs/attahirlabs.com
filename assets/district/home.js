import { path, crossingCue } from './journey.js';
import {
  chapter,
  atSecond,
  atPosition,
  stockTime,
  shotDuration as duration,
  stops,
  teaPick,
  margin,
  review,
  typeHeight,
  matchField,
  varieties,
} from './chapters.js';
// Scroll sets the camera position. The actor clock advances independently.
// A real HTML storefront and working price selector are present without WebGL.
(() => {
  const $ = (sel) => document.querySelector(sel),
    all = (sel) => [...document.querySelectorAll(sel)];

  const clamp = (x) => Math.min(1, Math.max(0, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
  const progressAt = atSecond;
  const crossing = crossingCue();
  const el = $('#stage'),
    route = $('#route'),
    canvas = $('#film'),
    titles = all('[data-chapter]'),
    examples = all('[data-exercise]'),
    index = $('.tour-index'),
    points = all('#points i'),
    hero = $('#hero'),
    day = $('#day'),
    top = $('#top'),
    shade = $('#shade'),
    demo = $('#demo'),
    slider = $('#slider'),
    play = $('#play'),
    jump = $('#jump'),
    meter = $('#meter'),
    video = $('#walk'),
    still = $('#stills'),
    streetImage = $('#street');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = matchMedia('(min-height: 612px) and (min-width: 320px)');
  const connection = navigator.connection;
  const room = document.createElement('div');
  room.className = 'still-room';
  room.ariaHidden = 'true';
  canvas.before(room);
  let W,
    H,
    routeAt,
    phone,
    distance,
    active = false,
    selection = 'M',
    sceneName = '',
    current = 0,
    target = 0;
  let camera = null,
    loading = false,
    unavailable = false,
    frame = 0,
    last = 0,
    motion = 0,
    porterTime = 0,
    clearance = 0,
    ambientUntil = 0;
  let running = null,
    drag = false,
    offscreen = false,
    scrollOwned = null,
    paused = false;
  const allow = () =>
    viewport.matches &&
    !reduced.matches &&
    !connection?.saveData &&
    !['slow-2g', '2g'].includes(connection?.effectiveType);
  function header(alpha = 1, dayAlpha = 0) {
    const inShot = active ? scrollY <= distance + 6 : scrollY < 16;
    top.classList.toggle('in-film', inShot);
    top.classList.toggle('at-demo', inShot && dayAlpha > 0.51);
    const hidden = inShot && alpha < 0.38;
    top.inert = hidden;
    top.style.opacity = inShot ? alpha : 1;
    if (hidden && top.querySelector('[data-menu-toggle]').getAttribute('aria-expanded') === 'true') {
      top.querySelector('[data-menu-toggle]').click();
    }
  }
  let damping = null;
  let frameBox = null;
  function sizes() {
    frameBox = null;
    damping = null;
    W = el.clientWidth;
    H = el.clientHeight;
    phone = W <= H;
    routeAt = path(W, H);
    distance = Math.max(1, route.offsetHeight - H);
    camera?.resize();
  }
  // Pair a visible chapter title with the existing product name on the
  // destination page. The app directory already handles its own card links.
  const ownership = new WeakMap();
  function titleTransition(transition, url) {
    if (!transition || !url || !active || reduced.matches || scrollY > distance + 1) return;
    const dest = new URL(url, location.href);
    if (dest.origin !== location.origin) return;
    const sample = dest.hash === '#tour-example';
    if (dest.hash && !sample) return;
    const link = (sample ? examples : titles).find(
      (el) => !el.inert && el.querySelector('a').pathname === dest.pathname,
    );
    if (!link) return;
    const title = link.querySelector(sample ? '[data-choice][aria-pressed=true]' : 'h2');
    if (!title.getClientRects().length) return;
    // Only one element may own this name in a document. An early browser
    // scroll restoration can briefly expose the matching catalogue card.
    const tile = !sample ? $('#apps [data-app="' + link.dataset.chapter + '"] .app-title') : null;
    for (const item of tile?.querySelectorAll('h3,img') || [])
      item.style.removeProperty('view-transition-name');
    ownership.set(title, transition);
    title.style.viewTransitionName = sample ? 'tour-choice' : 'product-name';
    const clear = () => {
      if (ownership.get(title) !== transition) return;
      title.style.removeProperty('view-transition-name');
      ownership.delete(title);
    };
    transition.finished.then(clear, clear);
  }
  // Keep a return mark in the current history entry. It is valid only when
  // traversing back from the linked product, never on a new visit or a reload.
  // The scene can be several screens shorter before the sticky rail is ready.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (
      !a ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey ||
      a.target === '_blank'
    )
      return;
    const valid =
      active &&
      a.origin === location.origin &&
      a.closest('#stage .chapter,#stage .exercise,#stage #demo') &&
      stops.some((s) => a.pathname === '/apps/' + s.id + '/') &&
      !a.closest('[inert]');
    if (valid) remember('tourReturn', { path: a.pathname, hash: a.hash, q: current, t: motion });
    else if (history.state?.tourReturn) remember('tourReturn', null);
  });
  addEventListener('pageswap', (e) => titleTransition(e.viewTransition, e.activation?.entry?.url));
  function returnToTour() {
    const from = window.navigation?.activation?.from?.url;
    const mark = history.state?.tourReturn;
    if (active && from && mark && window.navigation?.activation?.navigationType === 'traverse') {
      const other = new URL(from);
      if (
        other.origin === location.origin &&
        other.pathname === mark.path &&
        other.hash === mark.hash &&
        Number.isFinite(mark.q) &&
        mark.q >= 0 &&
        mark.q <= 1 &&
        Number.isFinite(mark.t)
      ) {
        cancel();
        offscreen = false;
        motion = mark.t;
        setP(mark.q);
        current = damping = target;
        const gate = crossing(chapter(current).p, 0);
        porterTime = gate.seconds;
        clearance = gate.clearance;
        draw(target, motion, undefined, porterTime);
        label();
        warm();
      }
    }
  }
  addEventListener('pagereveal', (e) => {
    returnToTour();
    titleTransition(e.viewTransition, window.navigation?.activation?.from?.url);
  });
  const controls = $('#rail');
  const vignette = $('#vignette');

  const letter = $('#transfer'),
    product = $('.picture'),
    sizeTag = $('.picture strong');
  const details = [
    $('.intro .demo-actions'),
    $('.intro .kicker'),
    $('.intro h2'),
    $('.intro p'),
    $('.productName'),
    $('.sizes'),
    $('.demo-note'),
  ];
  function registration() {
    return (frameBox ??= {
      box: product.parentElement.getBoundingClientRect(),
      stage: el.getBoundingClientRect(),
      target: parseFloat(getComputedStyle(sizeTag).fontSize),
    });
  }
  function landing(p, push) {
    if (push > 0 && push < 1) {
      const { box, stage, target } = registration();
      const startX = box.left - stage.left + box.width * 0.489;
      const startY = box.top - stage.top + ((box.width * 2) / 3) * 0.539;
      const zoom = Math.exp(Math.log(Math.max(W, H) / (box.width * 0.048)) * push);
      const x = (W / 2 - startX) * step(0, 0.68, push);
      const y = (H / 2 - startY) * step(0, 0.68, push);
      product.style.transform =
        'translate3d(' + x + 'px,' + y + 'px,0) scale(' + zoom + ') rotate(' + -0.086 * push + 'rad)';
      sizeTag.style.opacity = 0;
      const match = step(0.31, 0.644, push);
      const px = mix(x + startX, W / 2, match);
      const py = mix(y + startY, H / 2, match);
      const size = mix(target * zoom, (H * typeHeight) / matchField(W / H), match);
      const angle = (1 - match) * 0.087266 * (1 - push);
      if (letter.textContent !== selection) letter.textContent = selection;
      letter.style.transform =
        'translate3d(' +
        px +
        'px,' +
        py +
        'px,0) translate(-50%,-50%) rotate(' +
        angle +
        'rad) scale(' +
        size / 100 +
        ')';
      letter.style.opacity = 1 - step(0.805, 0.842, push);
      return;
    }
    // The registration point in the studio shot is the centre of the paper tag.
    const active = p >= 0.819 && p < 0.983;
    if (!active) {
      if (letter.style.opacity !== '0' || product.style.transform !== 'none') {
        letter.style.opacity = 0;
        product.style.transform = 'none';
        sizeTag.style.opacity = 1;
      }
      return;
    }
    const { field, ay } = routeAt(p);
    // Match the tag width, board angle and glyph centre on both sides of the cut.
    // The product photo is used in HTML space to keep the destination fully interactive.
    // Measure once. Updating the letter before every layout read can cost an
    // entire animation frame on the largest step of the product transition.
    const { box, stage, target } = registration();
    const endX = box.left - stage.left + box.width * 0.489;
    const endY = box.top - stage.top + box.width * (2 / 3) * 0.539;
    const rack = step(0.874, 0.98, p);
    const paper = (H * 9.86) / field;
    const glyph = (H * 5.199) / field;
    const size = Math.exp(mix(Math.log(glyph), Math.log(target), rack));
    const k = Math.pow(paper / (box.width * 0.1342), 1 - rack);
    const x = mix(W * 0.5 + (0.012 * H) / field, endX, rack);
    const y = mix(H * 0.5 + ((-0.287 + ay + 14.24) * H) / field, endY, rack);
    const angle = mix(0.108 - 0.08 * step(0.73, 0.9, p), 0.087266, rack);
    const height = mix(0.942, 1, rack);
    const shiftY = 0.077 * (1 - rack) * paper;
    const shiftX = -0.002 * (1 - rack) * paper;
    product.style.transform = `translate3d(${x - endX + shiftX}px,${y - endY + shiftY}px,0) scale(${k},${k * mix(0.911, 1, rack)}) rotate(${angle - 0.087266}rad)`;
    const glyphText = selection;
    if (letter.textContent !== glyphText) letter.textContent = glyphText;
    letter.style.opacity = 1;
    sizeTag.style.opacity = 0;
    letter.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}rad) scale(${size / 100},${(size / 100) * height})`;
  }

  function draw(q, t, decoded, cue, lift = clearance) {
    const v = phone,
      route = chapter(q);
    const { s, i, p, at, intro, example, push, page, label: jumpName, shop, narration } = route;
    if (camera) {
      try {
        camera.draw(p, t, decoded, cue, lift, route, selection);
        if (globalThis.__MC_VERIFY__) Object.assign(window.__mcPose, { p: q, station: p, s, i });
        el.classList.add('rendered');
      } catch (err) {
        console.error(err);
        loseCamera();
      }
    }
    if (!camera) {
      const frame = ['pack', 'tea', 'dispatch', 'ledger'][i];
      if ((p > 0.062 && p < 0.95) || i) {
        const alternate = selection !== 'M' && i !== 2 ? '-' + selection.toLowerCase() : '';
        const file = 'atelier/' + frame + '-still' + alternate + (phone ? '-tall' : '') + '.webp';
        if (room.dataset.scene !== file) {
          room.dataset.scene = file;
          room.style.backgroundImage = 'url("' + assetURL(file) + '")';
        }
      }
      room.style.opacity = step(0.18, 0.36, p);
      still.style.transform = 'scale(' + (1 + step(0, 0.32, p) * 1.4) + ')';
      room.classList.toggle('shop', !!i);
      room.style.backgroundPosition = phone ? 'center 69%' : i ? '68% center' : '72% center';
      room.style.transform = i
        ? 'translateY(' +
          (phone ? 5 * step(...at.explain, s) : 0) +
          '%) scale(' +
          (1 + step(at.enter[0], at.leave[0], s) * 0.056) +
          ')'
        : 'scale(' + (1 + step(0.13, 0.355, p) * 0.016 + step(0.555, 0.945, p) * 0.55) + ')';
    }
    const dayAlpha = (camera ? step(0.889, 0.934, p) : step(0.772, 0.926, p)) * page;
    const a = 1 - step(0.008, 0.107, p),
      b = intro,
      c = i ? 0 : example;
    const delta = v ? 0 : -50;
    const reveal = (node, alpha, transform, enabled = alpha >= 0.43) => {
      const wasVisible = node.style.opacity !== '0';
      if (!alpha && !wasVisible && node.inert) return;
      if (!enabled && node.contains(document.activeElement)) slider.focus({ preventScroll: true });
      node.style.opacity = alpha;
      node.style.transform = transform;
      if (node.inert === enabled) node.inert = !enabled;
    };
    el.classList.toggle('light', dayAlpha > 0.51);
    reveal(
      hero,
      a,
      'translate3d(' + (a - 1) * (v ? 0 : 7) + 'vw,' + (delta + (a - 1) * (v ? 25 : 5)) + '%,0)',
    );
    for (let j = 0; j < titles.length; j++) {
      const o = i === j ? b : 0;
      reveal(titles[j], o, 'translate3d(0,' + (delta + (1 - o) * (s < at.title ? 11 : -13)) + '%,0)');
      if (j === 0) continue;
      const e = i === j ? example : 0;
      reveal(examples[j - 1], e, 'translate3d(0,' + (delta + (1 - e) * (s < at.example ? 9 : -10)) + '%,0)');
    }
    const arrival = (camera ? step(0.856, 0.896, p) : step(0.827, 0.938, p)) * (1 - step(0.645, 0.78, push));
    reveal(demo, arrival, 'none', c >= 0.55);
    for (const node of details) {
      node.style.opacity = c;
      node.style.transform = 'translate3d(0,' + (1 - c) * (s >= at.example ? -2 : 2) + 'svh,0)';
    }
    if (camera) landing(p, push);
    else {
      landing(0, 0);
      product.style.transform = 'scale(' + (1 + 0.18 * (1 - step(0.83, 0.985, p))) + ')';
    }
    day.style.opacity = dayAlpha;
    const shift = i
      ? step(at.enter[0] - 0.51, at.enter[1], s) * (1 - step(at.leave[0], at.leave[1] + 0.23, s))
      : b;
    shade.style.opacity = shift;
    if (v) shade.style.setProperty('--example', i ? step(at.explain[0] - 0.18, at.explain[1] + 0.25, s) : 0);
    const navOpacity = Math.max(a, shift, c);
    header(navOpacity, dayAlpha);
    meter.style.transform = 'scaleX(' + q + ')';
    slider.value = Math.round(q * 1000);
    controls.style.setProperty(
      '--dim',
      String(
        Math.max(
          (camera ? step(0.763, 0.813, p) : 0) * (1 - step(0.923, 0.947, p)),
          step(24.52, 25.48, s) * (1 - step(28, 29.46, s)),
          shop && s > 26.6 ? (1 - shift) * 0.84 : 0,
        ),
      ),
    );
    controls.classList.toggle(
      'over-photo',
      !!camera && ((p >= 0.782 && p < 0.935) || (s > 25.07 && s < 27.5)),
    );
    vignette.style.opacity = shop ? step(27.05, 28.31, s) : step(0.015, 0.16, p) * (1 - step(0.8, 0.87, p));
    const name = narration + jumpName;
    if (sceneName !== name) {
      sceneName = name;
      jump.querySelector('span').textContent = jumpName;
      jump.dataset.to = String(route.cue);
      jump.querySelector('b').textContent = '↓';
      slider.setAttribute('aria-valuetext', narration);
      controls.dataset.part = String(i);
      for (const btn of index.querySelectorAll('button')) {
        if (s >= stops[i].enter[0] && Number(btn.dataset.stop) === i)
          btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      }
    }
    current = q;
  }
  function loseCamera() {
    camera = null;
    unavailable = true;
    el.classList.remove('rendered');
    if (active) request();
  }
  function request() {
    if (!frame && !document.hidden && active) {
      if (!last || performance.now() - last > 130) last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  const assetURL = (path) => '/assets/district/' + path;
  const stopVideo = () => {
    if (!video.paused) video.pause();
  };
  let attempted = false;
  function startVideo() {
    if (
      paused ||
      !active ||
      document.hidden ||
      offscreen ||
      current >= atSecond(6.35) ||
      attempted ||
      !video.paused
    )
      return;
    if (!video.getAttribute('src')) video.src = assetURL('street.mp4');
    attempted = true;
    video.play().catch(() => {});
  }
  function warm() {
    if (!active || document.hidden || offscreen || scrollY > distance) return;
    if (!paused) ambientUntil = performance.now() + 7500;
    request();
    if (!camera && !loading && !unavailable) {
      loading = true;
      import('./camera.js?v=633c94d48e5c')
        .then((mod) => (active ? mod.makeCamera({ canvas, video, el, streetImage }) : null))
        .then((api) => {
          if (api) {
            camera = api;
            if (active) {
              sizes();
              request();
            }
          }
        })
        .catch((err) => {
          console.warn(err);
          loseCamera();
        })
        .finally(() => {
          loading = false;
        });
    }
    startVideo();
  }
  video.addEventListener('playing', () => el.classList.add('has-frame'));
  video.addEventListener('pause', () => {
    attempted = false;
  });
  canvas.addEventListener('webglcontextlost', loseCamera);
  function setP(p) {
    target = clamp(p);
    scrollOwned = target * distance;
    window.scrollTo({ top: scrollOwned, behavior: 'instant' });
  }
  function tick(now) {
    frame = 0;
    if (!active || document.hidden || offscreen) return;
    const dt = last === 0 ? 1 / 60 : Math.min(0.08, (now - last) / 1000);
    last = now;
    const live = !paused && (!!running || now < ambientUntil);
    const lastMotion = motion;
    let destination = null;
    if (live && !running?.full) motion += dt;
    if (running) {
      const { start, from, to, len, full } = running;
      // Spend the opening beat on the street while assets decode. Never trap
      // the visitor on a slow connection or when WebGL isn't available.
      if (
        loading &&
        full &&
        from === 0 &&
        now - start < 2800 &&
        now - start > 1050 &&
        !camera &&
        !unavailable
      ) {
        running.heldAt ??= now;
        draw(target, motion, undefined, porterTime);
        request();
        return;
      }
      if (running.heldAt) {
        running.start += now - running.heldAt;
        running.heldAt = 0;
      }
      const t = clamp((now - running.start) / (len * 1000));
      if (full) motion = running.take + t * len;
      setP(full ? progressAt(t * len + from) : mix(from, to, ease(t)));
      if (t === 1) {
        destination = running.focus;
        running = null;
        label();
      }
    }
    // A critically damped carriage rounds the start AND end of a wheel notch.
    // Two stable poles, evaluated analytically for arbitrary refresh rates.
    // In a drag the thumb always has direct control. Never intercept native scrolling.
    let next = target;
    if (!running && !drag && scrollY <= distance + 2 && Math.abs(current - target) > 0.00006) {
      if (damping == null || (damping - current) * (target - current) < 0) damping = current;
      const w = dt * 25.6,
        decay = Math.exp(-w);
      next = target + (current - target + w * (damping - target)) * decay;
      damping = target + (damping - target) * decay;
      next = Math.max(Math.min(current, target), Math.min(Math.max(current, target), next));
    } else damping = target;
    const gate = crossing(stockTime(atPosition(next)), live ? motion - lastMotion : 0);
    porterTime = gate.seconds;
    clearance = gate.clearance;
    draw(next, motion, undefined, porterTime);
    if (destination && !destination.closest('[inert]')) {
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    if (!live || next >= atSecond(6.35)) stopVideo();
    else if (next < atSecond(6.35)) startVideo();
    if (
      running ||
      next !== target ||
      (live && (next < atSecond(19) || next > atSecond(24.4)) && (camera || !video.paused))
    )
      request();
  }
  function label() {
    const text = running ? 'Pause tour' : target > 0.995 ? 'Replay tour' : 'Play tour';
    if (play.querySelector('span').textContent === text) return;
    play.querySelector('span').textContent = text;
    play
      .querySelector('path')
      .setAttribute('d', running ? 'M4 3H10V21H4ZM14 3H20V21H14Z' : 'M6 3L21 12 6 21Z');
  }
  function cancel() {
    if (!running) return;
    running = null;
    target = current;
    ambientUntil = 0;
    stopVideo();
    label();
  }
  // A jump between nonadjacent apps would compress up to a minute of motion
  // into two seconds. Use a short dissolve for that shortcut. Normal scrolling,
  // the scrubber and moves to the next scene always follow the actual rail.
  function go(to, keyboard = false) {
    cancel();
    paused = false;
    index.open = false;
    if (to === 'apps') {
      const apps = $('#apps');
      apps.scrollIntoView({ behavior: 'instant' });
      if (keyboard) {
        apps.tabIndex = -1;
        apps.focus({ preventScroll: true });
      }
      return;
    }
    const end = chapter(+to);
    const section = end.example > 0.5 ? (end.i ? examples[end.i - 1] : demo) : titles[end.i];
    const focus = keyboard && section?.querySelector('h2');
    if (Math.abs(+to - current) > 0.254) {
      const place = () => {
        if (!active) return;
        setP(+to);
        current = damping = target;
        const gate = crossing(end.p, 0);
        porterTime = gate.seconds;
        clearance = gate.clearance;
        draw(current, motion, undefined, porterTime);
        label();
        if (focus) {
          focus.tabIndex = -1;
          focus.focus({ preventScroll: true });
        }
        warm();
      };
      if (document.startViewTransition) {
        const cut = document.startViewTransition(place);
        cut.ready.catch(() => {});
      } else place();
      return;
    }
    running = {
      focus,
      start: performance.now(),
      from: current,
      to: +to,
      len: Math.min(2.4, Math.max(1.06, Math.abs(current - to) * 11.4)),
    };
    label();
    warm();
    request();
  }
  play.addEventListener('click', () => {
    if (running) {
      paused = true;
      cancel();
      return;
    }
    paused = false;
    let from = 0;
    if (current > 0.004 && current < 0.995) {
      from = atPosition(current);
    }
    if (!from) {
      porterTime = 0;
      motion = 0;
      clearance = 0;
      crossing(0, 0, true);
      if (video.readyState >= 1) video.currentTime = 0;
    }
    running = { start: performance.now(), from, len: duration - from, full: true, take: motion };
    attempted = false;
    label();
    warm();
    request();
  });
  all('[data-to]').forEach((b) =>
    b.addEventListener('click', (event) => go(b.dataset.to, event.detail === 0)),
  );
  points.forEach((p, j) => {
    p.style.left = atSecond(stops[j].title) * 100 + '%';
  });
  index.addEventListener('toggle', () => {
    if (index.open) cancel();
  });
  document.addEventListener('pointerdown', (e) => {
    if (index.open && !index.contains(e.target)) index.open = false;
  });
  index.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !index.contains(e.relatedTarget)) index.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && index.open) {
      index.open = false;
      index.querySelector('summary').focus({ preventScroll: true });
    }
  });
  index.querySelector('a').addEventListener('click', () => {
    index.open = false;
  });
  all('[data-stop]').forEach((btn) =>
    btn.addEventListener('click', (e) => {
      index.querySelector('summary').focus({ preventScroll: true });
      go(atSecond(stops[Number(btn.dataset.stop)].title), e.detail === 0);
    }),
  );
  all('[data-demo-index]').forEach((btn) =>
    btn.addEventListener('click', (e) => {
      if (active) go(atSecond(stops[Number(btn.dataset.demoIndex)].example), e.detail === 0);
    }),
  );
  function remember(key, value) {
    try {
      history.replaceState({ ...history.state, [key]: value }, '');
    } catch {
      // Controls still work in restricted file viewers.
    }
  }
  const restores = [];
  // Transfer only fixed sample values. Real store details never enter these examples.
  function exampleLink(node) {
    const link = node.querySelector('.chapter-actions a');
    const url = new URL(link.href);
    const choice = node.querySelector('[aria-pressed=true][data-choice]');
    url.searchParams.set('example', choice.dataset.choice);
    if (node.dataset.exercise !== 'margin') url.searchParams.set('size', selection);
    url.hash = 'tour-example';
    link.href = url.href;
  }
  for (const node of examples) {
    const buttons = [...node.querySelectorAll('[data-choice]')];
    const result = node.querySelector('output');
    const key = node.dataset.exercise;
    const change = (b) => {
      const v = b.dataset.choice;
      let label, tail;
      if (key === 'tea') {
        const qty = teaPick(v);
        if (!qty) return;
        label = 'Pick ' + qty.a + ' from lot A';
        tail = qty.b ? ', then ' + qty.b + ' from lot B.' : '. Leave lot B for later.';
      } else if (key === 'margin') {
        const costs = margin(v);
        if (!costs) return;
        label = '$' + costs.gross + ' left · ' + costs.percent + '% margin.';
        tail =
          costs.target === 80
            ? ' $80 meets your target.'
            : ' Sell at $' + costs.target.toFixed(2) + ' for 40%.';
      } else {
        const edit = review(v);
        if (!edit) return;
        label = edit.changed ? 'Newer price.' : 'Price matches.';
        tail = edit.changed ? ' Review the $35 edit before restoring.' : ' Preview the earlier $48 price.';
      }
      for (const option of buttons) option.setAttribute('aria-pressed', String(b === option));
      const strong = document.createElement('strong');
      strong.textContent = label;
      result.replaceChildren(strong, document.createTextNode(tail));
      exampleLink(node);
    };
    const stateKey = 'tour-' + key;
    const initial = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
    restores.push(() => {
      const selected = buttons.find((b) => b.dataset.choice === history.state?.[stateKey]) || initial;
      if (selected.getAttribute('aria-pressed') !== 'true') change(selected);
      else exampleLink(node);
    });
    for (const b of buttons) {
      b.disabled = false;
      b.addEventListener('click', () => {
        cancel();
        change(b);
        remember(stateKey, b.dataset.choice);
      });
    }
  }
  const choices = all('[data-size]');
  const showSize = (size) => {
    if (!choices.some((button) => button.dataset.size === size)) return;
    selection = size;
    examples.forEach(exampleLink);
    $('[data-variety]').textContent = varieties[size];
    all('[data-variant]').forEach((node) => (node.textContent = selection));
    for (const option of choices) {
      const selected = option.dataset.size === selection;
      option.setAttribute('aria-pressed', String(selected));
      option.querySelector('span').textContent = selected ? '$36' : '$48';
    }
    $('#saving').textContent = '25% off size ' + selection;
    $('[data-continue]').href =
      '/apps/stockclearance/?size=' + selection + '#walkthrough';
  };
  // The knitted tag is shared by the two pages during a browser transition.
  // A fresh document on Back needs the same letter even without a cached DOM.
  const restoreSamples = () => {
    showSize(history.state?.knitSize);
    for (const restore of restores) restore();
  };
  for (const b of choices) {
    b.disabled = false;
    b.addEventListener('click', () => {
      cancel();
      showSize(b.dataset.size);
      remember('knitSize', selection);
    });
  }
  restoreSamples();
  addEventListener('pageshow', restoreSamples);
  addEventListener('popstate', restoreSamples);
  slider.addEventListener('input', () => {
    const position = Number(slider.value) * 0.001;
    cancel();
    paused = false;
    setP(position);
    // Keep the value and the displayed angle together on a held arrow key.
    current = target;
    damping = target;
    label();
    warm();
    request();
  });
  slider.addEventListener('pointerdown', () => {
    drag = true;
    cancel();
  });
  for (const name of ['pointerup', 'pointercancel', 'change', 'lostpointercapture'])
    window.addEventListener(name, () => {
      drag = false;
    });
  for (const name of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    addEventListener(
      name,
      (e) => {
        if (!active) return;
        if (
          name === 'keydown' &&
          !['Tab', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', ' '].includes(e.key)
        )
          return;
        if (
          e.target?.closest?.('#play') &&
          ['pointerdown', 'touchstart', 'keydown'].includes(name) &&
          e.key !== 'Escape'
        )
          return;
        cancel();
        if (e.key === 'Escape') {
          paused = true;
          ambientUntil = 0;
          stopVideo();
          return;
        }
        if (['wheel', 'touchstart', 'keydown'].includes(name)) paused = false;
        if (e.key !== 'Escape' && !e.target?.closest?.('a,.al-header')) warm();
      },
      { passive: true },
    );
  }
  controls.addEventListener(
    'pointerenter',
    (e) => {
      if (e.pointerType === 'mouse') warm();
    },
    { passive: true },
  );
  controls.addEventListener('focusin', warm, { passive: true });
  function scroll() {
    if (!active) {
      header();
      return;
    }
    // Ignore only the native scroll event caused by our own last scrollTo.
    if (scrollOwned !== null && Math.abs(scrollY - scrollOwned) < 1.1) {
      scrollOwned = null;
      return;
    }
    scrollOwned = null;
    if (running) cancel();
    paused = false;
    target = clamp(scrollY / distance);
    if (target === 1 || target === 0) frameBox = null;
    offscreen = scrollY > distance + H + 8;
    if (scrollY > distance + 6) header();
    if (offscreen) {
      stopVideo();
      if (current !== 1) draw(1, motion, undefined, 8);
      return;
    }
    if (target > 0 && scrollY <= distance) warm();
    label();
    request();
  }
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('pagehide', () => {
    cancel();
    stopVideo();
    ambientUntil = 0;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancel();
      stopVideo();
      cancelAnimationFrame(frame);
      frame = 0;
      ambientUntil = 0;
    } else scroll();
  });
  function configure() {
    scrollOwned = null;
    const was = active;
    // Don't change the reader's position in the lower page when a preference changes.
    const catalogue = $('#apps');
    const anchor = catalogue.getBoundingClientRect().top;
    const restore = () => {
      if (anchor < 0 && was !== active) window.scrollBy(0, catalogue.getBoundingClientRect().top - anchor);
    };
    active = allow();
    cancel();
    paused = false;
    route.classList.toggle('is-tour', active);
    controls.hidden = !active;
    if (!active) index.open = false;
    if (!active) {
      stopVideo();
      ambientUntil = 0;
      for (const node of [
        hero,
        demo,
        product,
        letter,
        ...titles,
        ...examples,
        still,
        day,
        shade,
        sizeTag,
        ...details,
      ])
        node.removeAttribute('style');
      el.classList.remove('light', 'has-frame', 'rendered');
      top.inert = hero.inert = demo.inert = false;
      for (const n of [...titles, ...examples]) n.inert = false;
      room.style.opacity = 0;

      restore();
      header();
      return;
    }
    sizes();
    restore();
    current = target = clamp(scrollY / distance);
    offscreen = scrollY > distance + H;
    draw(target, motion, undefined, porterTime);
    label();
    if (was) request();
    if (current > 0 && !offscreen) warm();
  }
  let width = innerWidth,
    height = innerHeight;
  addEventListener('resize', () => {
    // Collapsing mobile chrome changes the visual viewport during normal scrolling.
    if (innerWidth === width && active === allow() && (phone || innerHeight === height)) return;
    width = innerWidth;
    height = innerHeight;
    configure();
  });
  document.fonts?.ready?.then(() => {
    frameBox = null;
  });
  reduced.addEventListener('change', configure);
  connection?.addEventListener?.('change', () => {
    if (active !== allow()) configure();
  });
  // Don't fetch film or WebGL while the page is waiting for its first input.
  hero.addEventListener(
    'pointermove',
    (e) => {
      if (
        paused ||
        e.pointerType !== 'mouse' ||
        !active ||
        scrollY ||
        document.hidden ||
        video.getAttribute('src')
      )
        return;
      startVideo();
      setTimeout(() => {
        if (!running && performance.now() > ambientUntil) stopVideo();
      }, 4200);
    },
    { passive: true },
  );
  addEventListener('pageshow', scroll);
  configure();
  returnToTour();
  if (globalThis.__MC_VERIFY__) {
    window.__mc = {
      atSecond,
      atPosition,
      chapter,
      stops,
      available: () => !!camera,
      boot: warm,
      draw(p, t, decoded, elevation = 0) {
        cancelAnimationFrame(frame);
        frame = 0;
        running = null;
        target = p;
        motion = t;
        ambientUntil = 0;
        stopVideo();
        draw(p, t, decoded, t, elevation);
        return window.__mcPose;
      },
    };
  }
})();
