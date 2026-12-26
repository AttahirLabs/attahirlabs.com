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

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const appear = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          appear.unobserve(e.target);
          if (reduce.matches || e.boundingClientRect.top < innerHeight * 0.4) continue;
          const a = e.target.animate(
            [
              { transform: 'translateY(15px)', opacity: 0.7 },
              { transform: 'translateY(0)', opacity: 1 },
            ],
            { duration: 540, easing: 'cubic-bezier(.18,.78,.2,1)' },
          );
          animations.add(a);
          a.finished.then(
            () => animations.delete(a),
            () => animations.delete(a),
          );
        }
      },
      { threshold: 0.06 },
    );
    document
      .querySelectorAll('[data-reveal],.product-page .section-head,.sc .split,.services-page .section-head')
      .forEach((el) => appear.observe(el));
    reduce.addEventListener('change', () => {
      if (reduce.matches) for (const a of animations) a.cancel();
    });
  }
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
