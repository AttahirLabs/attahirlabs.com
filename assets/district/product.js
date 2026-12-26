// Each demonstration uses fictional data. No requests, tracking or storage.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function cue(el) {
    if (!motion.matches && el.animate)
      el.animate(
        [
          { opacity: 0.7, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 260, easing: 'ease-out' },
      );
  }
  function roving(buttons, select) {
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', (event) => {
        const n = buttons.length;
        const next = {
          ArrowRight: (i + 1) % n,
          ArrowDown: (i + 1) % n,
          ArrowUp: (i + n - 1) % n,
          ArrowLeft: (i + n - 1) % n,
          Home: 0,
          End: n - 1,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        buttons[next].focus();
      });
    });
  }
  for (const demo of document.querySelectorAll('[data-demo]')) {
    const controls = [...demo.querySelectorAll('[data-step]')];
    const panels = controls.map((b) => document.getElementById(b.getAttribute('aria-controls')));
    function select(index, animate = true) {
      controls.forEach((control, i) => {
        control.setAttribute('aria-pressed', String(index === i));
        panels[i].hidden = index !== i;
      });
      if (animate) cue(panels[index]);
    }
    function deepLink() {
      const index = panels.findIndex((panel) => '#' + panel.id === location.hash);
      if (index < 0) return;
      select(index, false);
      panels[index].scrollIntoView({ block: 'nearest' });
    }
    roving(controls, select);
    select(0, false);
    demo.classList.add('is-enhanced');
    addEventListener('hashchange', deepLink);
    // A second activation of the same hash won't produce hashchange.
    document.querySelectorAll('a[href^="#demo-panel-"]').forEach((a) => {
      a.addEventListener('click', () => {
        const index = panels.findIndex((panel) => '#' + panel.id === a.hash);
        if (index >= 0) select(index, false);
      });
    });
    if (location.hash.startsWith('#demo-panel-')) requestAnimationFrame(deepLink);
  }
  for (const box of document.querySelectorAll('[data-example]')) {
    const $ = (selector) => box.querySelector(selector);
    const controls = $('.sandbox-choice');
    if (!controls) continue;
    const options = [...controls.querySelectorAll('button')];
    const answer = $('.sandbox-answer');
    roving(options, (i) => {
      options.forEach((button, k) => button.setAttribute('aria-pressed', String(k === i)));
      const value = Number(options[i].dataset.option);
      if (box.dataset.example === 'shelflife') {
        const a = Math.min(12, value),
          b = value - a;
        $('[data-pick-a]').textContent = 'Pick ' + a;
        $('[data-pick-b]').textContent = b ? 'Pick ' + b : 'Keep';
        const bars = box.querySelectorAll('.fill i');
        bars[0].style.width = (100 * a) / 12 + '%';
        bars[1].style.width = (100 * b) / 30 + '%';
        answer.textContent = b
          ? `For ${value} units, pick ${a} from TEA-A first, then ${b} from TEA-B.`
          : `Pick all ${a} units from TEA-A. Leave TEA-B for later.`;
      } else if (box.dataset.example === 'tariffshield') {
        const profit = 80 - 40 - value;
        $('[data-profit]').textContent = '$' + profit;
        $('[data-margin]').textContent = (100 * profit) / 80 + '%';
        $('.stack i:nth-child(2)').style.width = (100 * value) / 80 + '%';
        $('.stack i:nth-child(3)').style.width = (100 * profit) / 80 + '%';
        answer.textContent = `With ${value === 8 ? 'an' : 'a'} $${value} quote, you keep $${profit} of the $80 price before other costs.`;
      } else {
        $('[data-now]').textContent = '$' + value;
        answer.dataset.review = String(value !== 36);
        answer.textContent =
          value === 36
            ? 'The current price still matches the record. Preview the earlier $48 price.'
            : 'The price changed again. Stop and check the newer edit before considering a restoration.';
      }
      cue(answer);
    });
    controls.hidden = false;
  }
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const images = [...document.querySelectorAll('main figure a[href^="/assets/apps/"]')];
  if (!images.length || !window.HTMLDialogElement?.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'full-view';
  dialog.setAttribute('aria-label', 'Enlarged app example');
  dialog.innerHTML =
    '<div><button type="button" data-zoom aria-pressed="false">Zoom in</button><a target="_blank" rel="noopener">Original image ↗</a><button type="button" data-close autofocus>Close ×</button></div><div class="pan" tabindex="0" role="region" aria-label="App image"></div><p></p>';
  const expanded = new Image(),
    scale = dialog.querySelector('[data-zoom]'),
    pan = dialog.querySelector('.pan');
  function zoom(on) {
    scale.setAttribute('aria-pressed', String(on));
    scale.textContent = on ? 'Fit image' : 'Zoom in';
    pan.classList.toggle('zoomed', on);
    pan.scrollTo(0, 0);
  }
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  function toggle() {
    zoom(!pan.classList.contains('zoomed'));
  }
  scale.onclick = toggle;
  expanded.onclick = toggle;
  images.forEach((link) => {
    const img = link.querySelector('img');
    if (!img) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      expanded.src = link.href;
      pan.append(expanded);
      expanded.alt = img.alt;
      dialog.querySelector('a').href = link.href;
      dialog.querySelector('p').textContent =
        link.closest('figure').querySelector('figcaption')?.textContent || img.alt;
      zoom(false);
      if (!dialog.isConnected) document.body.append(dialog);
      dialog.showModal();
    });
  });
})();
