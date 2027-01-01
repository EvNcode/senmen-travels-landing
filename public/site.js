const header = document.querySelector('[data-header]');

if (header) {
  const syncHeader = () => header.classList.toggle('is-stuck', scrollY > 24);
  addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();
}

function initAtlas(preferredHash) {
  const atlas = document.querySelector('[data-atlas]');
  if (!atlas) return () => {};
  const list = atlas.querySelector('.route-index');
  const links = [...list.querySelectorAll('a')];
  const panels = [...atlas.querySelectorAll('[data-chapter]')];
  let active = -1;

  function select(index, animate = false) {
    if (index === active) return;
    links.forEach((link, i) => {
      const selected = i === index;
      link.setAttribute('aria-selected', String(selected));
      link.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
      panels[i].toggleAttribute('data-enter', selected && animate);
    });
    active = index;
  }

  function selectFromHash() {
    const index = links.findIndex(link => link.hash === (preferredHash || location.hash));
    if (index >= 0 || active === -1) select(Math.max(0, index));
  }

  function activate(index) {
    select(index, true);
    history.replaceState(history.state, '', links[index].hash);
  }

  list.setAttribute('role', 'tablist');
  links.forEach((link, index) => {
    link.setAttribute('role', 'tab');
    link.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', link.id);
    panels[index].tabIndex = 0;
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activate(index);
    });
  });
  list.addEventListener('keydown', event => {
    const index = links.indexOf(event.target);
    if (index < 0) return;
    const last = links.length - 1;
    const targets = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last };
    if (event.key === ' ') {
      event.preventDefault();
      activate(index);
    } else if (Object.hasOwn(targets, event.key)) {
      event.preventDefault();
      links[targets[event.key]].focus({ preventScroll: true });
      activate(targets[event.key]);
    }
  });
  addEventListener('hashchange', selectFromHash);
  addEventListener('pageshow', selectFromHash);
  selectFromHash();
  preferredHash = undefined;
  return () => {
    removeEventListener('hashchange', selectFromHash);
    removeEventListener('pageshow', selectFromHash);
  };
}

let stopAtlas = initAtlas();

function initReveal() {
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (!revealItems.length) return () => {};
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-in');
        observer.unobserve(target);
      }
    }, { threshold: .08, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  } else {
    revealItems.forEach(item => item.classList.add('is-in'));
  }
  return () => {};
}

let stopReveal = initReveal();
const video = document.querySelector('[data-film-video]');
if (video) {
  video.muted = true;
  video.defaultMuted = true;
  video.play().catch(() => {});
}

if (video && document.querySelector('[data-language-switch]')) {
  const hero = document.querySelector('[data-film]');
  const main = hero.parentElement;
  const pageCache = new Map();
  let request = 0;
  const normalize = path => path.replace(/\/+$/, '') || '/';
  const homePaths = new Set([
    normalize(location.pathname),
    normalize(new URL(document.querySelector('[data-language-switch]').href).pathname),
  ]);
  const status = document.createElement('p');
  status.className = 'language-status';
  status.setAttribute('role', 'status');
  document.body.append(status);

  async function switchLanguage(url, { push = false, focus = false } = {}) {
    const currentRequest = ++request;
    const key = normalize(url.pathname);
    try {
      let html = pageCache.get(key);
      if (!html) {
        const response = await fetch(url.pathname);
        if (!response.ok) throw new Error('Translation unavailable');
        html = await response.text();
        // The fetched page is parsed without its video, so no media is requested again.
        html = html.replace(/<video\b[^>]*>[\s\S]*?<\/video>/gi, '');
        pageCache.set(key, html);
      }
      if (currentRequest !== request) return;
      const translated = new DOMParser().parseFromString(html, 'text/html');
      const nextHero = translated.querySelector('[data-film]');
      const nextMain = translated.querySelector('main');
      const nextHeader = translated.querySelector('header');
      const nextFooter = translated.querySelector('footer');
      if (!nextHero || !nextMain || !nextHeader || !nextFooter) throw new Error('Invalid translation');
      const selected = document.querySelector('.route-index [aria-selected="true"]')?.hash;
      const scroll = { x: scrollX, y: scrollY };
      stopAtlas();
      stopReveal();
      // Leave the existing hero media and video connected throughout the switch.
      for (const child of [...hero.children]) {
        if (!child.classList.contains('hero-media')) child.remove();
      }
      for (const child of [...nextHero.children]) {
        if (!child.classList.contains('hero-media')) hero.append(child);
      }
      for (const child of [...main.children]) if (child !== hero) child.remove();
      for (const child of [...nextMain.children]) if (child !== nextHero) main.append(child);
      document.querySelector('header').innerHTML = nextHeader.innerHTML;
      document.querySelector('footer').replaceWith(nextFooter);
      document.querySelector('.skip').textContent = translated.querySelector('.skip').textContent;
      document.documentElement.lang = translated.documentElement.lang;
      document.title = translated.title;
      for (const selector of ['meta[name="description"]', 'meta[property="og:title"]',
        'meta[property="og:description"]', 'meta[property="og:locale"]']) {
        const target = document.querySelector(selector);
        const source = translated.querySelector(selector);
        if (target && source) target.content = source.content;
      }
      if (push) history.pushState(null, '', url);
      stopAtlas = initAtlas(selected);
      stopReveal = initReveal();
      status.textContent = '';
      if (focus) document.querySelector('[data-language-switch]').focus({ preventScroll: true });
      requestAnimationFrame(() => scrollTo(scroll.x, scroll.y));
    } catch {
      if (currentRequest === request) {
        status.textContent = document.documentElement.lang === 'ru'
          ? 'Не удалось сменить язык. Попробуйте ещё раз.'
          : 'Тілді ауыстыру мүмкін болмады. Қайталап көріңіз.';
      }
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('[data-language-switch]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(link.href);
    url.hash = location.hash;
    switchLanguage(url, { push: true, focus: true });
  });
  addEventListener('popstate', () => {
    if (homePaths.has(normalize(location.pathname))) switchLanguage(new URL(location.href));
  });
}

const timeline = document.querySelector('.timeline');

if (timeline && 'IntersectionObserver' in window) {
  const stops = [...timeline.children];
  let reached = 0;
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.setAttribute('data-reached', '');
      reached = Math.max(reached, stops.indexOf(target) + 1);
      observer.unobserve(target);
    }
    timeline.style.setProperty('--route-progress', String(reached / stops.length));
  }, { threshold: .4 });

  stops.forEach(stop => observer.observe(stop));
}
