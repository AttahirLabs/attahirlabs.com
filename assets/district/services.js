(() => {
  const controls = document.querySelector('.showcase [role="group"]');
  if (!controls) return;
  const options = [...controls.querySelectorAll('button')];
  const samples = options.map((button) => document.getElementById(button.getAttribute('aria-controls')));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const videos = document.querySelectorAll('.portfolio-films video');
  videos.forEach((el) =>
    el.addEventListener('play', () => {
      for (const other of videos) if (el !== other) other.pause();
    }),
  );
  controls.hidden = false;
  function choose(index) {
    if (!samples[index].hidden) return;
    samples.forEach((sample, i) => {
      sample.hidden = i !== index;
      options[i].setAttribute('aria-pressed', String(i === index));
    });
    const fresh = samples[index];
    if (reduce.matches || !fresh.animate) return;
    const easing = 'cubic-bezier(.18,.78,.2,1)';
    fresh.animate(
      [
        { opacity: 0.5, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 390, easing },
    );
    fresh
      .querySelector('img')
      .animate([{ transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 600, easing });
  }
  options.forEach((option, i) => {
    option.addEventListener('click', () => choose(i));
    option.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      choose(1 - i);
      options[1 - i].focus();
    });
  });
})();
