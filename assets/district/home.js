// Scroll sets the camera position. The actor clock advances independently.
// A real HTML storefront and working price selector are present without WebGL.
(() => {
  const $ = (sel) => document.querySelector(sel),
    all = (sel) => [...document.querySelectorAll(sel)];
  const duration = 16;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
  function progressAt(t) {
    if (t < 7.45) return 0.53 * ease((t - 1.25) / 6.2);
    if (t < 9) return 0.53;
    return 0.53 + 0.47 * ease((t - 9) / 5.45);
  }

  const el = $('#stage'),
    route = $('#route'),
    canvas = $('#film'),
    stock = $('#stock'),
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
    aspect,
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
    ambientUntil = 0;
  let running = null,
    drag = false,
    offscreen = false;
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
  function sizes() {
    W = el.clientWidth;
    H = el.clientHeight;
    phone = W <= H;
    aspect = W / H;
    distance = Math.max(1, route.offsetHeight - H);
    camera?.resize();
  }
  const controls = $('#rail');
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
  function landing(p, v) {
    // The registration point in the studio shot is the centre of the paper tag.
    const active = p >= 0.851 && p < 0.982,
      blend = step(0.89, 0.974, p);
    if (!active) {
      if (letter.style.opacity !== '0' || (camera && product.style.transform !== 'none')) {
        letter.style.opacity = 0;
        product.style.transform = 'none';
        sizeTag.style.opacity = 1;
      }
      return;
    }
    sizeTag.style.opacity = 0;
    const targetSize = parseFloat(getComputedStyle(sizeTag).fontSize);
    const small = v ? Math.max(18, 13.6 / aspect) : 17.9,
      tight = Math.max(7.9, 5.18 / aspect);
    const field = Math.exp(mix(Math.log(small), Math.log(tight), step(0.83, 0.9, p)));
    const original = (H * 5.085) / field;
    const scale = Math.exp(mix(Math.log(original), Math.log(targetSize), blend));
    const box = product.parentElement.getBoundingClientRect();
    const k = Math.pow(scale / targetSize, 0.91);
    const endX = box.left + box.width * 0.489,
      endY = box.top + ((box.width * 2) / 3) * 0.555;
    const x = mix(W * 0.5, endX, blend),
      y = mix(H * 0.5 - (0.208 * H) / field, endY, blend);
    const angle = mix(0.108 - 0.08 * step(0.73, 0.9, p), 0.0873, blend);
    product.style.transform =
      'translate3d(' +
      (x - endX) +
      'px,' +
      (y - endY) +
      'px,0) scale(' +
      Math.min(6, k) +
      ') rotate(' +
      (angle - 0.0873) +
      'rad)';
    letter.textContent = blend > 0.985 ? selection : 'M';
    letter.style.opacity = 1;
    letter.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,0) translate(-50%,-50%) rotate(' +
      angle +
      'rad) scale(' +
      scale / 100 +
      ',' +
      (scale / 100) * mix(0.903, 1, blend) +
      ')';
  }

  function draw(p, t) {
    const v = phone;
    if (camera) {
      try {
        camera.draw(p, t);
        el.classList.add('rendered');
      } catch {
        loseCamera();
      }
    }
    if (!camera) {
      // The poster pair remains readable while the 3D bundle is in flight.
      if (p > 0 && p < 0.95 && !room.style.backgroundImage)
        room.style.backgroundImage = 'url("/assets/district/warehouse.webp")';
      room.style.opacity = step(0.18, 0.36, p);
      still.style.transform = 'scale(' + (1 + step(0, 0.32, p) * 1.4) + ')';
      room.style.transform = 'scale(' + (1 + step(0.08, 0.36, p) * 0.07 + step(0.55, 0.91, p) * 0.62) + ')';
    }
    const dayAlpha = camera ? step(0.864, 0.909, p) : step(0.772, 0.926, p),
      a = 1 - step(0.01, 0.14, p),
      b = step(0.379, 0.49, p) * (1 - step(0.578, 0.68, p)),
      c = step(0.955, 0.991, p);
    el.classList.toggle('light', dayAlpha > 0.51);
    const delta = v ? 0 : -50;
    const reveal = (n, o, trans) => {
      n.style.opacity = o;
      n.style.transform = trans;
      if (n.inert !== o < 0.34) n.inert = o < 0.34;
    };
    reveal(
      hero,
      a,
      'translate3d(' + (a - 1) * (v ? 0 : 7) + 'vw,' + (delta + (a - 1) * (v ? 25 : 5)) + '%,0)',
    );
    reveal(stock, b, 'translate3d(0,' + (delta + (1 - b) * (p < 0.53 ? 11 : -13)) + '%,0)');
    const arrival = camera ? step(0.907, 0.95, p) : step(0.827, 0.938, p);
    reveal(demo, arrival, 'none');
    demo.inert = c < 0.55;
    for (const node of details) {
      node.style.opacity = c;
      node.style.transform = 'translate3d(0,' + (1 - c) * 2 + 'svh,0)';
    }
    // The poster fallback has no 3D tag. Dissolve onto the actual example
    // without the tag overlay.
    if (camera) landing(p, v);
    else {
      landing(0, v);
      product.style.transform = 'scale(' + (1 + 0.18 * (1 - step(0.83, 0.985, p))) + ')';
    }
    day.style.opacity = dayAlpha;
    shade.style.opacity = b;
    const navOpacity = Math.max(a, b, c);
    header(navOpacity, dayAlpha);
    meter.style.transform = 'scaleX(' + p + ')';
    slider.value = Math.round(p * 1000);
    let name = p < 0.39 ? 'StockClearance' : p < 0.9 ? 'Markdown demo' : 'All apps';
    controls.style.opacity = 1;
    $('#vignette').style.opacity = step(0.015, 0.16, p);
    if (sceneName !== name) {
      sceneName = name;
      jump.querySelector('span').textContent = name;
      jump.dataset.to = p < 0.39 ? '.54' : p < 0.9 ? '1' : 'apps';
      jump.querySelector('b').textContent = '↓';
      slider.setAttribute(
        'aria-valuetext',
        p < 0.39 ? 'The district' : p < 0.9 ? 'StockClearance' : 'Size selector',
      );
    }

    current = p;
  }
  function loseCamera() {
    camera = null;
    unavailable = true;
    el.classList.remove('rendered');
    if (active) request();
  }
  function request() {
    if (!frame && !document.hidden && active) frame = requestAnimationFrame(tick);
  }
  const assetURL = (path) => '/assets/district/' + path;
  const stopVideo = () => {
    if (!video.paused) video.pause();
  };
  let attempted = false;
  function startVideo() {
    if (!active || document.hidden || offscreen || current >= 0.415 || attempted || !video.paused) return;
    if (!video.getAttribute('src')) video.src = assetURL('street.mp4');
    attempted = true;
    video.play().catch(() => {});
  }
  function warm() {
    if (!active || document.hidden || offscreen || scrollY > distance || (target >= 0.996 && !running))
      return;
    ambientUntil = performance.now() + 4400;
    request();
    if (!camera && !loading && !unavailable) {
      loading = true;
      import('./camera.js?v=20261226')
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
        .catch(loseCamera)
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
    window.scrollTo({ top: target * distance, behavior: 'instant' });
  }
  function tick(now) {
    frame = 0;
    if (!active || document.hidden || offscreen) return;
    const dt = last === 0 ? 1 / 60 : Math.min(0.08, (now - last) / 1000);
    last = now;
    const live = !!running || now < ambientUntil;
    if (live) motion += dt;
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
        draw(target, motion);
        request();
        return;
      }
      if (running.heldAt) {
        running.start += now - running.heldAt;
        running.heldAt = 0;
      }
      const t = clamp((now - running.start) / (len * 1000));
      setP(full ? progressAt(t * len + from) : mix(from, to, ease(t)));
      if (t === 1) {
        running = null;
        label();
      }
    }
    let next = running || drag ? target : mix(current, target, 1 - Math.exp(-dt * 16));
    if (Math.abs(next - target) < 0.0002 || scrollY > distance + 2) next = target;
    draw(next, motion);
    if (!live || next >= 0.415) stopVideo();
    else if (next < 0.415) startVideo();
    if (running || next !== target || (live && next < 0.915 && (camera || !video.paused))) request();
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
    target = clamp(scrollY / distance);
    ambientUntil = 0;
    stopVideo();
    label();
  }
  function go(to) {
    cancel();
    if (to === 'apps') {
      $('#apps').scrollIntoView({ behavior: 'instant' });
      return;
    }
    running = {
      start: performance.now(),
      from: current,
      to: +to,
      len: Math.max(0.85, Math.abs(current - to) * 4.3),
    };
    label();
    warm();
    request();
  }
  play.addEventListener('click', () => {
    if (running) {
      cancel();
      return;
    }
    let from = 0;
    if (current > 0.004 && current < 0.995) {
      let l = 0,
        r = duration;
      for (let i = 0; i < 18; i++) {
        const m = (l + r) / 2;
        if (progressAt(m) < current) l = m;
        else r = m;
      }
      from = Math.abs(current - 0.53) < 0.001 ? 9 : l;
    }
    running = { start: performance.now(), from, len: duration - from, full: true };
    attempted = false;
    label();
    warm();
    request();
  });
  all('[data-to]').forEach((b) => b.addEventListener('click', () => go(b.dataset.to)));
  const choices = all('[data-size]');
  for (const b of choices) {
    b.disabled = false;
    b.addEventListener('click', () => {
      cancel();
      selection = b.dataset.size;
      all('[data-variant]').forEach((node) => (node.textContent = selection));
      for (const option of choices) {
        option.setAttribute('aria-pressed', String(option === b));
        option.querySelector('span').textContent = option === b ? '$36' : '$48';
      }
      $('#saving').textContent = '25% off size ' + selection;
      $('[data-continue]').href = '/apps/stockclearance/?size=' + selection + '#walkthrough';
    });
  }
  slider.addEventListener('input', () => {
    cancel();
    setP(Number(slider.value) / 1000);
    label();
    warm();
    request();
  });
  slider.addEventListener('pointerdown', () => {
    drag = true;
    cancel();
  });
  for (const name of ['pointerup', 'pointercancel', 'change'])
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
    if (running) {
      // A scrollbar drag, anchor jump or browser history traversal can also interrupt playback.
      if (Math.abs(scrollY - target * distance) < 4) return;
      cancel();
    }
    target = clamp(scrollY / distance);
    offscreen = scrollY > distance + H + 8;
    if (scrollY > distance + 6) header();
    if (offscreen) {
      stopVideo();
      if (current !== 1) draw(1, motion);
      return;
    }
    if (target > 0 && target < 1) warm();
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
    const was = active;
    // Don't change the reader's position in the lower page when a preference changes.
    const catalogue = $('#apps');
    const anchor = catalogue.getBoundingClientRect().top;
    const restore = () => {
      if (anchor < 0 && was !== active) window.scrollBy(0, catalogue.getBoundingClientRect().top - anchor);
    };
    active = allow();
    cancel();
    route.classList.toggle('is-tour', active);
    controls.hidden = !active;
    if (!active) {
      stopVideo();
      for (const node of [hero, demo, product, letter, stock, still, day, shade, sizeTag, ...details])
        node.removeAttribute('style');
      el.classList.remove('light', 'has-frame', 'rendered');
      top.inert = hero.inert = demo.inert = false;
      stock.inert = true;
      restore();
      header();
      return;
    }
    sizes();
    restore();
    current = target = clamp(scrollY / distance);
    offscreen = scrollY > distance + H;
    draw(target, motion);
    label();
    if (was) request();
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
  reduced.addEventListener('change', configure);
  connection?.addEventListener?.('change', () => {
    if (active !== allow()) configure();
  });
  // Don't fetch film or WebGL while the page is waiting for its first input.
  hero.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !active || scrollY || document.hidden || video.getAttribute('src'))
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
})();
