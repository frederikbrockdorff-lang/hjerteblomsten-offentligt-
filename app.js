'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = window.Native || null;          // findes kun i Android-appen
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

function toast(text, action) {
  const t = $('#toast');
  t.textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.className = 'toast__act'; b.textContent = action.label;
    b.addEventListener('click', e => { e.stopPropagation(); t.classList.remove('is-on'); action.fn(); });
    t.append(b);
  }
  // Skal kunne ses oven på et åbent ark
  const dlg = $('#sheet');
  (dlg.open ? dlg : document.body).append(t);
  void t.offsetWidth;
  t.classList.add('is-on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('is-on'), action ? 8000 : 6000);
}
$('#toast').addEventListener('click', () => $('#toast').classList.remove('is-on'));

/* ---------- Mor-point og titler ---------- */
const game = Object.assign({ points: 0, done: {}, call: 'begge' }, store.get('hb-game', {}));
const saveGame = () => store.set('hb-game', game);
const level = () => LEVELS.filter(l => game.points >= l.at).length - 1;
const dayKey = every => { const d = new Date(); return every === 'once' ? 'x' : every === 'year' ? d.getFullYear() : `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/* Giver mor-point for en god gerning. Samme gerning tæller kun én gang pr. dag, år eller brochure, så point ikke kan malkes */
function earn(key, id) {
  const d = DEEDS[key], slot = key + (id ? ':' + id : ''), now = String(dayKey(d.every));
  if (game.done[slot] === now) return { points: 0 };
  const before = level();
  game.done[slot] = now; game.points += d.points; saveGame();
  return { points: d.points, up: level() > before };
}
const isDone = key => Object.entries(game.done).some(([k, v]) => k.split(':')[0] === key && v === String(dayKey(DEEDS[key].every)));

/* ---------- Smækkysset ----------
   KLASK! Et kys lige i ansigtet med et budskab, hver gang der er gjort noget godt. Kys og stemme er færdige lydfiler. */
let duck = () => {};                      // skruer ned for slageren, mens der tales (sættes i music)
const kiss = (() => {
  const box = $('#smack'), audio = new Audio(), BANG = ['SMÆK!', 'KLASK!', 'KYS!', 'MØSSER!', 'SLASK!', 'MUSSER!', 'PUSSER!', 'MUMSE!', 'PUTTENUTTE!'];
  let on = store.get('hb-voice', true), said = store.get('hb-said', []), waiting = null, after = null, timer, bang = 0;
  audio.preload = 'auto';
  const hideIn = ms => { clearTimeout(timer); timer = setTimeout(hide, ms); };
  function hide() {
    audio.pause(); duck(false); clearTimeout(timer);
    box.classList.remove('is-on');
    if (after) { const f = after; after = null; f(); }
  }
  audio.addEventListener('ended', () => { duck(false); hideIn(box.classList.contains('is-level') ? 4500 : 1400); });
  audio.addEventListener('error', () => hideIn(3500));
  /* Vælger et budskab, der ikke har været fremme for nylig */
  const pick = who => {
    const keys = who === 'far' ? ['far'] : ['mor', ...(game.call === 'begge' ? ['dreng', 'pige'] : game.call === 'ingen' ? [] : [game.call])];
    const all = keys.flatMap(k => PRAISE[k].map((_, i) => `${k}-${i}`));
    const fresh = all.filter(n => !said.slice(-Math.floor(all.length * .7)).includes(n));
    const name = fresh[Math.floor(Math.random() * fresh.length)];
    said = [...said, name].slice(-60); store.set('hb-said', said);
    return name;
  };
  const line = name => { const [k, i] = name.split('-'); return PRAISE[k][i]; };
  function show({ name, key, id, note, then }) {
    const got = earn(key, id), lv = level(), up = LEVELS[lv + 1];
    if (got.up) name = `titel-${lv - 1}`;
    audio.src = `lyd/${name}.mp3`;
    const dlg = $('#sheet');
    (dlg.open ? dlg : document.body).append(box);
    box.classList.toggle('is-level', !!got.up);
    $('#finaleTitle').textContent = LEVELS[lv].name;
    $$('.regn', box).forEach(r => r.remove());
    if (got.up && !calm.matches) for (let i = 0; i < 18; i++) {      // roserne regner én gang
      const r = document.createElement('i'); r.className = 'regn';
      r.style.cssText = `left:${i * 37 % 95}%;animation-delay:${(.5 + i % 9 * .16).toFixed(2)}s;color:${['#ff5c8a', '#ffe58a', '#fff', '#e8002f'][i % 4]}`;
      r.innerHTML = '<svg><use href="#rose"/></svg>'; box.append(r);
    }
    box.style.setProperty('--tilt', (Math.random() * 12 - 6).toFixed(1) + 'deg');
    bang = (bang + 1 + Math.floor(Math.random() * (BANG.length - 1))) % BANG.length;     // aldrig det samme to gange i træk
    $('#smackBang').textContent = BANG[bang];
    $('#smackText').textContent = line(name);
    $('#smackNote').textContent = note || ''; $('#smackNote').hidden = !note;
    $('#smackPoints').textContent = got.points ? `+${got.points} mor-point` : `${game.points} mor-point`;
    $('#smackNext').textContent = up ? `${up.at - game.points} til ${up.name}` : 'Højeste titel!';
    $('#smackBar').style.width = barWidth();
    paintGame(); after = then || null;
    void box.offsetWidth; box.classList.add('is-on');
    if (!calm.matches && navigator.vibrate) navigator.vibrate(60);
    hideIn(on ? 12000 : 3500);            // 12 s kun, hvis lyden aldrig melder sig færdig
    if (on) audio.play().then(() => duck(true)).catch(() => hideIn(3500));
  }
  /* away: brugeren sendes ud af appen, så kysset venter, til de er tilbage (eller hvis de aldrig forlod den) */
  function give(key, { who = 'mor', id, note, away, then } = {}) {
    const next = { name: pick(who), key, id, note, then };
    hide();
    audio.src = `lyd/${next.name}.mp3`; if (on) audio.load();
    if (!away) { waiting = null; return show(next); }
    waiting = next;
    setTimeout(back, 1200);
  }
  function back() {
    if (document.hidden || !waiting) return;
    const next = waiting; waiting = null; show(next);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else setTimeout(back, 500); });
  box.addEventListener('click', e => { e.stopPropagation(); hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('is-on')) { e.preventDefault(); hide(); } }, true);
  const paint = () => { $('#voice').textContent = on ? 'Slå stemmen fra' : 'Slå stemmen til'; };
  $('#voice').addEventListener('click', () => { on = !on; store.set('hb-voice', on); paint(); });
  paint();
  return { give, box, hide, get open() { return box.classList.contains('is-on'); } };
})();

const barWidth = () => {
  const a = LEVELS[level()], b = LEVELS[level() + 1];
  return b ? Math.max(6, Math.round((game.points - a.at) / (b.at - a.at) * 100)) + '%' : '100%';
};
function paintGame() {
  const lv = level(), up = LEVELS[lv + 1];
  $('#gameTitle').textContent = LEVELS[lv].name;
  $('#gamePoints').textContent = `${game.points} mor-point` + (up ? ` · ${up.at - game.points} til ${up.name}` : ' · højeste titel!');
  $('#gameBar').style.width = barWidth();
  $('#gameSteps').innerHTML = LEVELS.map((l, i) => `<li class="${i <= lv ? 'is-won' : ''}"><svg aria-hidden="true"><use href="#rose"/></svg><span class="sr">${l.name}${i <= lv ? ', opnået' : ''}</span></li>`).join('');
  const row = ([k, d]) => { const ok = isDone(k);
    return `<li><button class="deed${ok ? ' is-done' : ''}" data-deed="${k}"${d.day && ok ? ' disabled' : ''}><i aria-hidden="true">${ok ? '♥' : ''}</i><span>${d.text}</span><b>${ok ? '✓<span class="sr"> Gjort</span>' : '+' + d.points}</b></button></li>`; };
  const all = Object.entries(DEEDS);
  $('#deedsDay').innerHTML = all.filter(([, d]) => d.day).map(row).join('');
  $('#deedsApp').innerHTML = all.filter(([, d]) => !d.day && !d.hidden).map(row).join('');
  $$('[data-call]').forEach(b => b.setAttribute('aria-pressed', b.dataset.call === game.call));
}
function gameCard() {
  $('#game').addEventListener('click', e => {
    const d = e.target.closest('[data-deed]'), c = e.target.closest('[data-call]');
    if (c) { game.call = c.dataset.call; saveGame(); paintGame(); }
    if (!d) return;
    const k = d.dataset.deed;
    if (DEEDS[k].day) return kiss.give(k);
    if (k === 'fod') $('#fodCard').open = true;
    const goal = { tale: '#morCard', like: '#morCard', fod: '#fodCard', sms: '#smsCard', husk: '#formTitle', kalender: '#active', vink: '#hintSend' }[k];
    location.hash = DEEDS[k].tab;
    if (goal) $(k === 'kalender' && !Object.keys(DAYS).some(t => Rem.all()[t]) ? '#formTitle' : goal).scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  paintGame();
}

/* Rystende fingre: ignorér et ekstra tryk på samme knap lige efter det første */
let lastTap = { el: null, t: 0 };
document.addEventListener('click', e => {
  const el = e.target.closest('[data-fav], [data-sheetfav], #jukebox, [data-off], [data-quick], [data-song]');
  if (!el) return;
  const key = el.id || el.dataset.fav || el.dataset.sheetfav || el.dataset.off || el.dataset.quick || el.dataset.song;
  const now = Date.now();
  if (lastTap.el === key && now - lastTap.t < 700) { e.stopPropagation(); e.preventDefault(); return; }
  lastTap = { el: key, t: now };
}, true);

/* ---------- Klik videre (grundlag for afregning pr. klik) ---------- */
let clicks = store.get('hb-clicks', {});
function count(id, kind) {
  clicks[id] = clicks[id] || { open: 0, out: 0 };
  clicks[id][kind]++;
  store.set('hb-clicks', clicks);
}
function go(url) { window.open(url, '_blank', 'noopener'); }

/* ---------- Datoer ---------- */
function morsDag(year) {            // 2. søndag i maj
  const first = new Date(year, 4, 1);
  return new Date(year, 4, 1 + ((7 - first.getDay()) % 7) + 7);
}
const farsDag = year => new Date(year, 5, 5);   // 5. juni
function next(fn) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = fn(today.getFullYear());
  return d >= today ? d : fn(today.getFullYear() + 1);
}
const DAYS = {
  mor: { title: 'Mors dag', fn: morsDag, rrule: 'FREQ=YEARLY;BYMONTH=5;BYDAY=2SU', who: 'mor', ask: 'Hvad kalder du hende?', ph: 'fx Mutti' },
  far: { title: 'Fars dag', fn: farsDag, rrule: 'FREQ=YEARLY', who: 'far', ask: 'Hvad kalder du ham?', ph: 'fx Farmand' },
};
/* Mors fødselsdag gemmes sammen med påmindelserne som «fod». 29. februar fejres den 28. i almindelige år */
const birthday = r => ({ title: 'Mors fødselsdag', fn: y => new Date(y, r.m - 1, Math.min(r.d, new Date(y, r.m, 0).getDate())),
  rrule: r.m === 2 && r.d === 29 ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'FREQ=YEARLY' });
const longDate = d => d.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const daysTo = d => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d - t) / 864e5); };
const LEADS = { 7: 'en uge før', 3: 'tre dage før', 1: 'dagen før', 0: 'om morgenen på dagen' };

/* ---------- Faner ---------- */
const TABS = ['husk', 'blomster', 'vers', 'oplev'];
function showTab(name, focus) {
  if (!TABS.includes(name)) name = 'husk';
  $$('.view').forEach(v => { v.hidden = v.dataset.view !== name; });
  $$('.tabs a').forEach(a => a.dataset.tab === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.scrollTo(0, 0);
  if (focus) { const h = $(`#v-${name} h2`); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
const currentTab = () => (location.hash.slice(1) || 'husk');
window.addEventListener('hashchange', () => { closeSheet(); showTab(currentTab(), true); });

/* ---------- Ark fra bunden ---------- */
let opener = null;
function openSheet(html, style = '') {
  const dlg = $('#sheet');
  if (!dlg.open) opener = document.activeElement;
  const t = $('#toast');
  document.body.append(t, kiss.box);   // må ikke forsvinde, når arket tegnes om
  dlg.setAttribute('style', style);
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.append(t, kiss.box);
  document.body.classList.add('locked');
  const h = $('#sheetTitle'); if (h) { h.tabIndex = -1; h.focus(); }
  dlg.scrollTop = 0;
}
function closeSheet() { const dlg = $('#sheet'); if (dlg.open) dlg.close(); }
$('#sheet').addEventListener('close', () => {
  document.body.append($('#toast'), kiss.box);
  document.body.classList.remove('locked');
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  opener = null;
});
$('#sheet').addEventListener('click', e => {
  if (e.target === e.currentTarget || e.target.closest('[data-close]')) closeSheet();
});
const closeBtn = '<button class="btn btn--ghost btn--wide" data-close>Luk</button>';
const sheetTop = (title, over = '') => `<div class="sheet__top"><button class="x" data-close aria-label="Luk">×</button>
  ${over ? `<span class="bro__cat">${over}</span>` : ''}<h3 id="sheetTitle">${title}</h3></div>`;

/* Androids tilbage-knap: luk ark, ellers til forsiden, ellers luk appen */
window.appBack = () => {
  if (kiss.open) { kiss.hide(); return true; }
  if ($('#sheet').open) { closeSheet(); return true; }
  if (currentTab() !== 'husk') { location.hash = '#husk'; return true; }
  return false;
};

/* ---------- Pynt ---------- */
function petals() {
  const box = $('.petals');
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('i');
    if (i % 2) p.className = 'feather';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
    p.style.animationDuration = 9 + Math.random() * 12 + 's';
    p.style.animationDelay = -Math.random() * 20 + 's';
    p.style.scale = .6 + Math.random() * .9;
    box.append(p);
  }
  for (let i = 0; i < 9; i++) {
    const h = document.createElement('i');
    h.className = 'up';
    h.style.left = Math.random() * 96 + 'vw';
    h.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
    h.style.animationDuration = 11 + Math.random() * 10 + 's';
    h.style.animationDelay = -Math.random() * 20 + 's';
    box.append(h);
  }
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('i');
    s.className = 'star';
    s.style.left = Math.random() * 96 + 'vw';
    s.style.top = Math.random() * 96 + 'vh';
    s.style.animationDelay = -Math.random() * 2.4 + 's';
    box.append(s);
  }
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function burst(x, y) {
  if (calm.matches) return;
  for (let i = 0; i < 7; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'pop'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<use href="#${i % 3 ? 'heart' : 'lips'}"/>`;
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 50;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--px', Math.cos(a) * r + 'px'); s.style.setProperty('--py', Math.sin(a) * r - 30 + 'px');
    document.body.append(s);
    setTimeout(() => s.remove(), 850);
  }
}
document.addEventListener('click', e => { if (e.target.closest('.btn, .chip, .bro__fav, .idea, .shop')) burst(e.clientX, e.clientY); });

/* Scenen: mor-hjertets kram, fjerboa på kortene, og tæppet går op én gang */
function stage() {
  $$('.view').forEach(v => { const c = $('.card:not(#install)', v); c.classList.add('card--star'); const b = document.createElement('div'); b.className = 'boa'; b.setAttribute('aria-hidden', 'true'); c.prepend(b); });
  const st = $('#stage');
  overflow();
  // Hjerterne holder pause, når de ikke er på skærmen
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-away', !e.isIntersecting))).observe(st);
  if (currentTab() === 'husk' && !calm.matches) {
    st.classList.add('is-opening');
    setTimeout(() => st.classList.remove('is-opening'), 1900);
  }
}

/* Kærligheden løber over: mor-hjertet krammer sine hjertebørn, og den lyserøde sovs vælder ud over det hele */
function overflow() {
  // Lysekronen er to grene af hjerteblomst (løjtnantshjerte), der vokser ud af diskokuglen
  const drop = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="20" r="21" fill="#ffe58a" opacity=".28"/><path d="M0 0V8" stroke="#2f8f3e" stroke-width="2"/><path d="M0 34C-4 28-16 26-16 15-16 7-7 5 0 11 7 5 16 7 16 15 16 26 4 28 0 34z" fill="#ff4f9a" stroke="#fff" stroke-width="1.500"/><path d="M0 28c5 7 4 15 0 17-4-2-5-10 0-17z" fill="#fff" stroke="#ffb3d1"/><path d="M-10 15q1-5 5-4" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`;
  const gren = `<path d="M170 22C130-8 60-2 14 40" fill="none" stroke="#b8780a" stroke-width="5" stroke-linecap="round"/><path d="M170 21C130-9 60-3 14 39" fill="none" stroke="#ffe58a" stroke-width="2.500" stroke-linecap="round"/>
    <use href="#leaf" x="112" y="-6" width="20" height="20" color="#3da34d"/><use href="#leaf" x="60" y="-6" width="20" height="20" color="#2f8f3e"/>${drop(126, 5, 1.05)}${drop(92, 5, .95)}${drop(60, 13, .82)}${drop(33, 26, .68)}${drop(14, 40, .52)}`;
  $('#crown').innerHTML = `${gren}<g transform="translate(340 0) scale(-1 1)">${gren}</g>`;

  const HEART = 'M50 90C10 62 4 40 4 28 4 14 15 6 27 6c9 0 18 5 23 14C55 11 64 6 73 6c12 0 23 8 23 22 0 12-6 34-46 62z';
  const barn = (x, y, s, r, fill, extra) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-50 -50)"><g class="pump pump--barn"><path d="${HEART}" fill="${fill}" stroke="#7a0030" stroke-width="2.500"/><path d="M14 30c0-9 6-14 13-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    <path d="M27 40q6 7 12 0M61 40q6 7 12 0" fill="none" stroke="#4a0a2a" stroke-width="3.500" stroke-linecap="round"/><circle cx="24" cy="51" r="6" fill="#fff" opacity=".5"/><circle cx="76" cy="51" r="6" fill="#fff" opacity=".5"/><path d="M40 51q10 12 20 0z" fill="#7a0030" stroke="#7a0030" stroke-width="2" stroke-linejoin="round"/>${extra}</g></g>`;
  // Armen går bag om barnet, og hånden holder foran
  const side = (flip, inner) => `<g transform="${flip ? 'translate(390 0) scale(-1 1)' : ''}">${inner}</g>`;
  const ARM = 'M140 112C96 104 34 118 32 168 31 200 52 214 76 216', arm = `<path d="${ARM}" fill="none" stroke="#7a0030" stroke-width="29" stroke-linecap="round"/><path d="${ARM}" fill="none" stroke="#f3144f" stroke-width="24" stroke-linecap="round"/><path d="M112 103C74 104 40 120 30 154" fill="none" stroke="#ff8fae" stroke-width="5" stroke-linecap="round"/>`;
  const haand = `<g transform="translate(66 206) rotate(24)"><path d="M-22-12C-10-20 14-18 20-9 26-10 28-3 22 0 27 3 24 9 18 9 14 16-12 16-22 11z" fill="#f3144f" stroke="#7a0030" stroke-width="2.500" stroke-linejoin="round"/><path d="M8-8q7-1 12 0M8 2h13" stroke="#7a0030" stroke-width="2" stroke-linecap="round"/><path d="M-12-10q8-4 16-3" stroke="#ff8fae" stroke-width="4" stroke-linecap="round" fill="none"/></g>`;
  const boble = [[30, 238, 9], [70, 262, 6], [140, 250, 7], [262, 258, 9], [322, 240, 7], [362, 264, 10], [204, 268, 6]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) scale(${r / 50}) translate(-50 -50)"><path class="boble" style="--i:${i}" d="${HEART}" fill="#fff" opacity=".6"/></g>`).join('');
  const op = [[195, 26], [120, 60], [272, 56], [92, 96], [300, 100]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(.24) translate(-50 -50)"><path class="svaev" style="--i:${i}" d="${HEART}" fill="${i % 2 ? '#ffc4dc' : '#ff4f9a'}" stroke="#fff" stroke-width="5"/></g>`).join('');
  $('#love').innerHTML = `<svg viewBox="0 0 390 290"><defs><radialGradient id="mh" cx="38%" cy="28%" r="80%"><stop stop-color="#ff7a98"/><stop offset=".45" stop-color="#f3144f"/><stop offset="1" stop-color="#a80036"/></radialGradient>
      <radialGradient id="glorie"><stop offset=".45" stop-color="#ffd9ea" stop-opacity=".75"/><stop offset="1" stop-color="#ff8fc4" stop-opacity="0"/></radialGradient><linearGradient id="sovs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff9ccc"/><stop offset=".45" stop-color="#ff3d9a"/><stop offset="1" stop-color="#ff74b7"/></linearGradient></defs>
    <circle class="aura" cx="195" cy="112" r="150" fill="url(#glorie)"/>${op}
    <path d="M0 214C34 196 62 210 84 200 104 190 96 120 112 92 124 72 144 82 144 104H246C246 82 266 72 278 92 294 120 286 190 306 200 328 210 356 196 390 214V290H0z" fill="url(#sovs)"/>
    <path d="M110 114C104 146 108 176 96 198M281 118C286 146 283 172 292 192M14 218Q44 206 70 212M320 210Q350 204 376 216" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    ${side(0, arm)}${side(1, arm)}
    <g transform="translate(195 112) scale(1.820) translate(-50 -50)"><g class="pump"><path d="${HEART}" fill="url(#mh)" stroke="#7a0030" stroke-width="2"/><path d="M11 34C9 20 17 12 27 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M67 12c6-1 11 0 15 4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <path d="M26 35q7 7 14 0M60 35q7 7 14 0M26 36l-4 2M29 39l-3 3M74 36l4 2M71 39l3 3" fill="none" stroke="#4a0a2a" stroke-width="2.200" stroke-linecap="round"/><path d="M26 26q6-5 13-2M61 24q7-3 13 2" fill="none" stroke="#7a0030" stroke-width="1.800" stroke-linecap="round"/><circle cx="24" cy="46" r="6" fill="#ffc4dc" opacity=".6"/><circle cx="76" cy="46" r="6" fill="#ffc4dc" opacity=".6"/>
      <path d="M36 48q14 16 28 0q-14 4-28 0z" fill="#fff" stroke="#7a0030" stroke-width="2" stroke-linejoin="round"/><path d="M26 71Q50 88 74 71" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray=".1 6" stroke-linecap="round"/><g transform="translate(69 -4) rotate(14)"><use href="#rose" width="22" height="22" color="#ff8fc0"/></g></g></g>
    ${barn(90, 172, .84, -10, '#ff5cab', '<g transform="translate(58 14) rotate(20) scale(.24)" color="#c2003f"><use href="#lips" width="100" height="100"/></g>')}${barn(300, 172, .84, 10, '#ff8a4f', '<g transform="translate(18 14) rotate(-20) scale(.24)" color="#c2003f"><use href="#lips" width="100" height="100"/></g>')}
    ${side(0, haand)}${side(1, haand)}
    <path d="M0 232C30 216 60 236 98 226 140 214 160 236 198 230 240 222 262 238 300 226 338 216 362 234 390 226V292H0z" fill="url(#sovs)"/><path d="M12 236Q40 226 66 235M150 232Q172 238 196 236M314 230Q340 224 364 234" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>${boble}</svg>`;

  // Finalen: showtrappe, blomstervifter og et kronet hjerte
  const fan = [-75, -45, -15, 15, 45, 75].map((r, i) => `<g transform="translate(180 176) rotate(${r})"><g class="vifte" style="--i:${i}">${[-18, -9, 0, 9, 18].map((q, j) => `<path d="M0 0C-17-50-17-126 0-162 17-126 17-50 0 0z" fill="${j % 2 ? '#ffc4dc' : '#ff5cab'}" stroke="#e4006d" transform="rotate(${q})"/>`).join('')}</g></g>`).join('');
  const step = [0, 1, 2, 3, 4].map(i => { const w = 62 + i * 29, y = 232 + i * 19; return `<path d="M${180 - w} ${y}h${w * 2}v19H${180 - w}z" fill="${i % 2 ? '#e4006d' : '#c2005c'}"/><path d="M${180 - w - 4} ${y}h${w * 2 + 8}v6H${180 - w - 4}z" fill="#fff0c4" stroke="#d9a520"/><path d="M${180 - w + 6} ${y + 12.5}h${w * 2 - 12}" stroke="#ffe58a" stroke-width="5" stroke-dasharray=".1 13" stroke-linecap="round"/>`; }).join('');
  $('#finale').innerHTML = `${fan}${step}<g class="medalje"><path d="M180 262C86 196 74 148 84 118 96 84 150 78 180 122 210 78 264 84 276 118 286 148 274 196 180 262z" fill="#e8002f" stroke="#f5c842" stroke-width="9"/><path d="M180 262C86 196 74 148 84 118 96 84 150 78 180 122 210 78 264 84 276 118 286 148 274 196 180 262z" fill="none" stroke="#fff6d8" stroke-width="2.500" stroke-dasharray=".1 9" stroke-linecap="round"/>
    <path d="M104 180c-4 26 0 50 6 62 8 10 14 0 12-14M250 188c6 30 0 62-4 80-8 12-16 2-14-12zM168 246c-4 28-2 44 2 54 6 8 12 0 12-12z" fill="#ff3d9a"/>
    <path d="M140 84l-12-46 30 20 22-36 22 36 30-20-12 46z" fill="#f5c842" stroke="#b8780a" stroke-width="2.500" stroke-linejoin="round"/><path d="M138 84h84v11h-84z" fill="#ffe58a" stroke="#b8780a" stroke-width="2"/><g fill="#e4006d"><circle cx="128" cy="36" r="6"/><circle cx="180" cy="20" r="7"/><circle cx="232" cy="36" r="6"/></g><path d="M158 72l22-6 22 6" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray=".1 9" stroke-linecap="round"/></g>`;
}

function garland() {
  const pt = t => [200 + 11.2 * 16 * Math.sin(t) ** 3,
    172 - 11.2 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  const n = 34, reds = ['#e8002f', '#ff2f6d', '#c2003f', '#ff5c8a'];
  let path = '', leaves = '', roses = '';
  for (let i = 0; i <= 120; i++) { const [x, y] = pt(i / 120 * Math.PI * 2); path += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  for (let i = 0; i < n; i++) {
    const [x, y] = pt(i / n * Math.PI * 2 + .09), s = i % 2 ? 46 : 58;
    leaves += `<use href="#leaf" x="${x - 20}" y="${y - 20}" width="40" height="40" color="#2f8f3e" transform="rotate(${i * 67} ${x} ${y}) translate(22 0)"/>`;
    roses += `<use href="#rose" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" color="${reds[i % reds.length]}"/>`;
  }
  $('#garland').innerHTML = `<defs><radialGradient id="hg" cx="50%" cy="35%"><stop offset="0" stop-color="#ff6fae"/><stop offset="1" stop-color="#c2003f"/></radialGradient></defs>
    <path d="${path}Z" fill="url(#hg)" stroke="#ffe58a" stroke-width="5"/>${leaves}${roses}`;
}

/* ---------- Påmindelser ---------- */
const Rem = {
  all() { if (N) { try { return JSON.parse(N.getReminders()); } catch { return {}; } } return store.get('hb-rem', {}); },
  set(type, name, lead) {
    if (N) return N.setReminder(type, name, lead);
    const a = this.all(); a[type] = { name, lead }; store.set('hb-rem', a);
  },
  remove(type) {
    if (N) return N.removeReminder(type);
    const a = this.all(); delete a[type]; store.set('hb-rem', a);
  },
};

let editing = null;
function renderHome() {
  const rems = Rem.all();
  $('#countdowns').innerHTML = Object.entries(DAYS).map(([k, d]) => {
    const date = next(d.fn), n = daysTo(date);
    const label = n === 0 ? 'I dag!' : n === 1 ? 'I morgen!' : `${n} dage`;
    return `<button class="cd${rems[k] ? ' is-set' : ''}" data-quick="${k}"><span class="cd__in"><h3>${d.title}</h3><b>${label}</b><time datetime="${ymd(date)}">${longDate(date).replace(' den ', '<br>')}</time>
      <span class="cd__act">${rems[k] ? '♥ Du bliver mindet om det' : 'Mind mig ›'}</span></span></button>`;
  }).join('');

  const keys = Object.keys(DAYS).filter(k => rems[k]);
  let html = '';
  if (keys.length && N && !N.notificationsAllowed()) {
    html += `<p class="warn">Beskeder fra appen er slået fra på din telefon. Slå dem til under Indstillinger → Apps → Hjerteblomsten, ellers kan vi ikke minde dig om dagen.</p>`;
  }
  if (keys.length && !N) {
    html += IOS ? `<p class="warn">På iPhone er det din kalender, der giver dig besked. Tryk «Læg i kalender» herunder, så er du sikker.</p>`
      : `<p class="warn">I browseren kan vi ikke sende dig en besked. Tryk «Læg i kalender», så husker din kalender det for dig.</p>`;
  }
  html += keys.map(k => {
    const d = DAYS[k], r = rems[k], name = r.name ? ` til ${esc(r.name)}` : '';
    return `<div class="rem"><svg aria-hidden="true"><use href="#heart"/></svg>
      <div class="rem__txt"><b>${d.title}${name}</b>${longDate(next(d.fn))}.<br>Vi minder dig om det ${LEADS[r.lead] ?? r.lead + ' dage før'}${r.lead > 0 ? ' og igen på selve dagen' : ''}.</div>
      <div class="rem__acts"><a class="btn btn--gold" href="#blomster">Find blomsterhandler</a><button class="btn btn--ghost" data-cal="${k}">Læg i kalender</button>
      <button class="btn btn--ghost" data-edit="${k}">Ændr</button><button class="btn btn--ghost" data-off="${k}">Slå fra</button></div></div>`;
  }).join('');
  $('#active').innerHTML = html;
  $('#formTitle').textContent = editing ? `Ændr påmindelsen om ${DAYS[editing].title.toLowerCase()}` : keys.length ? 'Tilføj eller ændr en påmindelse' : 'Vælg selv dag og tidspunkt';
  $('#remindSubmit').lastChild.textContent = editing ? 'Gem ændring' : 'Mind mig om det';
}

function calendar(type) {
  const r = Rem.all()[type] || {}, fod = type === 'fod', d = fod ? birthday(r) : DAYS[type], date = next(d.fn);
  const title = fod ? '♥ Mors fødselsdag: ring, og husk blomster' : `♥ ${d.title}: husk blomster til ${r.name || d.who}`;
  if (N) return N.addToCalendar(type, title);
  if (IOS && !fod) {                      // faste kalenderfiler åbner i iPhonens Kalender
    const lead = [7, 3, 1, 0].includes(r.lead) ? r.lead : 3;
    const l = document.createElement('a');
    l.href = `ics/${type}-${lead}.ics`; l.target = '_blank'; l.rel = 'noopener';
    document.body.append(l); l.click(); l.remove();
    return;
  }
  const end = new Date(date); end.setDate(end.getDate() + 1);
  const hours = (r.lead ?? 3) * 24 - 9;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hjerteblomsten//DA', 'BEGIN:VEVENT', `UID:${type}-${Date.now()}@hjerteblomsten`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(end)}`,
    `RRULE:${d.rrule}`, `SUMMARY:${title.replace(/([,;\\])/g, '\\$1')}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Husk blomster', `TRIGGER:${hours > 0 ? '-PT' + hours + 'H' : 'PT' + -hours + 'H'}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  saveFile(new File([ics], fod ? 'mors-foedselsdag.ics' : `${type}s-dag.ics`, { type: 'text/calendar' }));
}
/* iPhone: delemenuen. Ellers hentes filen. Svaret er falsk, hvis man fortrød */
async function saveFile(file) {
  if (navigator.canShare && (IOS || file.type.startsWith('audio')) && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch { return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

function addCalendar(type) { calendar(type); kiss.give('kalender', { who: type, id: type, away: true }); }

function reminders() {
  const form = $('#remindForm');
  const syncName = () => {
    const who = new FormData(form).get('who');
    $('#nameField').hidden = who === 'begge';
    if (who !== 'begge') {
      $('#nameField').firstChild.textContent = DAYS[who].ask + ' ';
      form.elements.name.placeholder = DAYS[who].ph;
    }
  };
  form.addEventListener('change', e => { if (e.target.name === 'who') { editing = null; renderHome(); } syncName(); });
  syncName();
  const saved = keys => {
    renderHome();
    const tell = () => !N && keys.length === 1
      ? toast(`♥ Så er det på plads! Læg også ${DAYS[keys[0]].title.toLowerCase()} i din kalender.`, { label: 'Læg i kalender', fn: () => addCalendar(keys[0]) })
      : toast(`♥ Så er det på plads! Vi minder dig om ${keys.map(k => DAYS[k].title.toLowerCase()).join(' og ')}.`);
    kiss.give('husk', { who: keys[0], id: keys.join('+'), then: tell });
    $('#live').textContent = 'Påmindelsen er gemt.';
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form), who = f.get('who'), lead = +f.get('lead'), old = Rem.all();
    const keys = who === 'begge' ? ['mor', 'far'] : [who];
    // "Begge" må ikke slette et kælenavn, der allerede er gemt
    keys.forEach(k => Rem.set(k, who === 'begge' ? (old[k] ? old[k].name : '') : f.get('name').trim(), lead));
    form.elements.name.value = ''; editing = null;
    saved(keys);
    $('#active').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  // Ét tryk på nedtællingen sætter en påmindelse tre dage før
  $('#countdowns').addEventListener('click', e => {
    const q = e.target.closest('[data-quick]'); if (!q) return;
    const k = q.dataset.quick;
    if (!Rem.all()[k]) { Rem.set(k, '', 3); saved([k]); }
    else $('#active').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  $('#active').addEventListener('click', e => {
    const cal = e.target.closest('[data-cal]'), off = e.target.closest('[data-off]'), edit = e.target.closest('[data-edit]');
    if (cal) addCalendar(cal.dataset.cal);
    if (edit) {
      const k = edit.dataset.edit, r = Rem.all()[k];
      editing = k;
      form.elements.who.value = k; form.elements.name.value = r.name || ''; form.elements.lead.value = String(r.lead);
      syncName(); renderHome();
      $('#formTitle').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
      form.elements.lead.focus({ preventScroll: true });
    }
    if (off) {
      const k = off.dataset.off, r = Rem.all()[k];
      Rem.remove(k); editing = null; renderHome();
      toast(`Påmindelsen om ${DAYS[k].title.toLowerCase()} er slået fra.`, { label: 'Fortryd', fn: () => { Rem.set(k, r.name || '', r.lead); renderHome(); } });
    }
  });
  window.onNotifyPermission = () => renderHome();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderHome(); });

  // Et vink til familien
  let hint = 'mor';
  $$('[data-hint]').forEach(c => c.addEventListener('click', () => { hint = c.dataset.hint; $$('[data-hint]').forEach(b => b.setAttribute('aria-pressed', b === c)); }));
  $('#hintSend').addEventListener('click', () => {
    const d = DAYS[hint];
    share(`♥ Et lille vink: ${d.title} er ${longDate(next(d.fn))}. Der er nogen, der bliver glad for blomster. ♥`, 'Vinket er kopieret – sæt det ind i en besked', 'vink', hint);
  });
}

/* Del tekst: telefonens delemenu i appen, ellers browserens, ellers kopiér */
async function copyText(text, done, deed, who) {
  try { await navigator.clipboard.writeText(text); kiss.give(deed, { who, note: done }); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) kiss.give(deed, { who, note: done }); else toast('Kunne ikke kopiere teksten');
  }
}
function share(text, copied, deed, who) {
  if (N) { N.share(text); return kiss.give(deed, { who, away: true }); }
  if (navigator.share) return navigator.share({ text }).then(() => kiss.give(deed, { who, away: true })).catch(() => {});
  copyText(text, copied, deed, who);
}

/* ---------- Blomster ---------- */
const use = (id, x, y, s, color, extra = '') => `<use href="#${id}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" color="${color}" ${extra}/>`;
function bouquet(it) {
  const pos = it.single ? [[100, 58, 82]] : [[46, 62, 38], [154, 62, 38], [72, 40, 42], [128, 40, 42], [100, 28, 42], [34, 92, 36], [166, 92, 36], [100, 62, 46], [66, 74, 44], [134, 74, 44], [54, 104, 40], [146, 104, 40], [100, 94, 50], [78, 112, 36], [122, 112, 36]];
  const leaf = (x, y, s, r, c) => use('leaf', x, y, s, c, `transform="rotate(${r} ${x} ${y})"`);
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M22 84L100 196 178 84 146 70H54z" fill="${it.paper}" stroke="#d9a520" stroke-width="2" stroke-linejoin="round"/>
    ${leaf(26, 66, 44, -80, '#2f8f3e')}${leaf(174, 66, 44, 0, '#3da34d')}${leaf(66, 20, 36, -62, '#3da34d')}${leaf(134, 20, 36, -22, '#2f8f3e')}
    ${pos.map(([x, y, s], i) => use(it.flower, x, y, s, it.colors[i % it.colors.length])).join('')}
    <path d="M22 84Q66 112 104 196 62 162 22 84z" fill="${it.paper}" stroke="#d9a520" stroke-width="2" stroke-linejoin="round"/><path d="M178 84Q134 112 96 196 138 162 178 84z" fill="${it.paper}" stroke="#d9a520" stroke-width="2" stroke-linejoin="round"/>
    <path d="M22 84Q60 124 104 196 62 162 22 84z" fill="#7a0030" opacity=".12"/><path d="M170 96Q134 124 108 176" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
    <path d="M97 164Q84 182 70 192l14 2 4 6Q100 184 103 166zM103 164q13 18 27 28l-14 2-4 6Q100 184 97 166z" fill="#b5004f"/><path d="M100 162C76 142 62 152 68 164S88 172 100 162zM100 162c24-20 38-10 32 2s-20 8-32-2z" fill="#ff2f92" stroke="#7a0030" stroke-width="2"/><path d="M74 156q8-4 14 1M126 156q-8-4-14 1" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="100" cy="162" r="6.500" fill="#f5c842" stroke="#7a0030" stroke-width="2"/>
  </svg>`;
}
const shopRow = (id, name, text, color) => `<button class="shop" data-out="${id}"><svg aria-hidden="true" style="color:${color}"><use href="#rose"/></svg><span><b>${name}</b>${text}</span></button>`;
function floristSheet(idea) {
  openSheet(`${sheetTop(idea ? esc(idea.name) : 'Find en blomsterhandler', 'Videre til en blomsterhandler')}
    <div class="sheet__body">
      ${idea ? `<p>Spørg efter <b>${esc(idea.ask)}</b> – eller lad blomsterhandleren binde noget i samme stil.</p>` : ''}
      <div class="shops">${shopRow('naer', 'Blomsterhandlere nær mig', 'Åbner Google Maps med butikker i nærheden', '#e4006d')}
      ${SHOPS.map(s => shopRow(s.id, s.name, s.text, '#c2003f')).join('')}</div>
      <p class="fine" style="margin-top:1rem">Du handler direkte hos blomsterhandleren. Hjerteblomsten sælger ikke selv blomster.</p>
      ${closeBtn}
    </div>`);
}
function out(id) {
  count('florist:' + id, 'out');
  kiss.give('blomster', { away: true });
  go(id === 'naer' ? NEAR_URL : SHOPS.find(s => s.id === id).url);
}
function flowers() {
  $('#shops').innerHTML = SHOPS.map(s => shopRow(s.id, s.name, s.text, '#c2003f')).join('');
  const render = f => {
    $('#ideas').innerHTML = IDEAS.filter(p => f === 'alle' || p.for === f || p.for === 'begge').map(p =>
      `<button class="idea" data-idea="${p.id}"><div class="idea__art">${bouquet(p)}</div><b>${p.name}</b><span>${p.text}</span><em>Find butik ›</em></button>`).join('');
  };
  render('alle');
  $('#v-blomster').addEventListener('click', e => {
    const f = e.target.closest('[data-filter]'), i = e.target.closest('[data-idea]'), o = e.target.closest('[data-out]');
    if (f) { $$('[data-filter]').forEach(c => c.setAttribute('aria-pressed', c === f)); render(f.dataset.filter); }
    if (i) { count('ide:' + i.dataset.idea, 'open'); floristSheet(IDEAS.find(p => p.id === i.dataset.idea)); }
    if (o) out(o.dataset.out);
    if (e.target.closest('[data-florist]')) out('naer');
  });
  $('#sheet').addEventListener('click', e => { const o = e.target.closest('.shop[data-out]'); if (o) out(o.dataset.out); });
}

/* ---------- Søde sms'er til mor ---------- */
function sms() {
  let i = Math.floor(Math.random() * SMS.length);
  const box = $('#smsText'), show = () => { box.value = SMS[i % SMS.length]; };
  $('#smsNew').addEventListener('click', () => { i++; show(); });
  $('#smsSend').addEventListener('click', () => {
    if (!box.value.trim()) { show(); return; }
    writeSms(box.value.trim());
  });
  show(); smsPlan();
}

/* Åbner telefonens egen sms-app med teksten, så den kan rettes til. Kendes mors nummer ikke, vælges modtageren dér */
function writeSms(text) {
  const today = String(dayKey('day')), max = DEEDS.sms.max;
  let n = 1; while (n < max && game.done['sms:' + n] === today) n++;
  kiss.give('sms', { id: n, away: true });
  jump(`sms:${Mor.get().phone || ''}${IOS ? '&' : '?'}body=${encodeURIComponent(text)}`);
}
function jump(href) { const a = document.createElement('a'); a.href = href; document.body.append(a); a.click(); a.remove(); }

/* Et antal sms'er på tilfældige tidspunkter kl. 9-20, helst mindst to timer imellem og aldrig på et rundt klokkeslæt */
function randomTimes(count, days, now = Date.now()) {
  const start = now + 20 * 6e4;
  const draw = gap => {
    const times = [];
    for (let tries = 0; times.length < count && tries < 300; tries++) {
      const d = new Date(now); d.setDate(d.getDate() + Math.floor(Math.random() * days));
      d.setHours(9 + Math.floor(Math.random() * 11), Math.floor(Math.random() * 60), Math.floor(Math.random() * 60), 0);
      const t = +d;
      if (t > start && d.getMinutes() % 15 && times.every(o => Math.abs(o - t) > gap)) times.push(t);
    }
    return times;
  };
  // Kan alle ikke være der med to timer imellem (mange sms'er på få dage), så prøv med én
  let best = [];
  for (let n = 0; best.length < count && n < 80; n++) { const t = draw(n < 40 ? 72e5 : 36e5); if (t.length > best.length) best = t; }
  return best.sort((a, b) => a - b);
}
const shuffled = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function smsPlan() {
  const form = $('#planForm'), box = $('#plan'), err = $('#planErr');
  const read = () => { try { return JSON.parse(N.getSmsPlan()) || null; } catch { return null; } };
  const when = t => new Date(t).toLocaleString('da-DK', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const render = () => {
    const plan = N ? read() : null;
    form.hidden = !!plan; box.hidden = !plan;
    if (!form.elements.phone.value) form.elements.phone.value = Mor.get().phone || '';
    if (!plan) return;
    const of = s => plan.items.filter(i => s.includes(i.state)), left = of(['wait']), sent = of(['sent']);
    box.innerHTML = `<p class="status">${left.length ? `♥ ${left.length} ${left.length === 1 ? 'sød sms' : "søde sms'er"} på vej til mor` : '♥ Alle sms’erne er klaret'}</p>
      ${N.maySendSms() ? '' : '<p class="note">Appen må ikke sende sms selv. Du får en besked, når det er tid, og trykker selv send.</p>'}
      <details><summary>Se planen</summary><ul>${plan.items.map(i => `<li><b>${({ sent: 'Sendt', sending: 'Sendes nu', asked: 'Venter på, at du sender', failed: 'Kom ikke afsted', dropped: 'Sprunget over' })[i.state] || when(i.at)}</b><br>${esc(i.text)}</li>`).join('')}</ul></details>
      <button class="btn btn--ghost btn--wide" id="planStop">${left.length ? 'Stop planen' : 'Lav en ny plan'}</button>`;
    // Point for dem, der er sendt, siden appen sidst var åben
    const fresh = plan.items.map((it, i) => [it, `${plan.id}-${i}`]).filter(([it, id]) => it.state === 'sent' && !game.done['auto:' + id]);
    if (fresh.length && !document.hidden) {
      fresh.slice(1).forEach(([, id]) => earn('auto', id));
      kiss.give('auto', { id: fresh[0][1], note: sent.length === 1 ? 'Mor har fået en sød sms' : `Mor har fået ${sent.length} søde sms'er` });
    }
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form), days = +f.get('days');
    const phone = cleanPhone(f.get('phone'));
    const bad = N && !/^(\+\d{8,15}|[2-9]\d{7})$/.test(phone);
    err.hidden = !bad; if (bad) return form.elements.phone.focus();
    const times = randomTimes(+f.get('count'), days), texts = shuffled(SMS);
    const items = times.map((at, i) => ({ at, text: texts[i], state: 'wait' }));
    if (N) {
      Mor.set({ phone });
      N.startSmsPlan(JSON.stringify({ id: Date.now(), phone, items }));
      kiss.give('sms', { id: 'plan', note: `${items.length} søde sms'er er på vej`, then: render });
    } else planFile(items);
  });
  box.addEventListener('click', e => { if (e.target.id === 'planStop') { N.stopSmsPlan(); render(); toast('Planen er stoppet. Der bliver ikke sendt flere.'); } });
  window.onSmsPermission = render;
  document.addEventListener('visibilitychange', () => { if (N && !document.hidden) setTimeout(render, 600); });
  if (!N) {                                // en webside må ikke sende sms: læg tidspunkterne i kalenderen i stedet
    $('#planPhone').hidden = true;
    $('#planLead').textContent = "Din telefon lader ikke appen sende sms'er af sig selv. Læg dem i kalenderen i stedet: Du får besked på tilfældige tidspunkter om dagen med teksten klar til at sende.";
    $('#planGo').textContent = 'Læg dem i kalenderen';
  }
  render();
}
function planFile(items) {
  const utc = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), safe = t => t.replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hjerteblomsten//DA', ...items.flatMap((it, i) => ['BEGIN:VEVENT', `UID:sms-${it.at}-${i}@hjerteblomsten`,
    `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(it.at)}`, `DTEND:${utc(it.at + 3e5)}`, `SUMMARY:${safe('Send en sød sms til mor: ' + it.text)}`, `DESCRIPTION:${safe(it.text)}`, 'TRANSP:TRANSPARENT',
    `URL:sms:&body=${encodeURIComponent(it.text)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Send en sød sms til mor', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
  saveFile(new File([ics], 'soede-sms.ics', { type: 'text/calendar' }))
    .then(ok => { if (ok) kiss.give('sms', { id: 'plan', away: true, note: `${items.length} søde sms'er er planlagt` }); });
}

/* ---------- Ring, tal, skriv og like ---------- */
const cleanPhone = s => s.replace(/[\s().\/-]/g, '').replace(/^00/, '+');
const Mor = {
  get: () => store.get('hb-mor', {}),
  set(v) { store.set('hb-mor', { ...this.get(), ...v }); this.paint(); },
  paint() { const m = this.get(); $('#morEdit').textContent = m.phone ? `${m.name && m.name.toLowerCase() !== 'mor' ? 'Mor er ' + m.name : 'Mors nummer er ' + m.phone} · Skift` : 'Fortæl appen, hvem mor er'; },
};
let hush = () => {};                      // stopper slageren (sættes i music)

function mother() {
  let then = null;                        // det, man ville, før vi spurgte, hvem mor er
  const ACT = {
    ring() { kiss.give('ring', { away: true }); const p = Mor.get().phone; if (N) N.call(p); else jump('tel:' + p); },
    sms() { writeSms(SMS[Math.floor(Math.random() * SMS.length)]); },
    tale: voiceSheet,
    like() { kiss.give('like', { away: true }); const u = Mor.get().fb || 'https://www.facebook.com/'; if (N) N.openFacebook(u); else go(u); },
  };
  const chosen = (name, phone) => {
    phone = cleanPhone(phone || '');
    if (!/^\+?\d{3,15}$/.test(phone)) return toast('Der er ikke noget brugbart nummer på den kontakt.');
    Mor.set({ name, phone });
    const f = then; then = null; closeSheet(); if (f) f(); else toast('♥ Så ved vi, hvem mor er!');
  };
  const ask = (list = []) => {
    const m = Mor.get(), pick = N || (navigator.contacts && navigator.contacts.select);
    openSheet(`${sheetTop('Hvem er mor?', list.length ? 'Er det hende her?' : 'Så husker vi hendes nummer')}
      <div class="sheet__body">
        ${list.map((c, i) => `<button class="btn btn--wide btn--mor" data-c="${i}"><span>${esc(c.name)}<small>${esc(c.phone)}</small></span></button>`).join('')}
        ${pick ? `<button class="btn btn--ghost btn--wide" id="morPick">${list.length ? 'Nej, vælg en anden' : 'Find mor i dine kontakter'}</button>` : ''}
        <form id="morForm" novalidate>
          <label>${pick ? 'Eller skriv mors nummer' : 'Mors nummer'} <input type="tel" name="phone" inputmode="tel" autocomplete="off" maxlength="20" placeholder="fx 12 34 56 78" value="${esc(m.phone || '')}"></label>
          <p class="err" role="alert" hidden id="morErr">Skriv mors nummer med otte cifre.</p>
          ${then ? '' : `<label>Link til mors Facebook-side <small>(valgfrit)</small> <input type="text" name="fb" inputmode="url" autocapitalize="off" autocomplete="off" maxlength="200" placeholder="facebook.com/…" value="${esc(m.fb || '')}"></label>
          <p class="err" role="alert" hidden id="fbErr">Linket skal begynde med facebook.com.</p>`}
          <button class="btn btn--gold btn--wide">${then ? 'Gem, og gå videre' : 'Gem'}</button>
        </form>
        <p class="fine center">Bliver kun gemt på din egen telefon.</p>
        ${closeBtn}
      </div>`);
    $('#sheet').querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { const c = list[+b.dataset.c]; chosen(c.name, c.phone); }));
    if (pick) $('#morPick').addEventListener('click', async () => {
      if (N) return N.pickContact();
      try { const [c] = await navigator.contacts.select(['name', 'tel']); if (c) chosen((c.name || [])[0] || '', (c.tel || [])[0]); } catch {}
    });
    $('#morForm').addEventListener('submit', e => {
      e.preventDefault();
      const el = e.target.elements, phone = cleanPhone(el.phone.value), raw = el.fb ? el.fb.value.trim() : '';
      const fb = raw && 'https://' + raw.replace(/^https?:\/\//i, '');
      const badFb = raw && !/^https:\/\/([a-z-]+\.)?(facebook|fb)\.com\/\S+$/i.test(fb);
      const bad = !/^(\+\d{8,15}|[2-9]\d{7})$/.test(phone) && !(phone === '' && !then);
      $('#morErr').hidden = !bad; if (el.fb) $('#fbErr').hidden = !badFb;
      if (bad) return el.phone.focus();
      if (badFb) return el.fb.focus();
      if (el.fb) Mor.set({ fb });
      if (phone) return chosen(phone === m.phone ? m.name : '', phone);
      Mor.set({ phone: '', name: '' }); closeSheet(); toast('♥ Gemt');
    });
  };
  // Telefonen svarer her, når den har ledt i kontakterne eller man selv har valgt
  window.onMothers = list => ask(list);
  window.onMotherPicked = chosen;
  $('#morCard').addEventListener('click', e => {
    const b = e.target.closest('[data-mor]'); if (!b) return;
    const k = b.dataset.mor;
    if (Mor.get().phone || k === 'tale' || k === 'like') return ACT[k]();
    then = ACT[k];
    if (N) N.findMother((Rem.all().mor || {}).name || ''); else ask();
  });
  $('#morEdit').addEventListener('click', () => { then = null; ask(); });
  Mor.paint();
}

/* Talebesked: optages i appen og sendes med telefonens delemenu */
function voiceSheet() {
  const MAX = 120;
  let state = 'klar', file = null, url = '', rec = null, stream = null, t0 = 0, tick = 0;
  hush(); kiss.hide(); $('#toast').classList.remove('is-on');
  openSheet(`${sheetTop('En talebesked til mor', 'Hun gemmer den helt sikkert')}
    <div class="sheet__body tale"><p id="taleTxt" role="status"></p>
      <button class="tale__rec" id="taleRec"><svg aria-hidden="true"><use href="#i-mik"/></svg><span class="sr"></span></button>
      <p class="tale__tid" id="taleTid">0:00</p>
      <div id="taleKlar" hidden><audio controls id="taleLyd"></audio><button class="btn btn--gold btn--wide" id="taleSend">Send til mor</button><button class="btn btn--ghost btn--wide" id="taleOm">Optag igen</button></div>
      ${closeBtn}</div>`);
  const dlg = $('#sheet'), root = $('.tale', dlg), here = () => root.isConnected && dlg.open;
  const TXT = { klar: 'Tryk på mikrofonen, og sig noget sødt. Fx: «Hej mor. Jeg elsker dig.»', vent: 'Et øjeblik …', tager: 'Vi optager! Tryk igen, når du er færdig.', faerdig: 'Lyt til den, og send den afsted.',
    nej: 'Appen må ikke bruge mikrofonen. Giv lov i telefonens indstillinger, og prøv igen.', fejl: 'Optagelsen lykkedes ikke. Prøv igen.' };
  const set = s => {
    state = s; if (!here()) return;
    $('#taleTxt').textContent = TXT[s];
    const b = $('#taleRec'); b.hidden = s === 'faerdig'; b.classList.toggle('is-on', s === 'tager'); $('.sr', b).textContent = s === 'tager' ? 'Stop optagelsen' : 'Start optagelsen';
    $('#taleTid').hidden = s === 'faerdig'; $('#taleKlar').hidden = s !== 'faerdig';
    clearInterval(tick);
    if (s === 'tager') { t0 = Date.now(); tick = setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000); if (here()) $('#taleTid').textContent = `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`; if (n >= MAX) stop(); }, 250); }
    else $('#taleTid').textContent = '0:00';
  };
  const ready = src => { if (!here()) return; $('#taleLyd').src = url = src; set('faerdig'); };
  const start = async () => {
    set('vent');
    if (N) return N.startVoice();         // svarer i onVoice
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!here()) return stream.getTracks().forEach(t => t.stop());
      const type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = [];
      rec = new MediaRecorder(stream, type ? { mimeType: type } : {});
      rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (!parts.length) return set('fejl');
        const mime = (rec.mimeType || 'audio/mp4').split(';')[0];
        file = new File(parts, 'kys-til-mor.' + (mime.includes('webm') ? 'webm' : 'm4a'), { type: mime });
        ready(URL.createObjectURL(file));
      };
      rec.start(); set('tager');
    } catch (e) { if (stream) stream.getTracks().forEach(t => t.stop()); set(e.name === 'NotAllowedError' ? 'nej' : 'fejl'); }
  };
  const stop = () => {
    if (state !== 'tager') return;
    set('vent');
    if (N) { const b = N.stopVoice(); if (b) ready('data:audio/mp4;base64,' + b); else set('fejl'); } else rec.stop();
  };
  window.onVoice = s => { if (here()) set(s); else if (s === 'tager') N.stopVoice(); };
  $('#taleRec').addEventListener('click', () => { if (state === 'tager') stop(); else if (state !== 'vent') start(); });
  $('#taleOm').addEventListener('click', () => { $('#taleLyd').pause(); if (url.startsWith('blob:')) URL.revokeObjectURL(url); set('klar'); $('#taleRec').focus(); });
  $('#taleSend').addEventListener('click', async () => {
    $('#taleLyd').pause();
    if (N) { kiss.give('tale', { away: true }); return N.sendVoice(); }
    if (await saveFile(file)) kiss.give('tale', { away: true, note: navigator.canShare && navigator.canShare({ files: [file] }) ? '' : 'Lydfilen er hentet. Send den til mor.' });
  });
  const hidden = () => { if (document.hidden) stop(); };
  document.addEventListener('visibilitychange', hidden);
  dlg.addEventListener('close', () => { document.removeEventListener('visibilitychange', hidden); if (state === 'tager') { if (N) N.stopVoice(); else { rec.onstop = null; rec.stop(); stream.getTracks().forEach(t => t.stop()); } state = 'klar'; } clearInterval(tick); }, { once: true });
  set('klar');
}

/* ---------- Mors fødselsdag ---------- */
function birthdayCard() {
  const form = $('#fodForm'), box = $('#fodSet'), el = form.elements;
  el.d.innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}.</option>`).join('');
  el.m.innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${new Date(2024, i, 1).toLocaleDateString('da-DK', { month: 'long' })}</option>`).join('');
  const days = () => { const n = new Date(2024, +el.m.value, 0).getDate(); [...el.d.options].forEach(o => { o.hidden = o.disabled = +o.value > n; }); if (+el.d.value > n) el.d.value = n; };
  el.m.addEventListener('change', days);
  const render = () => {
    const r = Rem.all().fod; form.hidden = !!r; box.hidden = !r; if (!r) return;
    const date = next(birthday(r).fn), n = daysTo(date);
    box.innerHTML = `<p><b>${n === 0 ? 'Mor har fødselsdag i dag! Ring til hende.' : n === 1 ? 'Mor har fødselsdag i morgen!' : `Om ${n} dage har mor fødselsdag`}</b><br>${longDate(date)}. ${N ? `Vi minder dig om det ${LEADS[r.lead]}${r.lead ? ' og på selve dagen' : ''}.` : 'Læg den i din kalender, så får du besked.'}</p>
      <button class="btn btn--wide" data-fod="cal">Læg i kalender</button><div class="two"><button class="btn btn--ghost" data-fod="edit">Ændr</button><button class="btn btn--ghost" data-fod="off">Slet</button></div>`;
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const r = { d: +el.d.value, m: +el.m.value, lead: +el.lead.value };
    if (N) N.setBirthday(r.d, r.m, r.lead); else { const a = Rem.all(); a.fod = r; store.set('hb-rem', a); }
    render(); kiss.give('fod');
  });
  box.addEventListener('click', e => {
    const k = (e.target.closest('[data-fod]') || { dataset: {} }).dataset.fod, r = Rem.all().fod;
    if (k === 'cal') calendar('fod');
    if (k === 'edit') { el.m.value = r.m; days(); el.d.value = r.d; el.lead.value = r.lead; box.hidden = true; form.hidden = false; el.d.focus(); }
    if (k === 'off') { Rem.remove('fod'); render(); toast('Mors fødselsdag er slettet.'); }
  });
  render();
}

/* ---------- Vers ---------- */
function verses() {
  let who = 'mor', i = 0;
  const names = { mor: '', far: '' }, std = { mor: 'Mor', far: 'Far' };
  const text = () => VERSES[who][i % VERSES[who].length].replace('{n}', names[who] || std[who])
    + ($('#verseFrom').value.trim() ? '\n\nKærlig hilsen\n' + $('#verseFrom').value.trim() : '');
  const show = () => {
    $('#verseName').placeholder = std[who];
    $('#verse').textContent = text();
    $('#verseNo').textContent = `Vers ${i % VERSES[who].length + 1} af ${VERSES[who].length}`;
  };
  const pick = w => {
    who = w; i = 0;
    const r = Rem.all()[w];
    if (!names[w] && r && r.name) names[w] = r.name;      // brug kælenavnet fra påmindelsen
    $('#verseName').value = names[w];
    $$('[data-verse]').forEach(b => b.setAttribute('aria-pressed', b.dataset.verse === w));
    show();
  };
  $('#v-vers').addEventListener('click', e => { const c = e.target.closest('[data-verse]'); if (c) pick(c.dataset.verse); });
  $('#verseNew').addEventListener('click', () => { i++; show(); });
  $('#verseName').addEventListener('input', e => { names[who] = e.target.value.trim(); show(); });
  $('#verseFrom').addEventListener('input', show);
  $('#verseCopy').addEventListener('click', () => copyText(text(), '✿ Verset er kopieret', 'vers', who));
  if (!N && !navigator.share) { $('#verseShare').hidden = true; $('#verseCopy').parentNode.style.gridTemplateColumns = '1fr'; }
  $('#verseShare').addEventListener('click', () => share(text(), '✿ Verset er kopieret', 'vers', who));
  window.addEventListener('hashchange', () => { if (currentTab() === 'vers') pick(who); });
  pick('mor');
}

/* ---------- Brochurehylden ---------- */
let dest = DESTS.find(d => d.id === store.get('hb-dest')) || DESTS[0];
let cat = 'alle';
let favs = store.get('hb-favs', []);
const vars = c => `--c1:${CATS[c].c[0]};--c2:${CATS[c].c[1]};--c3:${CATS[c].c[2]}`;
const find = id => { for (const d of DESTS) for (const it of d.items) if (it.id === id) return { it, d }; };

/* Forsidebilleder: ét motiv pr. slags tur, med en variant, så naboerne ikke ligner hinanden */
const SCENES = {
  kultur: ['<path d="M18 96V46h9v7h8v-7h9v7h9V30h10v7h9v-7h10v7h9v-7h9v26h10v-8h9v8h9V96z" fill="#ffc58f" stroke="#7a0030" stroke-width="2"/><path d="M66 96V74q10-14 20 0v22z" fill="#7a0030"/><path d="M76 30V10l17 6-17 6" fill="#e8002f" stroke="#7a0030" stroke-width="2"/><path d="M30 64v10M62 46v9M90 46v9M112 68v8" stroke="#7a0030" stroke-width="5" stroke-linecap="round"/>',
    '<path d="M36 96V56h68v40z" fill="#fff0c4" stroke="#7a0030" stroke-width="2"/><path d="M28 58l42-32 42 32z" fill="#e8002f" stroke="#7a0030" stroke-width="2"/><path d="M36 76h68M58 58v38M82 58v38M36 96l22-20M104 96L82 76" stroke="#7a0030" stroke-width="3"/><path d="M62 96V80h16v16z" fill="#7a0030"/><path d="M70 26V8l16 5-16 6" fill="#fff" stroke="#7a0030" stroke-width="2"/>'],
  natur: ['<path d="M36 98V58M74 98V48M110 98V62" stroke="#6b3410" stroke-width="8"/><g stroke="#0f4a1e" stroke-width="2"><circle cx="36" cy="46" r="22" fill="#3da34d"/><circle cx="110" cy="50" r="20" fill="#58bf5a"/><circle cx="74" cy="34" r="27" fill="#7fd06a"/></g><path d="M74 48c-14-9-13-20-6-20 4 0 5 3 6 5 1-2 2-5 6-5 7 0 8 11-6 20z" fill="#e8002f"/>',
    '<path d="M0 98L34 44l20 26 26-44 60 72z" fill="#4f9f5a" stroke="#0f4a1e" stroke-width="2"/><path d="M80 26l14 17-9 5-6-6-10 4z" fill="#fff"/><circle cx="22" cy="24" r="11" fill="#ffd23f"/><path d="M96 98V80" stroke="#6b3410" stroke-width="5"/><path d="M96 58l13 26H83z" fill="#7fd06a" stroke="#0f4a1e" stroke-width="2"/>'],
  strand: ['<path d="M0 68h140v30H0z" fill="#2f8fd0"/><path d="M0 74q12-8 24 0t24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#fff" stroke-width="3"/><path d="M58 96L78 40" stroke="#7a0030" stroke-width="4"/><path d="M40 46q36-42 76 10z" fill="#ff4f9a" stroke="#7a0030" stroke-width="2"/><path d="M61 33q17-7 34 9l3 10-35-3z" fill="#fff"/><circle cx="22" cy="28" r="12" fill="#ffd23f"/>',
    '<path d="M0 74h140v24H0z" fill="#2f8fd0"/><path d="M56 90l7-56h18l7 56z" fill="#fff" stroke="#7a0030" stroke-width="2"/><path d="M61 50h22l2 12H59zM58 74h29l1 12H57z" fill="#e8002f"/><path d="M60 34V20h24v14zM58 20l14-11 14 11z" fill="#ffd23f" stroke="#7a0030" stroke-width="2"/><path d="M58 27L10 14v26zM86 27l48-13v26z" fill="#ffe58a" opacity=".6"/>'],
  kunst: ['<path d="M24 14h92v78H24z" fill="#f5c842" stroke="#7a4b00" stroke-width="2"/><path d="M34 24h72v58H34z" fill="#fff0f7" stroke="#7a4b00" stroke-width="2"/><ellipse cx="70" cy="50" rx="15" ry="19" fill="#ffd9c8"/><path d="M54 50c-6-32 38-32 32 0-3-11-9-15-16-15s-13 4-16 15z" fill="#7a0030"/><path d="M45 82q25-22 50 0z" fill="#e4006d"/><path d="M62 50h5M73 50h5M64 59q6 5 12 0" stroke="#7a0030" stroke-width="2" fill="none" stroke-linecap="round"/>',
    '<path d="M30 88c-26-30 4-72 46-72 40 0 54 32 36 46-12 9-24-2-32 8-8 11 6 26-14 28-14 1-28-2-36-10z" fill="#fff0c4" stroke="#7a4b00" stroke-width="2"/><g><circle cx="46" cy="46" r="9" fill="#e8002f"/><circle cx="70" cy="33" r="9" fill="#ffb300"/><circle cx="94" cy="42" r="9" fill="#2f8fd0"/><circle cx="44" cy="70" r="9" fill="#3da34d"/></g>'],
  familie: ['<path d="M24 46l46-32 46 32z" fill="#ff4f9a" stroke="#7a0030" stroke-width="2"/><path d="M47 46l23-32 23 32z" fill="#fff0f7"/><path d="M24 90h92v9H24z" fill="#f5c842" stroke="#7a0030" stroke-width="2"/><path d="M36 46v44M70 46v44M104 46v44" stroke="#f5c842" stroke-width="4"/><path d="M26 72c4-10 16-8 19 0l-3 9H30zM60 64c4-10 16-8 19 0l-3 9H64zM95 72c4-10 16-8 19 0l-3 9H99z" fill="#fff" stroke="#7a0030" stroke-width="1.500"/><circle cx="70" cy="11" r="5" fill="#ffe58a"/>',
    '<g stroke="#7a0030" stroke-width="2"><ellipse cx="44" cy="36" rx="16" ry="20" fill="#e8002f"/><ellipse cx="96" cy="34" rx="16" ry="20" fill="#ffe58a"/><ellipse cx="70" cy="26" rx="17" ry="21" fill="#ff4f9a"/><path d="M44 56L70 92 96 54M70 47v45" fill="none"/></g><path d="M64 88h12v10H64z" fill="#7a0030"/>'],
};
const scene = (cat, n) => `<svg class="bro__art" viewBox="0 0 140 98" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENES[cat][n % 2]}</svg>`;

function renderRack() {
  const seen = {};
  const used = [...new Set(dest.items.map(i => i.cat))];
  $('#cats').innerHTML = [['alle', 'Alle'], ['taske', `Min taske (${favs.length})`], ...used.map(c => [c, CATS[c].label])]
    .map(([k, l]) => `<button class="chip" data-cat="${k}" aria-pressed="${k === cat}">${l}</button>`).join('');
  const bag = cat === 'taske';
  const items = bag ? DESTS.flatMap(d => d.items.map(it => ({ it, d }))).filter(x => favs.includes(x.it.id))
    : dest.items.filter(i => cat === 'alle' || i.cat === cat).map(it => ({ it, d: dest }));
  $('#rackTitle').textContent = bag ? 'Brochurer i din taske' : `Oplevelser ${dest.prep} ${dest.name}`;
  $('#rack').innerHTML = items.map(({ it, d }) => {
    const on = favs.includes(it.id);
    return `<div class="bro">
      <button class="bro__open" data-open="${it.id}" aria-label="Åbn brochuren ${it.name}${on ? ', ligger i din taske' : ''}">
        <div class="bro__cover" style="${vars(it.cat)}">${scene(it.cat, seen[it.cat] = (seen[it.cat] ?? -1) + 1)}<span class="bro__cat">${CATS[it.cat].label}</span>
        <span class="bro__name">${it.name}</span><span class="bro__where">${bag ? d.name : it.where}</span></div></button>
      <button class="bro__fav" data-fav="${it.id}" aria-pressed="${on}" aria-label="${on ? 'Tag ' + it.name + ' op af tasken' : 'Læg ' + it.name + ' i tasken'}">${on ? '♥' : '♡'}</button>
    </div>`;
  }).join('') || '<p class="none">Din taske er tom. Tryk på hjertet på en brochure for at tage den med.</p>';
  $('#bagSend').hidden = !(bag && items.length);
  $('#live').textContent = `${items.length} brochurer vist`;
}

function toggleFav(id) {
  favs = favs.includes(id) ? favs.filter(f => f !== id) : [...favs, id];
  store.set('hb-favs', favs);
  if (!favs.includes(id)) toast('Lagt tilbage på hylden');
  renderRack();
  if (favs.includes(id)) kiss.give('taske', { id, note: 'Brochuren ligger i din taske' });
}

function folder(id, counted) {
  const { it, d } = find(id);
  if (!counted) count(id, 'open');
  const on = favs.includes(id);
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${it.name.replace('\u00AD', '')}, ${d.name}`);
  openSheet(`${sheetTop(it.name, `${CATS[it.cat].label} · ${it.where}, ${d.name}`)}
    <div class="sheet__body"><p>${it.text}</p><ul>${it.tips.map(t => `<li>${t}</li>`).join('')}</ul>
      <button class="btn btn--gold btn--wide" data-map="${id}" data-url="${map}">Find vej <small>(åbner Google Maps)</small></button>
      ${on ? `<p class="status" role="status">♥ Ligger i din taske</p><button class="link" data-sheetfav="${id}">Tag den op af tasken igen</button>`
        : `<button class="btn btn--wide" data-sheetfav="${id}">♥ Læg i tasken</button>`}
      ${closeBtn}
    </div>`, vars(it.cat));
}

function setDest(d) { dest = d; cat = 'alle'; store.set('hb-dest', d.id); $('#dest').value = d.id; renderRack(); }
function locate() {
  const msg = $('#locMsg'), btn = $('#locate');
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle('is-err', !!err); btn.disabled = false; btn.textContent = 'Find nærmeste'; };
  if (!navigator.geolocation) return say('Telefonen kan ikke finde din placering. Vælg selv på listen.', true);
  btn.disabled = true; btn.textContent = 'Leder …'; msg.textContent = '';
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude: la, longitude: lo } = pos.coords;
    const km = d => Math.hypot((d.lat - la) * 111, (d.lon - lo) * 111 * Math.cos(la * Math.PI / 180));
    const near = DESTS.reduce((a, b) => km(a) < km(b) ? a : b);
    setDest(near);
    say(`Nærmeste hylde er ${near.name} – cirka ${Math.round(km(near))} km fra dig.`);
  }, () => say('Vi fik ikke lov til at se, hvor du er. Vælg selv på listen.', true), { timeout: 10000, maximumAge: 600000 });
}

function brochures() {
  $('#dest').innerHTML = DESTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
  $('#dest').value = dest.id;
  $('#dest').addEventListener('change', e => setDest(DESTS.find(d => d.id === e.target.value)));
  $('#locate').addEventListener('click', locate);
  $('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; renderRack(); } });
  $('#rack').addEventListener('click', e => {
    const f = e.target.closest('[data-fav]'), o = e.target.closest('[data-open]');
    if (f) { toggleFav(f.dataset.fav); const again = $(`[data-fav="${f.dataset.fav}"]`); if (again) again.focus(); }
    else if (o) folder(o.dataset.open);
  });
  $('#sheet').addEventListener('click', e => {
    const m = e.target.closest('[data-map]'), f = e.target.closest('[data-sheetfav]');
    if (m) { count(m.dataset.map, 'out'); go(m.dataset.url); }
    if (f) { toggleFav(f.dataset.sheetfav); folder(f.dataset.sheetfav, true); }
  });
  $('#bagSend').addEventListener('click', () => {
    const list = DESTS.flatMap(d => d.items.filter(it => favs.includes(it.id)).map(it => `♥ ${it.name.replace('\u00AD', '')} (${d.name})`));
    share('Skal vi ikke på tur? Jeg har lagt disse i tasken:\n' + list.join('\n'), 'Listen er kopieret – sæt den ind i en besked', 'tur');
  });
  renderRack();
}

/* ---------- Om appen ---------- */
function about() {
  const rows = Object.entries(clicks).map(([id, c]) => {
    const f = find(id), name = f ? f.it.name.replace('\u00AD', '') : id.startsWith('florist:') ? (id === 'florist:naer' ? 'Blomsterhandlere nær mig' : (SHOPS.find(s => 'florist:' + s.id === id) || {}).name) : null;
    return name ? `<tr><td>${name}</td><td>${c.open}</td><td>${c.out}</td></tr>` : '';
  }).join('');
  openSheet(`${sheetTop('Om Hjerteblomsten', 'Roser, hjerter og gode minder')}
    <div class="sheet__body">
      <p>Hjerteblomsten minder dig om mors dag og fars dag og sender dig videre til en blomsterhandler. Vi sælger ikke selv blomster, og du betaler aldrig noget i appen.</p>
      <p><b>Hvad koster det?</b> Ingenting for dig. Appen er tænkt til at leve af, at blomsterhandlere og attraktioner betaler et lille beløb, når du trykker dig videre til dem.</p>
      <p><b>Hvad ved appen om mig?</b> Ikke andet end det, du selv taster. Påmindelser, mor-point, mors nummer og fødselsdag, din taske og antallet af tryk gemmes kun på din egen telefon. Kun de opkald, sms'er og talebeskeder, du selv sætter i gang, forlader den.${N ? ' Appen kigger i dine kontakter for at finde mor, men gemmer kun den, du vælger.' : ''}</p>
      <p><b>Kys og mor-point</b> får du, når du gør noget godt for mor eller far. Stemmen er lavet på en computer. Du kan slå den fra under Mors yndling på forsiden.</p>
      <p><b>Brochurehylden</b> samler turistoplevelser pr. egn. Teksterne er skrevet af Hjerteblomsten og er ikke lavet af eller i samarbejde med de nævnte steder.</p>
      ${N ? '<button class="btn btn--wide" id="tryNotify">Prøv en påmindelse nu</button>' : ''}
      <details><summary>For blomsterhandlere og attraktioner</summary>
      <p>Appen tæller, hvor mange gange en brochure åbnes, og hvor mange der trykker sig videre. Her er tallene fra denne telefon:</p>
      ${rows ? `<table class="tbl"><caption class="sr">Klik fra denne telefon</caption><tr><th scope="col">Sted</th><th scope="col">Åbnet</th><th scope="col">Videre</th></tr>${rows}</table>
      <button class="link" id="reset">Nulstil tallene</button>` : '<p><b>Ingen klik endnu.</b></p>'}</details>
      ${closeBtn}
    </div>`);
}

/* ---------- Stor tekst og jukebox ---------- */
function chrome() {
  const big = $('#bigText');
  const setBig = on => { document.documentElement.classList.toggle('big', on); big.setAttribute('aria-pressed', on); store.set('hb-big', on); };
  setBig(store.get('hb-big', false));
  big.addEventListener('click', () => { const on = big.getAttribute('aria-pressed') !== 'true'; setBig(on); toast(on ? 'Stor tekst er slået til. Tryk på Aa+ igen for at slå den fra.' : 'Almindelig tekst'); });
  $('#aboutOpen').addEventListener('click', about);
  $('#sheet').addEventListener('click', e => {
    if (e.target.id === 'reset') { clicks = {}; store.set('hb-clicks', clicks); about(); }
    if (e.target.id === 'tryNotify') { N.testReminder(); toast('♥ Kig øverst på skærmen – der kommer en besked om et øjeblik.'); }
  });

  music();
}

/* ---------- Slagerne ---------- */
function music() {
  const btn = $('#jukebox'), screen = $('#lyric');
  let ctx, master, noise, timer, song = null, step = 0, at = 0, words = [], last = SONGS[0].id;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const tone = (n, t, len, type, vol, cut) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
    if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(cut / 3, t); f.frequency.linearRampToValueAtTime(cut, t + .09); o.connect(f).connect(g); }
    else o.connect(g);
    g.connect(master); o.start(t); o.stop(t + len + .05);
  };
  const hit = (t, len, vol, freq) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + len);
  };
  const kick = t => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
    o.connect(g).connect(master); o.start(t); o.stop(t + .22);
  };
  const playStep = t => {
    const s = song, total = s.chords.length * s.steps, i = step % total, pos = i % s.steps, bar = Math.floor(i / s.steps), ch = s.chords[bar];
    const round = Math.floor(step / total), up = s.style === 'disco' ? round % 4 : 0;      // op en halv tone pr. omgang
    const beat = 60 / s.bpm, chord = (len, vol) => { tone(ch[1] + up, t, len, 'triangle', vol); tone(ch[2] + up, t, len, 'triangle', vol); };
    const m = s.tune[i];
    if (s.style === 'vals') {
      if (pos === 0) tone(ch[0] - 12, t, .5, 'triangle', .26); else { chord(.22, .08); hit(t, .05, .03, 6000); }
      if (m) { tone(m, t, .6, 'sawtooth', .07, 2600); tone(m + .1, t, .6, 'sawtooth', .05, 2200); }
    } else if (s.style === 'tango') {
      if ([0, 3, 4, 6].includes(pos)) tone(ch[0] - (pos === 3 || pos === 6 ? 5 : 12), t, .34, 'triangle', .28);
      if (pos === 0 || pos === 4 || pos === 7) { chord(.13, .1); hit(t, .05, .05, 2500); }
      if (m) { tone(m, t, .85, 'sawtooth', .085, 2100); tone(m + .08, t, .85, 'sawtooth', .06, 1800); }
    } else if (s.style === 'swing') {
      if (pos % 4 === 0) { tone(pos ? ch[0] + 7 - 12 : ch[0] - 12, t, .4, 'triangle', .28); kick(t); }
      if (pos % 4 === 2) { chord(.18, .09); hit(t, .16, .13, 1800); }
      if (pos % 2 === 1) hit(t, .04, .03, 7000);
      if (m) tone(m - 12, t, .42, 'sawtooth', .16, 1700);
    } else {
      if (pos % 2 === 0) kick(t); else { hit(t, .06, .06, 7000); chord(.14, .08); }
      if (pos % 4 === 2) hit(t, .14, .12, 1500);
      tone(ch[0] + up - (pos % 2 ? 0 : 12), t, .18, 'triangle', .22);
      if (m) { tone(m + up, t, .4, 'square', .06, 3800); tone(m + up - 12, t, .4, 'triangle', .07); }
    }
    const lineSteps = s.lineBars * s.steps;
    if (step % lineSteps === 0) {
      const w = s.words[(step / lineSteps) % s.words.length];
      words.push(setTimeout(() => { screen.innerHTML = `<small>♪ ${s.name} ♪</small>${w}`; }, Math.max(0, (t - ctx.currentTime) * 1000)));
      words = words.slice(-3);
    }
    // Swing: andet ottendedel kommer lidt sent
    at += s.style === 'swing' ? beat * (pos % 2 ? .37 : .63) : beat / s.div;
    step++;
  };
  const stop = () => {
    clearInterval(timer); words.forEach(clearTimeout); words = [];
    if (master) { master.gain.setTargetAtTime(0, ctx.currentTime, .03); master = null; }
    song = null; paint(); screen.textContent = '♪ Vælg en slager ♪';
  };
  const start = id => {
    stop();
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
    song = SONGS.find(s => s.id === id); last = id; step = 0; at = ctx.currentTime + .08; paint();
    const run = () => {
      if (at < ctx.currentTime - .5) at = ctx.currentTime + .05;     // efter en pause: ingen indhentning
      while (song && at < ctx.currentTime + .18) playStep(at);
    };
    run(); timer = setInterval(run, 50);
  };
  duck = low => { if (master) master.gain.setTargetAtTime(low ? .12 : .8, ctx.currentTime, .15); };
  const paint = () => {
    btn.setAttribute('aria-pressed', !!song);
    btn.setAttribute('aria-label', song ? 'Stop musikken' : 'Spil en slager');
    $$('[data-song]').forEach(b => b.setAttribute('aria-pressed', !!song && b.dataset.song === song.id));
    document.body.classList.toggle('is-playing', !!song);
    document.body.style.setProperty('--tempo', song ? (60 / song.bpm * (song.style === 'vals' ? 3 : 2)).toFixed(3) + 's' : '1.1s');
  };
  $('#songs').innerHTML = SONGS.map((s, i) => `<button class="song" data-song="${s.id}" aria-pressed="false"><span class="key" aria-hidden="true">${'AB'[i >> 1]}${i % 2 + 1}</span><span><b>${s.name}</b>${s.text}</span></button>`).join('');
  $('#songs').addEventListener('click', e => {
    const b = e.target.closest('[data-song]'); if (!b) return;
    if (song && song.id === b.dataset.song) stop(); else start(b.dataset.song);
  });
  hush = () => { if (song) stop(); };
  btn.addEventListener('click', () => {
    if (song) { stop(); toast('Musikken er stoppet'); }
    else { start(last); toast(`♪ ${song.name}! Tryk på Stop for at slukke musikken.`); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && song) stop(); });
}

// iPhone: vis vejen til hjemmeskærmen, når siden åbnes i Safari
if (IOS && !navigator.standalone && !store.get('hb-installed', false)) {
  $('#install').hidden = false;
  $('#installHide').addEventListener('click', () => { store.set('hb-installed', true); $('#install').hidden = true; });
}
// Virker uden net, når appen ligger på en hjemmeside
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

petals(); stage(); garland(); reminders(); renderHome(); gameCard(); flowers(); mother(); birthdayCard(); sms(); verses(); brochures(); chrome();
showTab(currentTab());
