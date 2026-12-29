// Native links and in-flow content are the default. Enhance only the affordances present.
(() => {
  const header = document.querySelector('.al-header');
  const toggle = header?.querySelector('[data-menu-toggle]');
  const buttons = [...document.querySelectorAll('.al-disclosure')];
  function expanded(button, open) {
    button.setAttribute('aria-expanded', String(open));
    if (button === toggle) button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    else
      button.setAttribute(
        'aria-label',
        (open ? 'Hide ' : 'Show ') + button.parentElement.firstElementChild.textContent + ' links',
      );
  }
  function closeAll() {
    if (!toggle) return;
    expanded(toggle, false);
    buttons.forEach((b) => expanded(b, false));
  }
  if (toggle) {
    const phone = matchMedia('(max-width: 960px)');
    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    const open = (b) => b.getAttribute('aria-expanded') === 'true';
    toggle.hidden = false;
    toggle.addEventListener('click', () => expanded(toggle, !open(toggle)));
    phone.addEventListener('change', closeAll);
    const show = (b) => buttons.forEach((item) => expanded(item, b === item));
    for (const b of buttons) {
      b.hidden = false;
      const item = b.parentElement;
      let closing, opening;
      function clear() {
        clearTimeout(closing);
        clearTimeout(opening);
      }
      b.addEventListener('click', () => {
        clear();
        show(open(b) ? null : b);
      });
      item.addEventListener('pointerenter', (e) => {
        clear();
        if (phone.matches || !hover.matches || e.pointerType !== 'mouse') return;
        if (header.contains(document.activeElement) && document.activeElement.closest('[id$="-links"]'))
          return;
        opening = setTimeout(() => show(b), 130);
      });
      item.addEventListener('pointerleave', () => {
        clear();
        closing = setTimeout(() => {
          if (!item.contains(document.activeElement)) expanded(b, false);
        }, 180);
      });
      item.addEventListener('focusout', (e) => {
        if (!item.contains(e.relatedTarget)) expanded(b, false);
      });
      item.addEventListener('keydown', (e) => {
        if (!phone.matches && e.key === 'ArrowDown' && e.target.closest('[id$="-links"]') === null) {
          e.preventDefault();
          clear();
          show(b);
          b.nextElementSibling.querySelector('a')?.focus();
        }
      });
    }
    header.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const active = [toggle, ...buttons].find(open);
      if (active) {
        closeAll();
        active.focus();
      }
    });
    header.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeAll();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!header.contains(e.target)) closeAll();
    });
    document.addEventListener('focusin', (e) => {
      if (!header.contains(e.target)) closeAll();
    });
    window.addEventListener('pageshow', closeAll);
  }

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let arrival;
  const animations = new Set();
  function play(element, frames, duration) {
    const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.18,.78,.2,1)' });
    animations.add(animation);
    const done = () => animations.delete(animation);
    animation.finished.then(done, done);
    return animation;
  }
  reduce.addEventListener('change', () => {
    if (!reduce.matches) return;
    for (const a of animations) a.cancel();
    arrival?.skipTransition();
  });
  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const appear = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          appear.unobserve(e.target);
          if (reduce.matches || e.boundingClientRect.top < innerHeight * 0.4) continue;
          play(
            e.target,
            [
              { transform: 'translateY(15px)', opacity: 0.7 },
              { transform: 'translateY(0)', opacity: 1 },
            ],
            540,
          );
        }
      },
      { threshold: 0.06 },
    );
    document
      .querySelectorAll(
        '[data-reveal],.product-page .section-head:not(.scene-intro),.sc .split,.services-page .section-head',
      )
      .forEach((el) => appear.observe(el));
  }

  // CSS marks each spotlight. Measure only the active control, once per frame.
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let candidate, spot, pointer, pending;
  function unlight() {
    if (pending) cancelAnimationFrame(pending);
    pending = pointer = candidate = null;
    if (!spot) return;
    spot.style.removeProperty('--light-x');
    spot.style.removeProperty('--light-y');
    spot = null;
  }
  function light() {
    pending = null;
    const rect = spot.getBoundingClientRect();
    spot.style.setProperty('--light-x', Math.round(pointer.clientX - rect.left) + 'px');
    spot.style.setProperty('--light-y', Math.round(pointer.clientY - rect.top) + 'px');
  }
  function locate(event) {
    if (event.pointerType !== 'mouse') return;
    const target = event.target.closest?.('a,button');
    if (target !== candidate) {
      unlight();
      candidate = target;
      if (target && getComputedStyle(target).getPropertyValue('--spotlight')) spot = target;
    }
    if (!spot || spot.matches(':disabled,[aria-disabled=true]')) return;
    pointer = event;
    if (!pending) pending = requestAnimationFrame(light);
  }
  function pointerFeedback() {
    unlight();
    document.removeEventListener('pointermove', locate);
    if (fine.matches && !reduce.matches) document.addEventListener('pointermove', locate, { passive: true });
  }
  fine.addEventListener('change', pointerFeedback);
  reduce.addEventListener('change', pointerFeedback);
  document.addEventListener('pointerout', (event) => {
    if (candidate && !(event.relatedTarget instanceof Node && candidate.contains(event.relatedTarget)))
      unlight();
  });
  addEventListener('pagehide', unlight);
  pointerFeedback();

  // Native activation controls clicks, form actions, focus and keyboard repeat.
  // A short release is also visible on touchscreens and keyboard activation.
  const presses = new WeakMap();
  document.addEventListener('click', (event) => {
    if (reduce.matches || event.button || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
      return;
    // Smooth only a deliberate jump within this document. A new page or
    // a restored history entry should already be at its destination on paint.
    const link = event.target.closest?.('a[href*="#"]:not(.skip-link,[download],[target])');
    if (link?.hash && !event.defaultPrevented && link.href.split('#')[0] === location.href.split('#')[0]) {
      root.dataset.fragment = '';
      requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.fragment));
    }
    const control = event.target.closest?.('button,summary');
    if (!control?.animate || control.matches(':disabled,[aria-disabled=true]') || !control.isConnected)
      return;
    presses.get(control)?.cancel();
    const a = play(control, [{ scale: control.matches('summary') ? '0.993' : '0.973' }, { scale: '1' }], 210);
    presses.set(control, a);
  });

  // The destination knows whether this was a new document or a traversal.
  // Never hold navigation open or intercept links, even in an older browser.
  const direction = () => {
    const entry = window.navigation?.activation;
    return entry?.navigationType === 'traverse' && entry.entry?.index < entry.from?.index
      ? 'back'
      : 'forward';
  };
  function clearArrival() {
    arrival = null;
    delete root.dataset.arrival;
  }
  function enter(transition, restored) {
    if (reduce.matches) return;
    const way = direction();
    if (transition) {
      arrival = transition;
      root.dataset.arrival = way;
      const end = () => {
        if (arrival === transition) clearArrival();
      };
      transition.finished.then(end, end);
      return;
    }
    const navigation = performance.getEntriesByType('navigation')[0];
    if (!restored && (navigation?.type === 'reload' || !document.referrer.startsWith(location.origin + '/')))
      return;
    const main = document.querySelector('main');
    if (!main?.animate) return;
    play(
      main,
      [
        { translate: way === 'back' ? '0 -10px' : '0 10px', opacity: 0.83 },
        { translate: '0 0', opacity: 1 },
      ],
      265,
    );
  }
  if ('onpagereveal' in window)
    addEventListener('pagereveal', (e) =>
      enter(e.viewTransition, window.navigation?.activation?.navigationType === 'traverse'),
    );
  else addEventListener('pageshow', (e) => enter(null, e.persisted));
  addEventListener('pagehide', () => {
    clearArrival();
    delete root.dataset.fragment;
  });

  // An interrupted navigation can skip the browser animation before its first frame.
  for (const name of ['pageswap', 'pagereveal']) {
    addEventListener(name, (event) => {
      event.viewTransition?.ready.catch((error) => {
        if (!['AbortError', 'InvalidStateError', 'TimeoutError'].includes(error.name)) console.warn(error);
      });
    });
  }
  // Capture only the on-screen app someone chose. A normal link still works when
  // transitions are disabled, and a cached page can be revisited in either direction.
  if (document.body.matches('[data-view="apps"],[data-view="home"],[data-view="product"]')) {
    const owned = new Map();
    function track(transition, element, name) {
      if (!element || !element.getClientRects().length || element.closest('[inert]')) return;
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight || rect.left >= innerWidth || rect.right <= 0) return;
      owned.set(element, transition);
      element.style.viewTransitionName = name;
      const clear = () => {
        if (owned.get(element) !== transition) return;
        element.style.viewTransitionName = '';
        owned.delete(element);
      };
      transition.finished.then(clear, clear);
    }
    function share(transition, other) {
      if (!transition || reduce.matches || !other) return;
      const remote = new URL(other, location.href);
      if (remote.origin !== location.origin) return;
      const product = document.body.dataset.view === 'product';
      const app = product ? location : remote;
      const directory = product ? remote : location;
      if (!['/', '/apps/'].includes(directory.pathname)) return;
      if (
        app.pathname === '/apps/stockclearance/' &&
        directory.pathname === '/' &&
        app.hash === '#walkthrough'
      ) {
        track(transition, document.querySelector(product ? '.sample-knit' : '#demo .picture'), 'knit');
        return;
      }
      const match = app.pathname.match(/^\/apps\/([a-z0-9-]+)\/$/);
      if (!match || app.hash) return;
      const tile = product
        ? document.querySelector('.product-brand')
        : document.querySelector('[data-app="' + match[1] + '"] :is(.app-ident,.app-title)');
      if (!tile) return;
      track(transition, tile.querySelector('img'), 'product-icon');
      track(transition, tile.querySelector(product ? 'span' : 'h3'), 'product-name');
    }
    addEventListener('pageswap', (e) => share(e.viewTransition, e.activation?.entry?.url));
    addEventListener('pagereveal', (e) => share(e.viewTransition, window.navigation?.activation?.from?.url));
  }
  // Only the image for the guide being opened or returned to shares a transition.
  if (document.body.matches('[data-view="journal"],[data-view="article"]')) {
    let shared;
    const setPhoto = (transition, other, leaving) => {
      if (!transition || !other || reduce.matches) return;
      const otherPath = new URL(other, location.href).pathname;
      const local = document.querySelector('.guide-photo');
      // Guide to guide navigation uses the selected related tile in the outgoing page.
      let image;
      if (otherPath === '/blog/') image = local;
      else if (/^\/blog\/[^/]+\/$/.test(otherPath)) {
        if (local && !leaving) image = local;
        else
          image = [...document.querySelectorAll('.journal-pick,.guide-tile:not([hidden])')]
            .filter((a) => a.pathname === otherPath)
            .map((a) => a.querySelector('.tile-photo'))
            .find(
              (el) =>
                el?.getClientRects().length &&
                el.getBoundingClientRect().bottom > 0 &&
                el.getBoundingClientRect().top < innerHeight,
            );
      }
      if (!image || !image.getClientRects().length) return;
      const bounds = image.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > innerHeight) return;
      if (shared) shared.style.viewTransitionName = '';
      shared = image;
      image.style.viewTransitionName = 'guide-photo';
      const release = () => {
        if (shared === image) {
          image.style.viewTransitionName = '';
          shared = null;
        }
      };
      transition.finished.then(release, release);
    };
    addEventListener('pageswap', (e) => setPhoto(e.viewTransition, e.activation?.entry?.url, true));
    addEventListener('pagereveal', (e) =>
      setPhoto(e.viewTransition, window.navigation?.activation?.from?.url, false),
    );
    addEventListener('pageshow', (e) => {
      if (e.persisted && shared) {
        shared.style.viewTransitionName = '';
        shared = null;
      }
    });
  }
  // A browser-managed transition stays interruptible and preserves normal back navigation.
  const article = document.querySelector('[data-view="article"] article');
  if (article) {
    const menu = article.querySelector('.guide-outline');
    const desktop = matchMedia('(min-width:841px)');
    if (menu) {
      const toggle = () => {
        menu.open = desktop.matches;
      };
      toggle();
      desktop.addEventListener('change', toggle);
      menu.addEventListener('click', (e) => {
        if (e.target.closest('a') && !desktop.matches) menu.open = false;
      });
    }
    const sections = [...article.querySelectorAll('.guide-outline a')]
      .map((link) => [link, document.getElementById(link.hash.slice(1))])
      .filter((pair) => pair[1]);
    let active = null;
    const tables = [...article.querySelectorAll('.table-scroll')];
    for (const box of tables)
      box.addEventListener('keydown', (e) => {
        if (
          e.target !== box ||
          e.metaKey ||
          e.altKey ||
          e.ctrlKey ||
          e.shiftKey ||
          !['ArrowLeft', 'ArrowRight'].includes(e.key)
        )
          return;
        if (box.scrollWidth <= box.clientWidth + 2) return;
        e.preventDefault();
        box.scrollBy({
          left: (e.key === 'ArrowLeft' ? -1 : 1) * Math.round(box.clientWidth * 0.6),
          behavior: 'instant',
        });
      });
    const sizeTables = () =>
      tables.forEach((box) => {
        const wide = box.scrollWidth - box.clientWidth > 2;
        let hint = box.previousElementSibling;
        if (!hint?.classList.contains('table-hint')) {
          hint = document.createElement('span');
          hint.className = 'table-hint';
          hint.textContent = 'Scroll sideways to see the full table →';
          box.before(hint);
        }
        hint.classList.toggle('is-wide', wide);
        if (wide) box.tabIndex = 0;
        else box.removeAttribute('tabindex');
      });
    sizeTables();
    document.fonts?.ready.then(sizeTables);
    addEventListener('resize', sizeTables);
    const progress = document.createElement('div');
    progress.className = 'reading-progress';
    progress.ariaHidden = 'true';
    document.body.append(progress);
    let id = 0;
    const update = () => {
      id = 0;
      const rect = article.getBoundingClientRect();
      const headerHeight = header?.offsetHeight || 0;
      const fraction = Math.min(
        1,
        Math.max(0, (headerHeight - rect.top) / Math.max(1, rect.height - innerHeight + headerHeight)),
      );
      progress.style.transform = 'scaleX(' + fraction + ')';
      const current = sections.findLast?.(
        ([, target]) => target.getBoundingClientRect().top < innerHeight * 0.34,
      )?.[0];
      if (current !== active) {
        active?.removeAttribute('aria-current');
        current?.setAttribute('aria-current', 'location');
        active = current;
      }
    };
    const schedule = () => {
      if (!id) id = requestAnimationFrame(update);
    };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    update();
  }
})();
