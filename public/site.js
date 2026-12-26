const header = document.querySelector('[data-header]');

if (header) {
  const syncHeader = () => header.classList.toggle('is-stuck', scrollY > 24);
  addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();
}

const atlas = document.querySelector('[data-atlas]');
if (atlas) {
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
    const index = links.findIndex(link => link.hash === location.hash);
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
}

const revealItems = document.querySelectorAll('[data-reveal]');

if (revealItems.length) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-in');
        observer.unobserve(target);
      }
    }, { threshold: .08, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-in'));
  }
}

const film = document.querySelector('[data-film]');

if (film) {
  const video = film.querySelector('[data-film-video]');
  const toggle = film.querySelector('[data-film-toggle]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrowScreen = matchMedia('(max-width: 680px)');
  const saveData = navigator.connection?.saveData;
  let manualPlayback;

  function showPlaybackState() {
    const playing = !video.paused && !video.ended;
    toggle.toggleAttribute('data-playing', playing);
    toggle.setAttribute('aria-label', playing ? toggle.dataset.pause : toggle.dataset.play);
    toggle.querySelector('[data-film-label]').textContent = playing ? toggle.dataset.pause : toggle.dataset.play;
    toggle.querySelectorAll('[data-film-icon]').forEach(icon => {
      icon.toggleAttribute('hidden', icon.dataset.filmIcon !== (playing ? 'pause' : 'play'));
    });
  }

  function syncPlayback() {
    const wanted = manualPlayback ?? (!reducedMotion.matches && !saveData);
    if (!wanted) {
      video.pause();
      return;
    }
    if (!video.getAttribute('src')) {
      video.muted = true;
      video.defaultMuted = true;
      video.src = narrowScreen.matches ? video.dataset.phone : video.dataset.wide;
    }
    if (video.error) video.load();
    video.play().catch(showPlaybackState);
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    manualPlayback = video.paused;
    syncPlayback();
  });
  video.addEventListener('playing', showPlaybackState);
  video.addEventListener('pause', showPlaybackState);
  video.addEventListener('error', showPlaybackState);
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', syncPlayback);

  syncPlayback();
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
