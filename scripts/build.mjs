import { access, cp, mkdir, writeFile } from 'node:fs/promises';
import { tours } from '../src/content.mjs';
import { photos, ui } from '../src/ui.mjs';
import { expeditions } from '../src/travel.mjs';
import { demo, demoPackages, tripNotes } from '../src/demo.mjs';
import { visa, visaSources } from '../src/visa.mjs';

const output = new URL('../dist/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const phone = '77006010001';
const instagram = 'https://www.instagram.com/senmentravels.kz/';
const tourOrder = ['bali', 'china', 'thailand'].map(slug => tours.find(tour => tour.slug === slug));

const photoFiles = new Set(Object.values(photos).flatMap(({ file, small }) => small ? [file, small] : [file]));
for (const [key] of Object.values(expeditions).flatMap(trip => trip.gallery)) {
  photoFiles.add(key + '.jpg');
}
const videoFiles = ['thailand-wide.mp4', 'thailand-mobile.mp4', 'thailand-poster.webp'];
await Promise.all([
  ...[...photoFiles].map(file => access(new URL('images/' + file, publicDir))),
  ...videoFiles.map(file => access(new URL('media/' + file, publicDir))),
]);

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function path(language, slug = '') {
  return (language === 'kz' ? '/' : '/ru/') + (slug ? 'tours/' + slug + '/' : '');
}

function external(href, label) {
  return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>';
}

function icon(name) {
  return '<img class="button-icon" src="/icons/' + name + '.svg" width="20" height="20" alt="" aria-hidden="true">';
}

function chatLink(label, text, className = 'button') {
  return '<a class="' + className + ' btn btn-primary btn-lg" href="https://wa.me/' + phone + '?text=' + encodeURIComponent(text) +
    '" target="_blank" rel="noopener noreferrer">' + icon('message-circle') + escape(label) + '</a>';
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
  return '<div class="photo-grid">' + assets.map(asset =>
    '<figure><div class="photo-crop">' + fieldImage(asset, language) + '</div><figcaption>' +
    escape(fieldCaption(asset, language)) + '</figcaption></figure>').join('') + '</div>';
}

function logo(language) {
  return '<a class="wordmark" href="' + path(language) + '" aria-label="Sen &amp; Men"><img src="/images/senmen-logo.jpg" alt="" width="48" height="48"><span class="brand-name">SEN &amp; MEN<small>TRAVELS</small></span></a>';
}

function header(language, tour) {
  const t = ui[language];
  const other = language === 'kz' ? 'ru' : 'kz';
  const action = tour ? '' :
    chatLink('WhatsApp', t.waDefault, 'glass masthead-whatsapp');
  return '<header class="header shell' + (tour ? '' : ' masthead') + '">' + logo(language) + '<nav aria-label="' + t.menu + '">' +
    action + '<a class="language-link' + (tour ? '' : ' glass btn btn-light') + '" lang="' + ui[other].lang + '" aria-label="' + ui[other].locale +
    '" hreflang="' + ui[other].lang + '" href="' + path(other, tour?.slug) + '">' + other.toUpperCase() + '</a></nav></header>';
}

function footer(language, tour) {
  const t = ui[language];
  return '<footer class="footer shell"><div>' + logo(language) + '<p>' + t.address + '</p></div>' +
    '<div class="footer-links">' + external('https://wa.me/' + phone + '?text=' + encodeURIComponent(ui[language].waDefault), 'WhatsApp') +
    external(instagram, t.instagram) + '</div></footer>';
}

function questions(entries) {
  return '<dl class="question-list">' + entries.map(([question, answer]) =>
    '<div><dt>' + escape(question) + '</dt><dd>' + escape(answer) + '</dd></div>').join('') + '</dl>';
}

function hero(language) {
  const t = ui[language];
  const d = demo[language];
  const v = visa[language];
  return '<section class="home-hero" data-film><div class="film-frame" aria-hidden="true">' +
    '<video data-film-video poster="/media/thailand-poster.webp" autoplay muted loop playsinline preload="auto" tabindex="-1" ' +
      'data-wide="/media/thailand-wide.mp4" data-phone="/media/thailand-mobile.mp4"></video></div>' +
    '<div class="film-content shell"><div class="hero-copy"><h1><span>' + d.title[0] + '</span> <span>' + d.title[1] +
    '</span></h1><p class="hero-intro">' + d.intro + '</p></div>' +
    '<nav class="hero-actions" aria-label="' + t.menu + '"><a class="glass glass-primary" href="#destinations" aria-label="' + d.tours + '">' +
    '<span class="full-label">' + d.tours + '</span><span class="short-label">' + d.toursShort + '</span>' +
    '</a><a class="glass" href="#visa">' + v.nav + '</a><a class="glass" href="#private-tour">' +
    d.privateNav + '</a></nav></div><button class="film-toggle glass btn btn-light" type="button" data-film-toggle ' +
    'data-play="' + d.play + '" data-pause="' + d.pause + '" aria-label="' + d.play + '" hidden>' +
    icon('play') + '<span data-film-label>' + d.play + '</span></button></section>';
}

function packageDetails(tour, language) {
  const d = demo[language];
  const [included, separate] = demoPackages[tour.slug][language];
  return '<div class="package"><div><h3>' + d.included + '</h3><ul>' + included.map(item => '<li>' + escape(item) + '</li>').join('') +
    '</ul></div><div><h3>' + d.separate + '</h3><p>' + escape(separate) + '</p></div></div>' +
    '<p class="demo-note">' + d.demoNote + '</p>';
}

function chapter(tour, language) {
  const t = ui[language];
  const d = demo[language];
  const { slug } = tour;
  const { name, route, locations } = tour[language];
  const trip = expeditions[slug];
  const { highlight, intro } = trip[language];
  const itinerary = locations.map(({ name, text }) => '<li><strong>' + escape(name) + '</strong><span>' + escape(text) + '</span></li>').join('');
  const previewPhotos = trip.gallery.slice(0, 3);
  const highlightImage = { bali: 'terraces', china: 'lookout', thailand: 'lagoon' }[slug];
  const highlightStop = locations[1];
  const notes = tripNotes[slug][language].map(([title, copy]) => '<article><h4>' + escape(title) + '</h4><p>' + escape(copy) + '</p></article>').join('');
  return '<section class="chapter palette-' + slug + '" id="' + slug + '" data-chapter aria-labelledby="title-' + slug + '">' +
    '<div class="chapter-scene">' + scenicPhoto(slug, { transition: true }) + '<div class="scene-copy">' +
    '<p class="eyebrow">' + highlight + '</p><h3 id="title-' + slug + '">' + name + '</h3><p>' + intro + '</p>' +
    '<a class="glass glass-primary btn btn-light btn-lg" href="' + path(language, slug) + '">' + d.openTour + '</a></div></div>' +
    '<div class="chapter-details shell"><div class="itinerary-preview"><h3>' + d.itinerary + '</h3><p class="route-caption">' + route +
    '</p><ol>' + itinerary + '</ol></div><div>' + packageDetails(tour, language) + '</div></div>' +
    '<div class="country-moment"><div class="moment-photo">' + scenicPhoto(highlightImage) + '</div><div class="moment-copy"><p class="eyebrow">' +
    t.momentLabel + '</p><h3>' + escape(highlightStop.name) + '</h3><p>' +
    escape(highlightStop.text) + '</p></div></div>' +
    '<div class="trip-notes"><h3>' + t.details + '</h3><div>' + notes + '</div></div>' +
    '<div class="chapter-gallery">' + gallery(previewPhotos, language) + '</div>' +
    '<div class="chapter-actions">' + chatLink(d.writeTour, t.waTour + ' — ' + name + '.') + '</div></section>';
}

function atlas(language) {
  const d = demo[language];
  return '<section class="atlas" id="destinations" data-atlas aria-labelledby="destinations-title">' +
    '<div class="section-intro shell"><h2 id="destinations-title">' + d.destinations + '</h2><p>' + d.destinationCopy + '</p></div>' +
    '<nav class="route-index shell" aria-labelledby="destinations-title">' +
    tourOrder.map(tour => '<a id="select-' + tour.slug + '" href="#' + tour.slug + '">' + scenicPhoto(tour.slug) +
      '<span>' + tour[language].name + '</span></a>').join('') +
    '</nav><div class="chapters">' + tourOrder.map(tour => chapter(tour, language)).join('') + '</div></section>';
}

function visas(language) {
  const v = visa[language];
  const flagGroups = [['jp'], ['fr', 'it', 'ch'], ['gb'], ['us']];
  const steps = v.steps.map(([title, copy]) => '<li><h3>' + title + '</h3><p>' + copy + '</p></li>').join('');
  const times = v.countries.map(([country, duration], i) => {
    const flags = flagGroups[i].map(code => '<img src="/flags/' + code + '.svg" width="32" height="24" alt="">').join('');
    const label = i === 1 ? ' role="img" aria-label="' + escape(v.schengenFlags) + '"' : ' aria-hidden="true"';
    return '<div><dt><span class="visa-flags"' + label + '>' + flags + '</span>' +
      external(visaSources[i], country) + '</dt><dd>' + duration + '</dd></div>';
  }).join('');
  return '<section class="visa-section" id="visa" aria-labelledby="visa-title"><div class="visa-inner shell">' +
    '<div class="visa-intro"><h2 id="visa-title">' + v.title + '</h2><p class="visa-description">' + v.intro +
    '</p>' + chatLink(v.action, v.message, 'visa-button') + '</div><ol class="visa-steps">' + steps + '</ol>' +
    '<div class="visa-times"><div class="visa-times-heading"><h3>' + v.times + '</h3><p>' + v.timelineIntro + '</p></div><dl>' + times +
    '</dl><p class="visa-note">' + v.note + '</p></div></div></section>';
}

function privateTour(language) {
  const d = demo[language];
  return '<section class="private-tour" id="private-tour"><div class="private-background" aria-hidden="true">' +
    scenicPhoto('terraces') + '</div><div class="private-inner shell"><div class="private-copy"><h2>' + d.privateTitle + '</h2><p class="private-description">' +
    d.privateIntro + '</p><div class="private-example"><h3>' + d.privateExample + '</h3><p class="itinerary-line">' + d.privateRoute +
    '</p><p>' + d.privateCopy + '</p></div>' + chatLink(d.privateChat, d.privateMessage) + '</div>' +
    '<div class="private-photos"><figure><div class="photo-crop">' +
    fieldImage(expeditions.bali.gallery[3], language) + '</div><figcaption>' +
    escape(fieldCaption(expeditions.bali.gallery[3], language)) + '</figcaption></figure></div></div></section>';
}

function contact(language) {
  const t = ui[language];
  const d = demo[language];
  return '<section class="contact" id="contact"><div class="contact-inner shell"><div><h2>' + d.contactTitle + '</h2><p>' + d.contactCopy +
    '</p></div><div class="contact-actions">' + chatLink(t.chat, t.waDefault, 'glass glass-primary') + '</div></div></section>';
}

function home(language) {
  return '<main id="main">' + hero(language) + atlas(language) + visas(language) + privateTour(language) +
    contact(language) + '</main>';
}

function related(tour, language) {
  const t = ui[language];
  return '<section class="related shell"><h2>' + t.other + '</h2><div class="related-grid">' + tours.filter(item => item !== tour).map(item =>
    '<a class="related-card palette-' + item.slug + '" href="' + path(language, item.slug) + '">' + scenicPhoto(item.slug, { transition: true }) +
    '<span><strong>' + item[language].name + '</strong></span></a>').join('') + '</div></section>';
}

function tourPage(tour, language) {
  const t = ui[language];
  const { slug } = tour;
  const item = tour[language];
  const trip = expeditions[slug];
  const message = t.waTour + ' — ' + item.name + '.';
  return '<main id="main" class="tour-main palette-' + slug + '"><section class="tour-hero shell"><div class="tour-hero-copy">' +
    '<p class="eyebrow">' + trip[language].highlight + '</p><h1>' + item.name + '</h1><p>' + item.description + '</p>' +
    chatLink(t.tourChat, message) + '</div><div class="tour-hero-photo">' + scenicPhoto(slug, { eager: true, transition: true }) + '</div></section>' +
    '<div class="tour-grid shell"><section class="tour-story" id="route"><p class="eyebrow">' + t.trail + '</p><h2>' + item.title +
    '</h2><p class="sample">' + t.sample + '</p><ol class="timeline">' + item.locations.map(place =>
      '<li><h3>' + place.name + '</h3><p>' + place.text + '</p></li>').join('') + '</ol></section>' +
    '<section class="tour-details"><h2>' + t.details + '</h2><p>' + trip[language].ask + '</p>' +
    packageDetails(tour, language) + questions([[t.flight, t.flightText], t.solo]) + '</section></div>' +
    '<section class="tour-gallery shell"><h2>' + t.chapterPhotos + '</h2>' + gallery(trip.gallery, language) +
    '</section>' + related(tour, language) + '</main>';
}

function document(language, tour) {
  const t = ui[language];
  const item = tour?.[language];
  const title = item ? item.name + ' · Sen & Men' : 'Sen & Men · ' + t.subtitle;
  return '<!doctype html>\n<html lang="' + t.lang + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#fff6e7">' +
    '<meta name="description" content="' + escape(item?.description ?? demo[language].intro) + '">' +
    '<title>' + escape(title) + '</title><link rel="icon" href="/icon.svg" type="image/svg+xml">' +
    '<link rel="alternate" hreflang="kk" href="' + path('kz', tour?.slug) + '">' +
    '<link rel="alternate" hreflang="ru" href="' + path('ru', tour?.slug) + '">' +
    '<link rel="alternate" hreflang="x-default" href="' + path('kz', tour?.slug) + '">' +
    '<link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/landing.css">' + (tour ? '' :
      '<link rel="preload" href="/media/thailand-poster.webp" as="image">') +
    '<script src="/site.js" defer></script></head>' +
    '<body class="' + (tour ? 'tour-page' : 'home-page') + '"><a class="skip" href="#main">' + t.skip + '</a>' +
    header(language, tour) + (tour ? tourPage(tour, language) : home(language)) + footer(language, tour) + '</body></html>\n';
}

for (const language of ['ru', 'kz']) {
  for (const tour of [undefined, ...tours]) {
    const directory = new URL('.' + path(language, tour?.slug), output);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), document(language, tour), 'utf8');
  }
}
for (const tour of [undefined, ...tours]) {
  const destination = path('kz', tour?.slug);
  const directory = new URL('./kz' + destination, output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), '<!doctype html><html lang="kk"><meta charset="utf-8">' +
    '<meta http-equiv="refresh" content="0;url=' + destination + '"><title>Sen &amp; Men</title><a href="' + destination + '">Сайтқа өту</a></html>\n');
}
await cp(publicDir, output, { recursive: true });
console.log('Built 8 static pages and 4 legacy redirects in dist/.');
