import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tours } from '../src/content.mjs';
import { photos, ui } from '../src/ui.mjs';
import { expeditions } from '../src/travel.mjs';
import { demo, demoPackages, tripNotes } from '../src/demo.mjs';
import { visa, visaSources } from '../src/visa.mjs';

const output = new URL('../dist/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const phone = '77006010001';
const phoneLabel = '+7 700 601 00 01';
const instagram = 'https://www.instagram.com/senmentravels.kz/';
const tourOrder = ['thailand', 'bali', 'china'].map(slug => tours.find(tour => tour.slug === slug));

const photoFiles = new Set(Object.values(photos).flatMap(({ file, small }) => small ? [file, small] : [file]));
for (const [key] of Object.values(expeditions).flatMap(trip => trip.gallery)) {
  photoFiles.add(key + '.jpg');
}
const videoFiles = ['hero-wide.mp4', 'hero-phone.mp4', 'hero-poster.webp'];
const iconNames = ['calendar-days', 'clipboard-check', 'compass', 'file-check-2', 'message-circle', 'pause', 'plane', 'play', 'phone'];
const icons = Object.fromEntries(await Promise.all(iconNames.map(async name => {
  const svg = await readFile(new URL('icons/' + name + '.svg', publicDir), 'utf8');
  return [name, svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sclass="[^"]*"/, '')
    .replace(/\swidth="24"/, '')
    .replace(/\sheight="24"/, '')
    .replace('<svg', '<svg class="icon" aria-hidden="true" focusable="false"')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim()];
})));
await Promise.all([
  ...[...photoFiles].map(file => access(new URL('images/' + file, publicDir))),
  ...videoFiles.map(file => access(new URL('media/' + file, publicDir))),
]);

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

// Russian is the default language and lives at the site root; Kazakh is served under /kz.
function path(language, slug = '') {
  const base = language === 'kz' ? '/kz' : '';
  return base + (slug ? '/tours/' + slug : '') || '/';
}

function directory(language, slug) {
  const target = path(language, slug);
  return target === '/' ? './' : '.' + target + '/';
}

function external(href, label) {
  return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>';
}

function icon(name, attrs = '') {
  const svg = icons[name] ?? '';
  return attrs ? svg.replace('<svg ', '<svg ' + attrs + ' ') : svg;
}

const arrow = '<span class="arrow" aria-hidden="true">→</span>';

function waLink(text) {
  return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
}

function chatLink(label, text, className = 'pill pill-sun') {
  return '<a class="' + className + '" href="' + waLink(text) + '" target="_blank" rel="noopener noreferrer">' +
    icon('message-circle') + '<span>' + escape(label) + '</span></a>';
}

function scenicPhoto(slug, { eager = false, transition = false } = {}) {
  const { file, small, position } = photos[slug];
  const sources = small ? ' srcset="/images/' + small + ' 850w, /images/' + file +
    ' 1600w" sizes="(max-width: 680px) 100vw, 68vw"' : '';
  const loading = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return '<img src="/images/' + file + '"' + sources + ' ' + loading + ' decoding="async" alt="" style="object-position:' +
    position + (transition ? ';--trip-image:trip-' + slug : '') + '">';
}

function fieldCaption(asset, language) {
  return asset[language === 'ru' ? 1 : 2];
}

function fieldImage(asset, language) {
  return '<img src="/images/' + asset[0] + '.jpg" loading="lazy" decoding="async" alt="' +
    escape(fieldCaption(asset, language)) + '">';
}

function gallery(assets, language) {
  return '<div class="photo-grid">' + assets.map((asset, i) =>
    '<figure data-reveal style="--i:' + i + '"><div class="photo-crop">' + fieldImage(asset, language) +
    '</div><figcaption>' + escape(fieldCaption(asset, language)) + '</figcaption></figure>').join('') + '</div>';
}

function logo(language) {
  return '<a class="wordmark" href="' + path(language) + '" aria-label="Sen &amp; Men Travels">' +
    '<img src="/images/senmen-logo.jpg" alt="" width="48" height="48">' +
    '<span class="brand-name">SEN &amp; MEN<small>TRAVELS</small></span></a>';
}

function header(language, tour) {
  const t = ui[language];
  const other = language === 'kz' ? 'ru' : 'kz';
  const home = !tour;
  const links = [
    [path(language) + '#destinations', t.navRoutes],
    [path(language) + '#visa', t.navVisa],
    [path(language) + '#private-tour', t.navPrivate],
  ].map(([href, label]) => '<a href="' + href + '">' + escape(label) + '</a>').join('');
  return '<header class="header' + (home ? ' header-over' : '') + '" data-header><div class="header-inner shell">' + logo(language) +
    '<div class="header-right"><nav class="header-links" aria-label="' + t.menu + '">' + links + '</nav>' +
    '<div class="header-actions">' + chatLink('WhatsApp', t.waDefault, 'pill header-wa ' + (home ? 'pill-glass' : 'pill-ink')) +
    '<a class="pill lang ' + (home ? 'pill-glass' : 'pill-line') + '" lang="' + ui[other].lang + '" aria-label="' + ui[other].locale +
    '" hreflang="' + ui[other].lang + '" href="' + path(other, tour?.slug) + '">' + (other === 'ru' ? 'RU' : 'KZ') + '</a></div></div></div></header>';
}

function footer(language) {
  const t = ui[language];
  return '<footer class="footer on-dark"><div class="footer-inner shell"><div class="footer-brand">' + logo(language) +
    '<p>' + t.address + '</p></div><div class="footer-links">' +
    external(waLink(t.waDefault), 'WhatsApp') + external(instagram, t.instagram) + '</div></div></footer>';
}

function questions(entries) {
  return '<dl class="question-list">' + entries.map(([question, answer]) =>
    '<div><dt>' + escape(question) + '</dt><dd>' + escape(answer) + '</dd></div>').join('') + '</dl>';
}

function hero(language) {
  const t = ui[language];
  const d = demo[language];
  const v = visa[language];
  const routes = tourOrder.map(tour => '<a class="hero-route" href="#' + tour.slug + '"><span class="hero-route-code">' +
    tour.codes.join(' · ') + '</span><span>' + escape(tour[language].name) + '</span>' + arrow + '</a>').join('');
  return '<section class="hero" data-film aria-labelledby="hero-title"><div class="hero-media" aria-hidden="true">' +
    '<video data-film-video poster="/media/hero-poster.webp" autoplay muted loop playsinline preload="auto" tabindex="-1" ' +
    'data-wide="/media/hero-wide.mp4" data-phone="/media/hero-phone.mp4"></video></div>' +
    '<div class="hero-inner shell"><p class="hero-kicker">' + t.subtitle + ' · ' + t.city + '</p>' +
    '<h1 id="hero-title" class="hero-title"><span class="hero-title-strong">' + d.title[0] + '</span><span class="hero-title-light">' +
    d.title[1] + '</span></h1><p class="hero-intro">' + d.intro + '</p>' +
    '<nav class="hero-actions" aria-label="' + t.menu + '"><a class="pill pill-sun pill-lg" href="#destinations">' +
    icon('compass') + '<span class="full-label">' + d.tours + '</span><span class="short-label">' + d.toursShort + '</span></a>' +
    '<a class="pill pill-glass pill-lg" href="#visa">' + v.nav + '</a><a class="pill pill-glass pill-lg" href="#private-tour">' +
    d.privateNav + '</a></nav></div>' +
    '<nav class="hero-routes" aria-label="' + t.navRoutes + '">' + routes + '</nav>' +
    '<button class="film-toggle pill pill-glass" type="button" data-film-toggle data-play="' + d.play + '" data-pause="' + d.pause +
    '" aria-label="' + d.play + '" hidden>' + icon('play', 'data-film-icon="play"') + icon('pause', 'data-film-icon="pause" hidden') +
    '<span data-film-label>' + d.play + '</span></button></section>';
}

function ticker(language) {
  const d = demo[language];
  const v = visa[language];
  const words = [...tourOrder.map(tour => tour[language].name), v.nav, d.privateNav];
  const cycle = words.map(word => '<span>' + escape(word) + '</span>' + icon('plane')).join('');
  const items = cycle.repeat(8);
  return '<div class="ticker" aria-hidden="true"><div class="ticker-track"><div class="ticker-group">' + items +
    '</div><div class="ticker-group">' + items + '</div></div></div>';
}

function packageDetails(tour, language) {
  const d = demo[language];
  const [included] = demoPackages[tour.slug][language];
  return '<aside class="package" data-reveal><header class="ticket-head"><span class="ticket-brand">' + icon('plane') +
    '<span>SEN &amp; MEN <small>TRAVELS</small></span></span><span class="ticket-codes">' + tour.codes.join(' · ') +
    '</span></header><div class="ticket-main"><h3>' + d.included + '</h3><ul>' +
    included.map(item => '<li>' + icon('clipboard-check') + '<span>' + escape(item) + '</span></li>').join('') +
    '</ul></div></aside>';
}

function sourceLinks(tour, language) {
  const label = language === 'ru' ? 'Публикации Sen&Men' : 'Sen&Men жарияланымдары';
  return '<div class="tour-sources"><p class="kicker">' + label + '</p><ul>' +
    expeditions[tour.slug].sources.map((url, index) => '<li>' + external(url, label + ' ' + (index + 1)) + '</li>').join('') +
    '</ul></div>';
}

function chapter(tour, language) {
  const t = ui[language];
  const d = demo[language];
  const { slug } = tour;
  const { name, route, locations } = tour[language];
  const trip = expeditions[slug];
  const { highlight, intro } = trip[language];
  const itinerary = locations.map(({ name, text }, i) => '<li><span class="stop-index" aria-hidden="true">' +
    String(i + 1).padStart(2, '0') + '</span><p class="stop-copy"><strong>' + escape(name) + '</strong><span>' +
    escape(text) + '</span></p></li>').join('');
  const previewPhotos = trip.gallery.slice(0, 3);
  const highlightImage = { bali: 'terraces', china: 'lookout', thailand: 'lagoon' }[slug];
  const highlightStop = locations[slug === 'china' ? 2 : 1];
  const notes = tripNotes[slug][language].map(([title, copy], i) => '<article data-reveal style="--i:' + i + '"><h4>' +
    escape(title) + '</h4><p>' + escape(copy) + '</p></article>').join('');
  return '<section class="chapter" id="' + slug + '" data-chapter aria-labelledby="title-' + slug + '">' +
    '<div class="scene on-dark"><div class="scene-media" aria-hidden="true">' + scenicPhoto(slug, { transition: true }) + '</div>' +
    '<div class="scene-copy shell"><p class="kicker kicker-sun">' + highlight + '</p><h3 id="title-' + slug +
    '" class="scene-title">' + name + '</h3><p class="scene-intro">' + intro + '</p><div class="scene-actions">' +
    '<a class="pill pill-sun pill-lg" href="' + path(language, slug) + '">' + d.openTour + arrow + '</a>' +
    chatLink(d.writeTour, t.waTour + ' — ' + name + '.', 'pill pill-glass pill-lg') + '</div></div></div>' +
    '<div class="chapter-body shell"><div class="route-panel" data-reveal><p class="kicker">' + d.itinerary +
    '</p><h3 class="route-title">' + route + '</h3><ol class="route-stops">' + itinerary + '</ol></div>' +
    packageDetails(tour, language) + '</div>' +
    '<div class="moment on-dark"><div class="moment-photo">' + scenicPhoto(highlightImage) + '</div><div class="moment-copy">' +
    '<p class="kicker kicker-sun">' + t.momentLabel + '</p><h3>' + escape(highlightStop.name) + '</h3><p>' +
    escape(highlightStop.text) + '</p></div></div>' +
    '<div class="chapter-notes shell"><h3 class="section-title" data-reveal>' + t.details + '</h3><div class="notes-grid">' +
    notes + '</div>' + sourceLinks(tour, language) + '</div>' +
    '<div class="chapter-gallery shell"><h3 class="section-title" data-reveal>' + t.chapterPhotos + '</h3>' +
    gallery(previewPhotos, language) + '</div>' +
    '<div class="chapter-actions shell">' + chatLink(d.writeTour, t.waTour + ' — ' + name + '.', 'pill pill-sun pill-lg') +
    '<a class="pill pill-line pill-lg" href="' + path(language, slug) + '">' + d.openTour + arrow + '</a></div></section>';
}

function atlas(language) {
  const d = demo[language];
  return '<section class="atlas" id="destinations" data-atlas aria-labelledby="destinations-title">' +
    '<div class="atlas-head shell"><h2 id="destinations-title" data-reveal>' + d.destinations + '</h2><p data-reveal>' +
    d.destinationCopy + '</p></div><nav class="route-index shell" aria-labelledby="destinations-title">' +
    tourOrder.map((tour, i) => '<a class="route-card" id="select-' + tour.slug + '" href="#' + tour.slug + '" data-reveal style="--i:' + i + '">' +
      scenicPhoto(tour.slug, { eager: i === 0 }) + '<span class="route-code">' + tour.codes.join(' · ') + '</span>' +
      '<span class="route-arrow" aria-hidden="true">→</span>' +
      '<span class="route-name"><span>' + tour[language].name + '</span><small>' + tour[language].route + '</small></span></a>').join('') +
    '</nav><div class="chapters">' + tourOrder.map(tour => chapter(tour, language)).join('') + '</div></section>';
}

function visas(language) {
  const v = visa[language];
  const flagGroups = [['jp'], ['fr', 'it', 'ch'], ['gb'], ['us']];
  const steps = v.steps.map(([title, copy], i) => '<li data-reveal style="--i:' + i + '"><span class="step-num" aria-hidden="true">' +
    '0' + (i + 1) + '</span><h3>' + title + '</h3><p>' + copy + '</p></li>').join('');
  const times = v.countries.map(([country, duration], i) => {
    const flags = flagGroups[i].map(code => '<img src="/flags/' + code + '.svg" width="32" height="24" alt="">').join('');
    const label = i === 1 ? ' role="img" aria-label="' + escape(v.schengenFlags) + '"' : ' aria-hidden="true"';
    return '<div><dt><span class="visa-flags"' + label + '>' + flags + '</span>' +
      external(visaSources[i], country) + '</dt><dd>' + duration + '</dd></div>';
  }).join('');
  return '<section class="visas on-dark" id="visa" aria-labelledby="visa-title"><div class="visas-inner shell">' +
    '<header class="visas-head"><div data-reveal><p class="kicker kicker-sun">' + v.eyebrow + '</p><h2 id="visa-title">' + v.title +
    '</h2></div><div class="visas-lead" data-reveal><p>' + v.intro + '</p>' + chatLink(v.action, v.message, 'pill pill-sun pill-lg') +
    '</div></header><div class="visas-grid"><ol class="visa-steps">' + steps + '</ol>' +
    '<div class="visa-times" data-reveal><div class="visa-times-heading"><h3>' + v.times + '</h3><p>' + v.timelineIntro + '</p></div>' +
    '<dl>' + times + '</dl><p class="visa-note">' + v.note + '</p></div></div></div></section>';
}

function privateTour(language) {
  const d = demo[language];
  return '<section class="private on-dark" id="private-tour"><div class="private-bg" aria-hidden="true">' + scenicPhoto('terraces') +
    '</div><div class="private-inner shell"><div class="private-copy"><p class="kicker kicker-sun" data-reveal>' + d.privateEyebrow +
    '</p><h2 data-reveal>' + d.privateTitle + '</h2><p class="private-intro" data-reveal>' + d.privateIntro + '</p>' +
    '<div class="private-ticket" data-reveal><span class="ticket-label">' + d.privateExample + '</span><p class="private-route">' +
    d.privateRoute + '</p><p>' + d.privateCopy + '</p></div>' +
    chatLink(d.privateChat, d.privateMessage, 'pill pill-sun pill-lg') + '</div>' +
    '<figure class="private-photo" data-reveal><div class="photo-crop">' + fieldImage(expeditions.bali.gallery[3], language) +
    '</div><figcaption>' + escape(fieldCaption(expeditions.bali.gallery[3], language)) + '</figcaption></figure></div></section>';
}

function contact(language) {
  const t = ui[language];
  const d = demo[language];
  return '<section class="contact" id="contact"><div class="contact-inner shell"><div class="contact-copy" data-reveal><h2>' +
    d.contactTitle + '</h2><p>' + d.contactCopy + '</p></div><div class="contact-side" data-reveal>' +
    chatLink(t.chat, t.waDefault, 'pill pill-ink pill-xl') +
    '<a class="contact-phone" href="tel:+' + phone + '">' + phoneLabel + '</a>' +
    '<p class="contact-address">' + t.address + '</p></div></div></section>';
}

function home(language) {
  return '<main id="main">' + hero(language) + ticker(language) + atlas(language) + visas(language) + privateTour(language) +
    contact(language) + '</main>';
}

function related(tour, language) {
  const t = ui[language];
  return '<section class="related shell"><h2 data-reveal>' + t.other + '</h2><div class="related-grid">' +
    tours.filter(item => item !== tour).map(item =>
      '<a class="related-card" href="' + path(language, item.slug) + '" data-reveal>' + scenicPhoto(item.slug, { transition: true }) +
      '<span><strong>' + item[language].name + '</strong><small>' + item.codes.join(' · ') + '</small></span></a>').join('') +
    '</div></section>';
}

function tourPage(tour, language) {
  const t = ui[language];
  const { slug } = tour;
  const item = tour[language];
  const trip = expeditions[slug];
  const message = t.waTour + ' — ' + item.name + '.';
  return '<main id="main" class="tour-main"><section class="tour-hero shell"><div class="tour-hero-copy">' +
    '<p class="kicker kicker-sun">' + trip[language].highlight + '</p><h1>' + item.name + '</h1><p class="tour-lead">' + item.description +
    '</p><div class="tour-hero-actions">' + chatLink(t.tourChat, message, 'pill pill-sun pill-lg') +
    '<a class="pill pill-line pill-lg" href="#route">' + t.trail + '</a></div></div><div class="tour-hero-photo">' +
    scenicPhoto(slug, { eager: true, transition: true }) + '</div></section>' +
    '<div class="tour-grid shell"><section class="tour-story" id="route"><p class="kicker">' + t.trail + '</p><h2>' + item.title +
    '</h2><p class="sample">' + t.sample + '</p><ol class="timeline">' + item.locations.map(place =>
      '<li><h3>' + place.name + '</h3><p>' + place.text + '</p></li>').join('') + '</ol></section>' +
    '<section class="tour-details"><h2>' + t.details + '</h2><p>' + trip[language].ask + '</p>' +
    packageDetails(tour, language) + sourceLinks(tour, language) + '</section></div>' +
    '<section class="tour-gallery shell"><h2>' + t.chapterPhotos + '</h2>' + gallery(trip.gallery, language) +
    '</section>' + related(tour, language) + '</main>';
}

function document(language, tour) {
  const t = ui[language];
  const item = tour?.[language];
  const title = item ? item.name + ' · Sen & Men' : 'Sen & Men · ' + t.subtitle;
  const description = item?.description ?? demo[language].intro;
  return '<!doctype html>\n<html lang="' + t.lang + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<meta name="theme-color" content="#101a3e">' +
    '<meta name="description" content="' + escape(description) + '">' +
    '<title>' + escape(title) + '</title><link rel="icon" href="/icon.svg" type="image/svg+xml">' +
    '<link rel="alternate" hreflang="kk" href="' + path('kz', tour?.slug) + '">' +
    '<link rel="alternate" hreflang="ru" href="' + path('ru', tour?.slug) + '">' +
    '<link rel="alternate" hreflang="x-default" href="' + path('ru', tour?.slug) + '">' +
    '<meta property="og:type" content="website"><meta property="og:title" content="' + escape(title) + '">' +
    '<meta property="og:description" content="' + escape(description) + '">' +
    '<meta property="og:image" content="/media/hero-poster.webp">' +
    '<meta property="og:locale" content="' + (language === 'ru' ? 'ru_RU' : 'kk_KZ') + '"><meta name="twitter:card" content="summary_large_image">' +
    '<script>document.documentElement.classList.add("js")</script>' +
    '<link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/landing.css">' + (tour ? '' :
      '<link rel="preload" href="/media/hero-poster.webp" as="image">') +
    '<script src="/site.js" defer></script></head>' +
    '<body class="' + (tour ? 'tour-page' : 'home-page') + '"><a class="skip" href="#main">' + t.skip + '</a>' +
    header(language, tour) + (tour ? tourPage(tour, language) : home(language)) + footer(language) + '</body></html>\n';
}

function redirectPage(href, label) {
  return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + href + '">' +
    '<link rel="canonical" href="' + href + '"><title>Sen &amp; Men</title><a href="' + href + '">' + label + '</a></html>\n';
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const language of ['ru', 'kz']) {
  for (const tour of [undefined, ...tours]) {
    const dir = new URL(directory(language, tour?.slug), output);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('index.html', dir), document(language, tour), 'utf8');
  }
}
for (const tour of [undefined, ...tours]) {
  const dir = new URL('./ru/' + (tour ? 'tours/' + tour.slug + '/' : ''), output);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('index.html', dir), redirectPage(path('ru', tour?.slug), 'Открыть русскую версию'), 'utf8');
}
await cp(publicDir, output, { recursive: true });
console.log('Built 8 static pages and 4 redirects in dist/.');
