import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('both home pages use a single muted looping video without controls', async () => {
  for (const path of ['../dist/index.html', '../dist/kz/index.html']) {
    const html = await read(path);
    assert.equal((html.match(/<video\b/g) ?? []).length, 1);
    assert.match(html, /<video[^>]*autoplay muted loop playsinline/);
    assert.doesNotMatch(html, /data-film-toggle|<video[^>]*\bcontrols\b/);
    assert.match(html, /data-language-switch/);
    assert.match(html, /hero-phone\.mp4/);
    assert.match(html, /hero-wide\.mp4/);
  }
});

test('switching language keeps the same playing video', async () => {
  const handlers = {};
  let plays = 0;
  const video = { currentTime: 8.25, play() { plays++; return Promise.resolve(); } };
  const element = (className = '') => {
    const node = {
      children: [],
      classList: { contains: name => className === name },
      append(child) { child.parentElement = node; node.children.push(child); },
      remove() {
        const siblings = node.parentElement.children;
        siblings.splice(siblings.indexOf(node), 1);
      },
      replaceWith() {},
      setAttribute() {},
      focus() {},
    };
    return node;
  };
  const main = element();
  const hero = element();
  const media = element('hero-media');
  const copy = element();
  main.append(hero);
  hero.append(media);
  hero.append(copy);
  const nextHero = element();
  nextHero.append(element('hero-media'));
  nextHero.append(element());
  const nextMain = element();
  nextMain.append(nextHero);
  nextMain.append(element());
  const header = element();
  const footer = element();
  const skip = {};
  const link = { href: 'https://example.com/kz' };
  const document = {
    documentElement: {},
    body: element(),
    querySelectorAll: () => [],
    querySelector(selector) {
      return ({
        '[data-film-video]': video, '[data-language-switch]': link,
        '[data-film]': hero, header, footer, '.skip': skip,
      })[selector] ?? null;
    },
    createElement: () => element(),
    addEventListener: (name, fn) => { handlers[name] = fn; },
  };
  const translated = {
    documentElement: { lang: 'kk' }, title: 'Sen & Men',
    querySelector(selector) {
      return ({ '[data-film]': nextHero, main: nextMain, header: element(), footer: element(), '.skip': {} })[selector] ?? null;
    },
  };
  class DOMParser {
    parseFromString(html) {
      assert.doesNotMatch(html, /<video\b/i);
      return translated;
    }
  }
  const location = { pathname: '/', hash: '#bali', href: 'https://example.com/#bali' };
  const history = { pushState(_state, _title, url) { location.pathname = url.pathname; } };
  runInNewContext(await read('../public/site.js'), {
    document, location, history, URL, DOMParser, window: {},
    fetch: async () => ({ ok: true, text: async () => '<html><video src="film.mp4"></video></html>' }),
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: fn => fn(), scrollTo() {}, scrollX: 0, scrollY: 0,
  });
  handlers.click({
    target: { closest: () => link }, button: 0, preventDefault() {},
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(document.documentElement.lang, 'kk');
  assert.equal(location.pathname, '/kz');
  assert.equal(main.children[0], hero);
  assert.equal(hero.children[0], media);
  assert.equal(video.currentTime, 8.25);
  assert.equal(plays, 1);
});
