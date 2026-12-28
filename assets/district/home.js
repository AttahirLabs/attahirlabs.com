import {
  chapter,
  atSecond,
  atPosition,
  stops,
  teaPick,
  margin,
  review,
  varieties,
} from './chapters.js?v=e2a3503a5e02';
import { shopCamera, sweaterWidth, knitX } from './travel.js?v=286bbd7ad888';
// Native scroll owns the camera. The miniature street has its own playback clock.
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
  const sample = { size: 'M', tea: 18, charge: 12, price: 36 };
  const el = $('#stage'),
    route = $('#route'),
    canvas = $('#film'),
    titles = all('[data-chapter]'),
    examples = all('[data-exercise]'),
    hero = $('#hero'),
    studio = $('#studio'),
    top = $('#top'),
    shade = $('#shade'),
    demo = $('#demo'),
    video = $('#walk'),
    still = $('#stills'),
    streetImage = $('#street');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = matchMedia('(min-height: 612px) and (min-width: 320px)');
  const connection = navigator.connection;
  const rooms = stops.map((stop) => {
    const room = document.createElement('div');
    room.className = 'still-room';
    room.ariaHidden = 'true';
    canvas.before(room);
    return room;
  });
  let W,
    H,
    phone,
    distance,
    active = false,
    selection = 'M',
    current = 0,
    target = 0;
  let camera = null,
    joining = 0,
    loading = false,
    unavailable = false,
    frame = 0,
    last = 0,
    motion = 0,
    ambientUntil = 0;
  let demoMove = null,
    offscreen = false,
    scrollOwned = null,
    paused = false;
  const motionAllowed = () =>
    !reduced.matches && !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType);
  const allow = () => viewport.matches && motionAllowed();
  function header(alpha = 1) {
    const inShot = active ? scrollY <= distance + 6 : scrollY < 16;
    top.classList.toggle('in-film', inShot);
    const hidden = inShot && alpha < 0.38;
    top.inert = hidden;
    top.style.opacity = inShot ? alpha : 1;
    if (hidden && top.querySelector('[data-menu-toggle]').getAttribute('aria-expanded') === 'true') {
      top.querySelector('[data-menu-toggle]').click();
    }
  }
  let damping = null,
    landing,
    path;
  function sizes() {
    damping = null;
    W = el.clientWidth;
    H = el.clientHeight;
    phone = W <= H;
    distance = Math.max(1, route.offsetHeight - H);
    // Measure the responsive box only on resize. The camera and the
    // fallback place the same knit at the same point, including its tag.
    product.style.transform = 'none';
    const stage = el.getBoundingClientRect();
    const box = product.getBoundingClientRect();
    landing = {
      x: (box.left - stage.left + (box.width * 528) / 1080) / W,
      y: (box.top - stage.top + (box.height * 388) / 720) / H,
      w: box.width,
    };
    path = shopCamera(W, H, landing);
    if (camera) camera.resize(path);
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
  // The scene can be several screens shorter before the sticky stage is ready.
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
        draw(target, motion);
        warm();
      }
    }
  }
  addEventListener('pagereveal', (e) => {
    returnToTour();
    titleTransition(e.viewTransition, window.navigation?.activation?.from?.url);
  });
  const vignette = $('#vignette');

  const product = $('#demo .picture');
  // Fallback views are rendered from the very same product counters.
  function posters(s) {
    for (const [j, room] of rooms.entries()) {
      const starts = [1.78, 24.47, 39.65, 54.09];
      const begin = starts[j],
        end = starts[j + 1] || 75;
      if (s < begin - 0.8 || s > end + 4.68) {
        room.style.opacity = 0;
        continue;
      }
      const file = 'displays/' + stops[j].id + (phone ? '-portrait' : '') + '.webp';
      if (room.dataset.scene !== file) {
        room.dataset.scene = file;
        room.style.backgroundImage = 'url("' + assetURL(file) + '")';
      }
      const f = step(begin, begin + 4.18, s);
      const g = step(end, end + 4.18, s);
      room.style.opacity = f * (1 - g);
      const lift = phone && j ? step(...stops[j].explain, s) * (1 - step(...stops[j].leave, s)) : 0;
      const push = j ? 0.06 * step(begin, end, s) : 0.24 * step(11.9, 15.5, s) * (1 - step(15.55, 18.7, s));
      room.style.transform =
        'translate3d(' + (1 - f - g) * 10 + '%,' + 3 * lift + '%,0) scale(' + (1.015 + push) + ')';
    }
  }
  function draw(q, t, state = sample) {
    const v = phone,
      shot = chapter(q);
    const { s, i, at, intro, example, storefront } = shot;
    const entered = step(0, 0.145, s);
    // A first swipe can beat the GPU. Blend in at the live scroll
    // position, including when someone stops in the middle of the door.
    if (joining && (s < 0.24 || performance.now() >= joining + 280)) joining = 0;
    if (camera) {
      try {
        if (s > 0 || globalThis.__MC_VERIFY__) camera.draw(shot, t, state);
        if (!joining && !el.classList.contains('rendered')) {
          product.removeAttribute('style');
          el.classList.add('rendered');
        }
      } catch (err) {
        console.error(err);
        loseCamera();
      }
    }
    const blend = !camera ? 0 : joining ? step(0, 280, performance.now() - joining) : 1;
    if (blend < 1) posters(s);
    // Keep the native film below the canvas until the matching first
    // frame is opaque. At rest the browser alone presents the film.
    canvas.style.opacity = entered * blend;
    const gate = step(1.54, 5.62, s);
    still.style.opacity = mix(1 - gate, 1 - step(0.145, 0.24, s), blend);
    still.style.transform = gate && blend < 1 ? 'scale(' + (1 + gate * 0.56) + ')' : 'none';
    const a = storefront,
      b = intro,
      c = i ? 0 : example;
    const delta = v ? 0 : -50;
    const reveal = (node, alpha, transform, enabled = alpha >= 0.43) => {
      const wasVisible = node.style.opacity !== '0';
      if (!alpha && !wasVisible && node.inert) return;
      if (!enabled && node.contains(document.activeElement)) el.focus({ preventScroll: true });
      node.style.opacity = alpha;
      node.style.transform = transform;
      if (node.inert === enabled) node.inert = !enabled;
    };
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
    if (blend === 1) {
      reveal(demo, c, 'none', c >= 0.55);
    } else {
      // Keep the actual variant selector (and its accessible name) in one place.
      // Without a GPU the HTML product follows the camera over an empty counter.
      const garment = step(3.42, 6.67, s) * (1 - step(25, 27.2, s));
      reveal(demo, Math.max(c, garment), 'none', c >= 0.55);
      product.style.opacity = 1 - blend;
      demo.style.setProperty('--details', c);
      if (garment) {
        const view = path(s);
        const dx = (view.u - landing.x) * W + ((knitX - view.ax) / view.field) * H;
        const dy = (view.v - landing.y) * H;
        const scale = Math.min(3.2, (sweaterWidth * H) / view.field / landing.w);
        product.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale + ')';
      }
    }
    studio.style.opacity = (1 - blend) * shot.studio;
    const macro = step(12.3, 15.5, s) * (1 - step(24.1, 27.04, s));
    const shadeLevel = step(3.72, 7.25, s) * (1 - mix(0.74, 0.91, blend) * macro);
    shade.style.opacity = shadeLevel;
    if (v)
      shade.style.setProperty(
        '--example',
        i
          ? step(at.explain[0] - 0.33, at.explain[1] + 0.4, s) *
              (1 - step(at.leave[0], at.leave[1] + 0.15, s))
          : 0,
      );
    header(Math.max(a, step(4.76, 7.12, s)) * (1 - step(12.25, 14.91, s) * (1 - step(16.44, 18.65, s))));
    vignette.style.opacity = step(1.6, 5.03, s);
    current = q;
  }
  function loseCamera() {
    camera = null;
    joining = 0;
    unavailable = true;
    el.classList.remove('rendered');
    if (active) request();
  }
  // If a visitor rests just inside the entrance, present decoded film
  // frames at the film's own cadence rather than redrawing an idle scene.
  let playbackFrame = 0;
  function onFilmFrame() {
    playbackFrame = 0;
    if (current > 0 && current < atSecond(5.45) && camera && !paused && !video.paused && !offscreen)
      request();
  }
  function request() {
    if (!frame && !document.hidden && active) {
      if (!last || performance.now() - last > 130) last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  const assetURL = (path) => '/assets/district/' + path;
  const stopVideo = () => {
    if (playbackFrame) video.cancelVideoFrameCallback(playbackFrame);
    playbackFrame = 0;
    if (!video.paused) video.pause();
  };
  let attempted = false;
  function startVideo() {
    if (
      paused ||
      !motionAllowed() ||
      document.hidden ||
      (active && (offscreen || current >= atSecond(5.45))) ||
      attempted ||
      !video.paused
    )
      return;
    video.muted = true;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    attempted = true;
    video.play().catch(() => {
      // An autoplay policy can withhold video. Keep the poster and retry
      // after fresh input instead of scheduling a new promise every frame.
      if (video.paused) el.classList.remove('has-frame');
    });
  }
  function staticVideo() {
    if (!motionAllowed()) return stopVideo();
    const bounds = still.getBoundingClientRect();
    if (bounds.top < innerHeight && bounds.bottom > 0) startVideo();
    else stopVideo();
  }
  function warm() {
    if (!active || document.hidden || offscreen || scrollY > distance) return;
    // Give the foil highlights and the paper a short settling time.
    if (!paused) ambientUntil = performance.now() + 4800;
    request();
    prepare();
    startVideo();
  }
  function prepare() {
    if (!active || document.hidden || offscreen || scrollY > distance) return;
    if (!camera && !loading && !unavailable) {
      loading = true;
      import('./camera.js?v=4c2504113cec')
        .then((mod) => (active ? mod.makeCamera({ canvas, video, el, streetImage, path, sample }) : null))
        .then((api) => {
          if (!api && active) loseCamera();
          if (api && !unavailable) {
            camera = api;
            if (active) {
              if (current > atSecond(0.24) && !offscreen) joining = performance.now();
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
  }
  video.addEventListener('playing', () => {
    el.classList.add('has-frame');
    if (active && current > 0 && current < atSecond(5.45)) request();
  });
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
    const live = !paused && (!!demoMove || now < ambientUntil);
    let destination = null;
    if (live) motion += dt * (demoMove ? 1 : step(0, 1000, ambientUntil - now));
    if (demoMove) {
      const { start, from, to, len, focus } = demoMove;
      const t = clamp((now - start) / (len * 1000));
      setP(mix(from, to, ease(t)));
      if (t === 1) {
        destination = focus;
        demoMove = null;
      }
    }
    // Smooth both ends of a wheel notch without overriding native scrolling.
    // Two stable poles, evaluated analytically for arbitrary refresh rates.
    let next = target;
    if (!demoMove && scrollY <= distance + 2 && Math.abs(current - target) > 0.00006) {
      if (damping == null || (damping - current) * (target - current) < 0) damping = current;
      const w = Math.min(0.65, dt * 18.75),
        decay = Math.exp(-w);
      next = target + (current - target + w * (damping - target)) * decay;
      damping = target + (damping - target) * decay;
      next = Math.max(Math.min(current, target), Math.min(Math.max(current, target), next));
    } else damping = target;
    draw(next, motion);
    if (destination && !destination.closest('[inert]')) {
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    if (paused || next >= atSecond(5.45)) stopVideo();
    else startVideo();
    if (joining || demoMove || next !== target || (live && next > 0 && camera)) request();
    else if (next > 0 && next < atSecond(5.45) && camera && !paused && !video.paused && !playbackFrame) {
      if (video.requestVideoFrameCallback) playbackFrame = video.requestVideoFrameCallback(onFilmFrame);
      else request();
    }
  }
  function cancel() {
    if (!demoMove) return;
    demoMove = null;
    target = current;
    ambientUntil = 0;
    stopVideo();
  }
  // Only an explicit “Try it” request advances to an example.
  for (const button of all('[data-demo-index]')) {
    const i = Number(button.dataset.demoIndex);
    button.addEventListener('click', (event) => {
      if (!active) return;
      cancel();
      paused = false;
      const to = atSecond(stops[i].example);
      const section = i ? examples[i - 1] : demo;
      demoMove = {
        focus: event.detail === 0 && section.querySelector('h2'),
        start: performance.now(),
        from: current,
        to,
        len: Math.min(2.4, Math.max(1.06, Math.abs(current - to) * 11.4)),
      };
      warm();
    });
  }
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
      sample[{ tea: 'tea', margin: 'charge', history: 'price' }[key]] = Number(v);
      if (active) warm();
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
    sample.size = selection = size;
    if (active) warm();
    examples.forEach(exampleLink);
    $('[data-variety]').textContent = varieties[size];
    all('[data-variant]').forEach((node) => (node.textContent = selection));
    for (const option of choices) {
      const selected = option.dataset.size === selection;
      option.setAttribute('aria-pressed', String(selected));
      option.querySelector('span').textContent = selected ? '$36' : '$48';
    }
    $('#saving').textContent = '25% off size ' + selection;
    $('[data-continue]').href = '/apps/stockclearance/?size=' + selection + '#walkthrough';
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
  for (const name of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    addEventListener(
      name,
      (e) => {
        if (
          name === 'keydown' &&
          !['Tab', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', ' '].includes(e.key)
        )
          return;
        cancel();
        if (e.key === 'Escape') {
          paused = true;
          ambientUntil = 0;
          stopVideo();
          return;
        }
        // Resume on fresh input, never on a pending scroll event after Escape.
        paused = false;
        attempted = false;
        if (!active) staticVideo();
        else if (!e.target?.closest?.('a,.al-header')) warm();
      },
      { passive: true },
    );
  }
  function scroll() {
    if (!active) {
      header();
      staticVideo();
      return;
    }
    // Ignore only the native scroll event caused by our own last scrollTo.
    if (scrollOwned !== null && Math.abs(scrollY - scrollOwned) < 1.1) {
      scrollOwned = null;
      return;
    }
    scrollOwned = null;
    if (demoMove) cancel();
    target = clamp(scrollY / distance);
    offscreen = scrollY > distance + H + 8;
    if (scrollY > distance + 6) header();
    if (offscreen) {
      stopVideo();
      if (current !== 1) draw(1, motion);
      return;
    }
    if (target > 0 && scrollY <= distance) warm();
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
    } else {
      scroll();
      prime();
    }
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
    if (!active) {
      stopVideo();
      ambientUntil = 0;
      for (const node of [
        hero,
        demo,
        ...titles,
        ...examples,
        product,
        still,
        studio,
        shade,
        canvas,
        vignette,
        ...rooms,
      ])
        node.removeAttribute('style');
      for (const room of rooms) delete room.dataset.scene;
      el.classList.remove('has-frame', 'rendered');
      top.inert = hero.inert = demo.inert = false;
      for (const n of [...titles, ...examples]) n.inert = false;

      restore();
      header();
      attempted = false;
      staticVideo();
      return;
    }
    sizes();
    restore();
    current = target = clamp(scrollY / distance);
    offscreen = scrollY > distance + H;
    draw(target, motion);
    if (was) request();
    if (current > 0 && !offscreen) warm();
    else prime();
  }
  let width = innerWidth,
    height = innerHeight;
  addEventListener('resize', () => {
    // Collapsing mobile chrome changes the visual viewport during normal scrolling.
    if (
      innerWidth === width &&
      active === allow() &&
      (innerHeight === height || (active && phone && el.clientHeight === H))
    )
      return;
    width = innerWidth;
    height = innerHeight;
    configure();
  });
  document.fonts?.ready?.then(() => {
    if (active) {
      sizes();
      request();
    }
  });
  reduced.addEventListener('change', configure);
  connection?.addEventListener?.('change', () => {
    if (active !== allow() || !active) configure();
  });
  // Give the video the first network slot. Prepare the camera behind the
  // live storefront so the first scroll never has to wait for a click.
  function prime() {
    if (!active || document.hidden || offscreen) return;
    startVideo();
    if ('requestIdleCallback' in window) requestIdleCallback(prepare, { timeout: 1100 });
    else requestAnimationFrame(prepare);
  }
  addEventListener('pageshow', () => {
    scroll();
    prime();
  });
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
      draw(p, t, state) {
        cancelAnimationFrame(frame);
        frame = 0;
        demoMove = null;
        target = p;
        motion = t;
        ambientUntil = 0;
        stopVideo();
        draw(p, t, state);
        return window.__mcPose;
      },
    };
  }
})();
