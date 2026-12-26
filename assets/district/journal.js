(() => {
  const list = document.getElementById('guide-list');
  if (!list) return;
  const controls = document.querySelector('.journal-controls');
  const buttons = [...controls.querySelectorAll('[data-filter]')];
  const search = document.getElementById('guide-search');
  const count = document.getElementById('result-count');
  const clear = document.querySelector('.journal-summary .clear');
  const empty = document.querySelector('.no-results');
  const actions = document.querySelector('.more-guides');
  const pick = document.querySelector('.journal-pick');
  const next = actions.querySelector('.al-action');
  const more = actions.querySelector('.show-all');
  const size = 12;
  const restored = history.state?.reading;
  let topic = buttons.some((b) => b.dataset.filter === restored?.topic) ? restored.topic : 'all';
  let limit = Number.isSafeInteger(restored?.limit) && restored.limit >= size ? restored.limit : size;

  // The featured guide lives above the controls. Include it within a filtered list too.
  const match = list.firstElementChild.cloneNode(true);
  match.removeAttribute('data-reveal');
  match.setAttribute('href', pick.getAttribute('href'));
  match.dataset.topic = pick.dataset.topic;
  match.dataset.terms = pick.dataset.terms;
  // A filtered card occupies more space than the compact mobile editor’s pick.
  const featuredImage = pick.querySelector('img');
  match.querySelector('img').src = featuredImage.srcset.match(/([^ ,]+) 640w/)?.[1] || featuredImage.src;
  match.querySelector('.topic').textContent = pick.dataset.label;
  match.querySelector('.guide-time').textContent = pick.dataset.time + ' min read';
  match.querySelector('h2').textContent = pick.querySelector('h2').textContent;
  match.querySelector('p').textContent = pick.dataset.description;
  match.querySelector('.tile-end span').textContent = pick.dataset.format;
  match.hidden = true;
  list.prepend(match);

  const plain = (value) =>
    value
      .normalize('NFD')
      .toLowerCase()
      .replace(/[\u0300-\u036f’']/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const cards = [...list.children].map((element) => ({
    element,
    category: element.dataset.topic,
    index: plain([element.textContent, element.dataset.terms, element.pathname.split('/')[2]].join(' ')),
  }));
  function display(reset = false) {
    if (reset) limit = size;
    const terms = plain(search.value).split(' ').filter(Boolean);
    const filtering = terms.length > 0 || topic !== 'all';
    let total = 0;
    const shown = [];
    for (const { element, category, index } of cards) {
      const accept =
        (filtering || element !== match) &&
        (topic === 'all' || topic === category) &&
        terms.every(
          (word) =>
            index.includes(word) ||
            (word.length > 4 && word.endsWith('s') && index.includes(word.slice(0, -1))),
        );
      element.hidden = !(accept && ++total <= limit);
      if (!element.hidden) shown.push(element);
    }
    const label = total === 1 ? 'guide' : 'guides';
    count.textContent =
      total > limit ? 'Showing ' + shown.length + ' of ' + total + ' ' + label : total + ' ' + label;
    if (!filtering)
      count.textContent =
        shown.length === total
          ? 'All ' + cards.length + ' guides'
          : 'Showing ' + (shown.length + 1) + ' of ' + cards.length + ' guides';
    if (history.state?.reading?.topic !== topic || history.state?.reading?.limit !== limit) {
      history.replaceState({ ...history.state, reading: { topic, limit } }, '');
    }
    clear.hidden = !search.value && topic === 'all';
    empty.hidden = total > 0;
    actions.hidden = total <= limit;
    more.hidden = total - limit <= size;
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(topic === button.dataset.filter));
    return shown;
  }
  function reset() {
    topic = 'all';
    search.value = '';
    display(true);
    search.focus();
  }
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      topic = button.dataset.filter;
      display(true);
    }),
  );
  search.addEventListener('input', () => display(true));
  clear.addEventListener('click', reset);
  empty.querySelector('button').addEventListener('click', reset);
  const expand = (all) => {
    const previous = limit;
    limit = all ? cards.length : limit + size;
    const first = display()[previous];
    if (first) {
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: 'start' });
    }
  };
  more.addEventListener('click', () => expand(true));
  next.addEventListener('click', () => expand(false));
  // Never put queries in a URL, tracking call or persistent storage.
  window.addEventListener('pageshow', () => requestAnimationFrame(() => display()));
  display();
  controls.hidden = false;
})();
