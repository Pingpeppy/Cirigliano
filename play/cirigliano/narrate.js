// Spoken narration for A walk through Cirigliano.
// Each story card has a Play / Pause button; Robert reads a story, from audio/en or audio/it, only when it is
// pressed. Walking on lets him finish his paragraph; closing or folding the story, or Sound off, stops him.
// The opening flight is always read, and paces itself to the clips. The music drops while he speaks, and the
// paragraph being read lights up. If audio/narration.json is missing, nothing is added.
import {SIGHTS} from './story.js';

const $ = id => document.getElementById(id);
const WORDS = {
  en: {play: 'Listen to this story', pause: 'Pause the narration'},
  it: {play: 'Ascolta questa storia', pause: 'Metti in pausa la voce'}
};
const FLIGHT_VOICE = true;        // false leaves the opening flight silent, at its own 21 second pace
const lang = () => (document.documentElement.lang || 'en').slice(0, 2) === 'it' ? 'it' : 'en';
const w = k => WORDS[lang()][k];
const soundOn = () => $('snd')?.getAttribute('aria-pressed') !== 'false';
const duck = v => { try { window.__cirDuck?.(v) } catch {} };

let clips = null;                 // narration.json .clips
const el = new Audio();           // one element, reused, so phones allow later plays
el.preload = 'auto';
let queue = [], playingId = null, token = 0, unlocked = false, flightWait = null;
let paused = false, held = null;  // held: the next clip, waiting for Play after a pause between paragraphs
const opened = new Set();         // stories already opened by themselves once

// A moment of silence played on the first tap or key, which lets phones play the clips later.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const unlock = () => {
  if (unlocked) return; unlocked = true;
  if (playingId) return;
  el.src = SILENT; el.play().then(() => { if (!playingId) el.pause() }).catch(() => {});
};
addEventListener('pointerdown', unlock, {capture: true, once: true});
addEventListener('keydown', unlock, {capture: true, once: true});

function mark(i) {
  const ps = [...($('tell')?.children || [])].filter(p => p.tagName === 'P' && !p.classList.contains('src') && !p.classList.contains('now'));
  ps.forEach((p, j) => p.classList.toggle('reading', j === i));
}

// Fades the voice over a tenth of a second, so stopping mid-word does not click.
let fading = null;
function hush() {
  if (fading || el.paused) return fading || Promise.resolve();
  const t0 = performance.now();
  return fading = new Promise(done => {
    const step = () => {
      const k = (performance.now() - t0) / 100;
      if (k < 1 && !document.hidden) { el.volume = 1 - k; setTimeout(step, 10); return }
      el.pause(); el.volume = 1; fading = null; done();
    };
    step();
  });
}
function halt() {                 // stop the voice but leave the music low, for when another clip follows
  token++; queue = []; flightWait = null; playingId = null; paused = false; held = null;
  mark(-1); return hush();
}
function stop() { halt(); duck(false); paintButton() }

// The browser can pause the voice by itself: an overloaded computer, a media key, headphones unplugged.
// The flight picks its line up again; a story shows Play, so the listener decides.
let tries = 0, triedFor = -1;
el.addEventListener('pause', () => {
  if (!el.paused || el.ended || !playingId || paused) return;
  if (playingId !== 'flight') { paused = true; duck(false); paintButton(); return }
  if (triedFor !== token) { triedFor = token; tries = 0 }
  if (++tries > 5) { stop(); return }
  const my = token;
  setTimeout(() => { if (my === token && el.paused && !el.ended) el.play().catch(() => { if (my === token) stop() }) }, 150);
});

// Plays the clips of one story (or one flight line) in order. Clip 0 of a story is its title.
function play(id, from = 0, only = -1) {
  if (!clips || !soundOn()) return;
  const files = clips[lang()]?.[id];
  if (!files?.length) return;
  const quiet = halt();
  const my = token, l = lang();
  playingId = id;
  queue = files.map((f, i) => [i, `audio/${l}/${f}`]).filter(([i]) => i >= from && (only < 0 || i === only));
  duck(true); paintButton();
  const next = () => {
    if (my !== token) return;
    if (paused) { held = next; return }
    if (id !== 'flight' && storyId() !== id) queue = [];      // walked on: that paragraph was the last
    const item = queue.shift();
    if (!item) {
      if (id === 'flight' && flightWait !== null) { const n = flightWait; flightWait = null; play('flight', n, n); return }
      playingId = null; mark(-1); paintButton();
      if (id !== 'flight' || only === files.length - 1) duck(false);   // between flight lines the music stays low
      return
    }
    const [i, src] = item;
    el.src = src;
    el.onended = () => setTimeout(next, i === 0 ? 350 : 500);
    el.onerror = () => next();
    mark(id === 'flight' ? -1 : i - 1);
    el.play().catch(() => { if (my === token) stop() });
    if (queue[0]) fetch(queue[0][1]).catch(() => {});      // have the next paragraph ready
  };
  quiet.then(next);
}

// The card's Play button: starts this story, or pauses and resumes it.
function toggle() {
  const id = storyId(); if (!id) return;
  unlock();
  if (playingId !== id) { play(id); if (!$('card').classList.contains('open')) $('more').click(); return }
  paused = !paused; duck(!paused); paintButton();
  if (paused) hush();
  else hush().then(() => { if (paused || playingId !== id) return; const h = held; held = null; if (h) h(); else el.play().catch(() => stop()) });
}

// Which story the card shows: from the walk itself, or else by its title.
const TITLES = {};
function storyId() {
  const c = window.__walk?.cur?.();
  if (typeof c === 'number') return c < 0 ? null : c > 99 ? SIGHTS[c - 100]?.id : `stop${c + 1}`;
  const t = ($('what')?.textContent || '').trim().toLowerCase();
  return TITLES[t] || null;
}

// Play / Pause in the story card.
let btn;
const ICON = {play: '<path d="M5 2.6v12.8L15.4 9z"/>', pause: '<path d="M4 3h3.6v12H4zM10.4 3H14v12h-3.6z"/>'};
function paintButton() {
  if (btn) {
    const k = playingId && playingId === storyId() && !paused ? 'pause' : 'play';
    btn.hidden = !soundOn();
    if (btn.dataset.k !== k) { btn.dataset.k = k; btn.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true">${ICON[k]}</svg>` }
    btn.setAttribute('aria-label', w(k)); btn.title = w(k);
  }
}
function build() {
  if ($('more') && !$('listen')) {
    btn = document.createElement('button');
    btn.id = 'listen'; btn.type = 'button'; btn.onclick = toggle;
    $('more').before(btn);
  }
  const css = document.createElement('style');
  css.textContent = '#listen{width:44px;height:44px;min-height:0;padding:0;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--gold);color:var(--deep)}#listen[hidden]{display:none}#listen svg{width:18px;height:18px;fill:currentColor}' +
    '#tell p.reading{color:var(--ink);text-shadow:0 0 18px rgba(230,179,90,.45)}' +
    '@media(prefers-reduced-motion:no-preference){#tell p{transition:color .4s,text-shadow .4s}}' +
    '@media(max-width:560px){#top .ghost{padding:8px 12px}}' +
    '@media(max-width:430px){body #top{gap:5px;left:8px;right:8px}body #top .ghost{padding:6px 8px;font-size:14px;line-height:1.15}html[lang=it] #card header{flex-wrap:wrap;justify-content:flex-end}html[lang=it] #card hgroup{flex:1 0 100%}}' +
    '@media(max-width:340px){body #card header{flex-wrap:wrap;justify-content:flex-end}body #card hgroup{flex:1 0 100%}}';
  document.head.append(css);
  paintButton();
}
function paintWords() { paintButton() }

// Watch the card, the flight line, the Sound button and the language.
let last = null, wasOpen = false;
function cardChanged() {
  const card = $('card'), id = storyId(), on = card.classList.contains('on');
  let open = on && card.classList.contains('open');
  if (id !== last) {                                       // reached a story, or walked away from one
    if (paused && playingId !== id) stop();
    if (id && on && !opened.has(id)) { opened.add(id); if (!open) { $('more').click(); open = true } }
  } else if (id && (!on || wasOpen && !open)) {            // closed or folded by hand
    if (playingId === id) stop();
  }
  last = id; wasOpen = open;
  paintButton();
}
function sayChanged() {
  const say = $('say');
  if (FLIGHT_VOICE && !window.__walk?.flight && flying) { flying = false; if (!playingId || playingId === 'flight') stop(); return }   // skipped or landed
  if (!FLIGHT_VOICE || !say?.classList.contains('on') || !soundOn()) return;
  let n = window.__walk?.flight?.line;
  if (typeof n !== 'number' || n < 0) n = FLIGHT[lang()].indexOf(say.textContent.trim());
  if (n < 0) return;
  // a line still being spoken finishes first; the next one waits for it
  if (playingId === 'flight' && n === flightLine) return;
  flying = true; flightLine = n;
  if (playingId === 'flight' && !el.paused && !el.ended) { flightWait = n; return }
  play('flight', n, n);
}
const FLIGHT = {en: [], it: []};
let flying = false, flightLine = -1, seconds = null;
// flight.js paces itself by these: clip lengths for the chosen language, and whether a line is still being spoken
window.__cirVoice = {
  lengths: () => FLIGHT_VOICE && clips && soundOn() && seconds?.[lang()] || null,
  busy: () => playingId === 'flight' && !el.ended
};

async function init() {
  try {
    const r = await fetch('audio/narration.json', {cache: 'no-cache'});
    if (!r.ok) return;
    const j = await r.json(); clips = j.clips; seconds = j.flightSeconds;
  } catch { return }
  try {
    const t = await (await fetch('audio/titles.json')).json();
    for (const s of t.stories) {
      for (const l of ['en', 'it']) {
        if (s.id === 'flight') FLIGHT[l] = s[l];
        else TITLES[(s[l][0] || '').trim().toLowerCase()] = s.id;
      }
    }
  } catch {}
  build();
  const mo = (el_, fn, opts) => el_ && new MutationObserver(fn).observe(el_, opts);
  mo($('card'), cardChanged, {attributes: true, attributeFilter: ['class']});   // on, and open (Read)
  mo($('what'), cardChanged, {childList: true, characterData: true, subtree: true});
  mo($('say'), sayChanged, {attributes: true, childList: true, characterData: true, subtree: true});
  mo($('snd'), () => { if (!soundOn()) stop(); paintButton() }, {attributes: true, attributeFilter: ['aria-pressed']});
  document.addEventListener('langchange', () => {
    const id = playingId && playingId === storyId() && !paused ? playingId : null;
    stop(); flightLine = -1; paintWords(); if (id) play(id);      // in the flight, flight.js shows the line again
  });
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() });
}
init();
