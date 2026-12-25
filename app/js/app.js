// Οθόνες: μαγαζιά (#/), ένα κατάστημα (#/m/…), τα κουπόνια μου (#/kouponia) και ένα κουπόνι (#/k/…).
import { AREAS, BRAND, KINDS, SHOPS, menuFor } from './data.js';
import { clock, dayNumber, dayText, dayWord, hoursFor, monthName, nextDays, soonest } from './time.js';
import * as coupons from './coupons.js';
import * as stage from './stage.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const euro = (value) => `€${Number.isInteger(+value.toFixed(2)) ? +value.toFixed(2) : value.toFixed(2).replace('.', ',')}`;
const picture = (shop) => `img/${shop.id}.webp`;
const plain = (text) => text.toLocaleLowerCase('el').normalize('NFD').replace(/\p{M}/gu, '').replace(/ς/g, 'σ');

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter((child) => child !== null && child !== false));
  return el;
}
const button = (className, text, onclick, more = {}) => make('button', { type: 'button', className, textContent: text, onclick, ...more });
const heading = (text) => make('h1', { tabIndex: -1, textContent: text });
const prices = (old, now) => [make('s', {}, make('span', { className: 'hidden', textContent: 'χωρίς κουπόνι ' }), euro(old)), ' ', make('b', {}, make('span', { className: 'hidden', textContent: 'με κουπόνι ' }), euro(now))];

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

/* ---------- Μαγαζιά ---------- */

const filters = { query: '', kind: '', area: '', day: '' };
let here = null; // η θέση του επισκέπτη, μόνο αν τη δώσει

function distance([lat, lon]) {
  const rad = Math.PI / 180, x = (lon - here[1]) * rad * Math.cos(((lat + here[0]) / 2) * rad), y = (lat - here[0]) * rad;
  return Math.hypot(x, y) * 6371;
}
const far = (km) => (km < 1 ? 'κάτω από 1 χλμ.' : `περίπου ${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} χλμ.`);

const words = new Map(SHOPS.map((shop) => [shop, plain([shop.name, KINDS[shop.kind].name, shop.area, ...shop.offers.flatMap((o) => [o.title, ...o.menu])].join(' '))]));

function found() {
  const terms = plain(filters.query).split(/\s+/).filter(Boolean);
  const days = filters.day ? [filters.day] : nextDays();
  return SHOPS
    .filter((shop) => (!filters.kind || shop.kind === filters.kind) && (!filters.area || shop.area === filters.area) && terms.every((term) => words.get(shop).includes(term)))
    .map((shop) => {
      // Δείχνει την προσφορά που ταιριάζει στην αναζήτηση, αλλιώς αυτή που αρχίζει πιο σύντομα
      const open = shop.offers.map((offer) => ({ offer, next: soonest(offer, days) })).filter(({ next }) => next);
      const match = (o) => (terms.length > 0 && terms.every((term) => plain(`${o.title} ${o.menu.join(' ')}`).includes(term)) ? 0 : 1);
      open.sort((a, b) => match(a.offer) - match(b.offer) || a.next.at - b.next.at);
      return { shop, best: open[0], km: here && distance(AREAS[shop.area]) };
    })
    .filter(({ best }) => best)
    .sort((a, b) => (here ? a.km - b.km : 0) || a.best.next.at - b.best.next.at);
}

function tile({ shop, best: { offer, next }, km }) {
  const link = make('a', { href: `#/m/${shop.id}` },
    make('img', { src: picture(shop), alt: '', width: 1000, height: 1000 }),
    make('div', { className: 'about' },
      make('h2', { textContent: shop.name }),
      make('p', { className: 'offer', textContent: offer.title }),
      make('p', { className: 'next' }, make('span', { textContent: here ? `${shop.area}, ${far(km)}` : shop.area }), make('span', { textContent: `${dayWord(next.day)} από ${clock(next.hour)}` })),
      make('p', { className: 'cost' }, ...prices(offer.old, offer.now), make('small', { textContent: KINDS[shop.kind].each }))));
  const item = make('li', {}, link);
  item.dataset.kind = shop.kind;
  return item;
}

function renderTiles() {
  const list = found();
  $('tiles').replaceChildren(...list.map(tile));
  $('status').classList.toggle('empty', !list.length);
  $('status').replaceChildren(...(list.length
    ? [list.length === 1 ? '1 μαγαζί' : `${list.length} μαγαζιά`, here ? ', τα πιο κοντινά πρώτα' : ', με πρώτη την πιο κοντινή ώρα']
    : ['Κανένα μαγαζί δεν έχει προσφορά με αυτές τις επιλογές.', button('plain', 'Δείτε όλα τα μαγαζιά', () => { Object.assign(filters, { query: '', kind: '', area: '', day: '' }); renderFilters(); renderTiles(); })]));
}

function renderFilters() {
  $('query').value = filters.query;
  $('area').value = filters.area;
  const days = nextDays();
  if (!days.includes(filters.day)) filters.day = '';
  $('day').replaceChildren(make('option', { value: '', textContent: 'Ημέρα' }), ...days.map((key, i) => make('option', { value: key, textContent: i < 2 ? dayWord(key) : dayText(key) })));
  $('day').value = filters.day;
  $('near').setAttribute('aria-pressed', String(!!here));
  for (const el of $('kinds').children) el.setAttribute('aria-pressed', String(el.value === filters.kind));
}

$('area').append(...Object.keys(AREAS).map((name) => make('option', { value: name, textContent: name })));
$('kinds').append(...[['', 'Όλα'], ...Object.entries(KINDS).map(([id, kind]) => [id, kind.name])].map(([value, name]) => button('', name, () => { filters.kind = value; renderFilters(); renderTiles(); }, { value })));
$('query').addEventListener('input', (e) => { filters.query = e.target.value; renderTiles(); });
$('area').addEventListener('change', (e) => { filters.area = e.target.value; renderTiles(); });
$('day').addEventListener('change', (e) => { filters.day = e.target.value; renderTiles(); });
$('filters').addEventListener('submit', (e) => { e.preventDefault(); $('query').blur(); });
$('near').onclick = () => {
  if (here) { here = null; renderFilters(); renderTiles(); return; }
  const fail = () => { $('near').disabled = false; toast('Δεν βρήκαμε πού είστε. Επιτρέψτε την τοποθεσία στον browser ή διαλέξτε περιοχή.'); };
  if (!navigator.geolocation) { fail(); return; }
  $('near').disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    here = [coords.latitude, coords.longitude];
    $('near').disabled = false;
    renderFilters();
    renderTiles();
  }, fail, { timeout: 10000, maximumAge: 300000 });
};

const soon = (key) => ['Σήμερα', 'Αύριο'].includes(dayWord(key));
const slot = (c) => `${soon(c.day) ? dayWord(c.day).toLowerCase() : dayWord(c.day)} στις ${clock(c.hour)}`;
function homeView() {
  const [next] = coupons.active();
  $('upcoming').replaceChildren(...(next ? [make('a', { className: 'upcoming', href: `#/k/${next.code}` }, make('span', { textContent: 'Το επόμενο κουπόνι σας' }), make('b', { textContent: `${next.place}, ${slot(next)}` }))] : []));
  renderFilters();
  renderTiles();
}

/* ---------- Ένα κατάστημα: προσφορά, ποσότητα, ημέρα, ώρα ---------- */

let draft = null;
const STEPS = ['offer', 'count', 'day', 'hour'];

function startDraft(shop) {
  const kind = KINDS[shop.kind];
  draft = { shop, kind, offer: null, count: kind.count, day: null, hour: null, step: 0, reached: 0 };
}

// Κρατάει τις επιλογές έγκυρες όταν αλλάζει κάτι πιο πριν ή περνάει η ώρα
function settle() {
  const { offer, kind } = draft;
  if (!offer) return true;
  const fits = kind.counts.filter((n) => n <= offer.max);
  if (!fits.includes(draft.count)) draft.count = fits.at(-1);
  const first = soonest(offer, filters.day && !draft.day ? [filters.day] : undefined) ?? soonest(offer);
  if (!first) { draft.offer = null; draft.step = draft.reached = 0; return false; }
  if (!draft.day || !hoursFor(offer, draft.day).length) draft.day = first.day;
  const hours = hoursFor(offer, draft.day);
  if (!hours.includes(draft.hour)) draft.hour = hours[0];
  return true;
}

function showScene() {
  const { shop, kind, count, offer } = draft;
  const hour = draft.hour ?? soonest(shop.offers[0])?.hour ?? 12;
  stage.show({ index: kind.scene, count, hour: Math.max(7, hour), time: clock(hour), label: offer ? kind.card(count) : shop.name }, picture(shop));
}

// Κουμπί επιλογής: το πάτημα φαίνεται αμέσως στη σκηνή, χωρίς να αλλάξει στάδιο
function option(label, selected, pick, ...children) {
  const el = make('button', { type: 'button', ariaLabel: label, onclick: () => {
    for (const other of $('panel').querySelectorAll('.pick [aria-pressed]')) other.setAttribute('aria-pressed', String(other === el));
    pick();
    settle();
    showScene();
    renderSteps();
    renderSum();
  } }, ...children);
  el.setAttribute('aria-pressed', String(selected));
  return el;
}

const VIEWS = {
  offer: () => [
    heading(draft.shop.name),
    make('p', { className: 'lead', textContent: here ? `${draft.shop.area}, ${far(distance(AREAS[draft.shop.area]))}` : draft.shop.area }),
    make('ul', { className: 'offers' }, ...draft.shop.offers.map((offer) => {
      const next = soonest(offer), held = coupons.holding(draft.shop.id, offer.id);
      const row = make('button', { type: 'button', className: 'row', disabled: !next && !held, onclick: () => {
        if (held) { location.hash = `#/k/${held.code}`; return; }
        if (draft.offer !== offer) Object.assign(draft, { offer, day: null, hour: null, reached: 0 });
        go(1);
      } },
        make('span', { className: 'what' }, make('strong', { textContent: offer.title }), make('small', { textContent: held ? `Έχετε κουπόνι: ${slot(held)}` : next ? `${dayWord(next.day)} από ${clock(next.hour)}` : 'Δεν υπάρχει αυτή την εβδομάδα' })),
        make('span', { className: 'cost' }, make('span', {}, ...prices(offer.old, offer.now)), make('small', { textContent: draft.kind.each })));
      return make('li', {}, row);
    })),
  ],
  count: () => [
    heading(draft.kind.ask),
    make('div', { className: 'pick counts' }, ...draft.kind.counts.map((n) => {
      const el = option(draft.kind.amount(n), n === draft.count, () => { draft.count = n; }, make('b', { textContent: n }), make('small', { textContent: euro(draft.offer.now * n) }));
      el.disabled = n > draft.offer.max;
      return el;
    })),
    make('ul', { className: 'menu', id: 'menu' }),
  ],
  day: () => [
    heading('Ποια ημέρα;'),
    make('div', { className: 'pick days' }, ...nextDays().map((key) => {
      const open = hoursFor(draft.offer, key).length > 0;
      const el = option(`${dayWord(key)}, ${dayNumber(key)} ${monthName(key)}`, key === draft.day, () => { draft.day = key; }, make('span', { textContent: dayWord(key) }), make('b', { textContent: dayNumber(key) }), make('small', { textContent: monthName(key) }));
      el.disabled = !open;
      return el;
    })),
  ],
  hour: () => [
    heading(draft.kind.askHour),
    make('p', { className: 'lead', textContent: `Το κουπόνι ισχύει για μία ώρα, ${dayText(draft.day)}.` }),
    make('div', { className: 'pick hours' }, ...hoursFor(draft.offer, draft.day).map((h) => option(clock(h), h === draft.hour, () => { draft.hour = h; }, clock(h)))),
  ],
};

function renderSteps() {
  const list = $('steps');
  if (!list) return;
  const names = ['Προσφορά', draft.kind.step, 'Ημέρα', 'Ώρα'];
  const values = [draft.offer ? euro(draft.offer.now) : '', draft.count, draft.day && `${dayWord(draft.day).slice(0, 3)} ${dayNumber(draft.day)}`, draft.hour !== null && clock(draft.hour)];
  list.replaceChildren(...names.map((name, i) => {
    const el = make('button', { type: 'button', disabled: i > draft.reached, onclick: () => go(i) }, make('span', { textContent: name }), make('b', { textContent: draft.offer && i <= draft.reached ? values[i] || '' : '' }));
    if (i === draft.step) el.setAttribute('aria-current', 'step');
    return make('li', {}, el);
  }));
}

function renderSum() {
  const { offer, count, kind } = draft;
  $('menu')?.replaceChildren(...menuFor(offer, count).map((line) => make('li', { textContent: line })));
  $('sum')?.replaceChildren(make('span', { className: 'cost' }, ...prices(offer.old * count, offer.now * count)), make('small', { textContent: `για ${kind.amount(count)}` }));
}

function go(step) {
  if (!settle()) toast('Αυτή η προσφορά μόλις τελείωσε. Διαλέξτε άλλη.');
  else draft.step = step;
  draft.reached = Math.max(draft.reached, draft.step);
  // Κάθε στάδιο έχει δική του διεύθυνση, ώστε το «πίσω» του κινητού να γυρνάει ένα στάδιο
  const to = `#/m/${draft.shop.id}${draft.step ? `/${draft.step}` : ''}`;
  if (location.hash !== to) { location.hash = to; return; }
  render();
  focusTitle();
}

function shopView() {
  const { step, shop } = draft, last = step === STEPS.length - 1;
  $('shop').dataset.kind = shop.kind;
  $('panel').className = 'panel';
  $('panel').replaceChildren(
    step ? button('back', 'Πίσω', () => go(step - 1)) : make('a', { className: 'back', href: '#/', textContent: 'Όλα τα μαγαζιά' }),
    ...(step ? [make('p', { className: 'chosen', textContent: `${draft.offer.title}, ${shop.name}` }), make('ol', { id: 'steps', className: 'steps', ariaLabel: 'Στάδια' })] : []),
    make('div', { className: 'view' }, ...VIEWS[STEPS[step]]()),
    ...(step ? [make('div', { className: 'act' }, make('p', { id: 'sum' }), button('primary', last ? 'Πάρτε το κουπόνι' : 'Συνέχεια', last ? takeCoupon : () => go(step + 1)))] : []));
  renderSteps();
  if (step) renderSum();
  showScene();
}

function takeCoupon() {
  const { shop, offer, count, day, hour } = draft;
  // Η ώρα μπορεί να πέρασε όσο η σελίδα έμενε ανοιχτή
  if (!hoursFor(offer, day).includes(hour)) { draft.hour = null; toast('Αυτή η ώρα μόλις πέρασε. Διαλέξτε την επόμενη.'); go(hoursFor(offer, day).length ? 3 : 2); return; }
  const held = coupons.holding(shop.id, offer.id);
  const coupon = held ?? coupons.take({ shop: shop.id, offer: offer.id, count, day, hour, place: shop.name, area: shop.area, kind: shop.kind, title: offer.title, old: offer.old * count, now: offer.now * count, menu: menuFor(offer, count) });
  draft = null;
  fresh = coupon.code;
  // Το «πίσω» από το κουπόνι γυρνάει στα μαγαζιά και όχι σε μισή επιλογή
  history.replaceState(null, '', '#/');
  location.hash = `#/k/${coupon.code}`;
}

/* ---------- Ένα κουπόνι ---------- */

let fresh = null; // κουπόνι που μόλις δόθηκε: βγαίνει σαν χαρτάκι από τη μηχανή

function ticket(c, small = false) {
  const state = coupons.stateOf(c), kind = KINDS[c.kind];
  const words = { used: 'Χρησιμοποιήθηκε', expired: 'Έληξε' };
  return make('article', { className: `ticket ${state}` },
    make('div', { className: 'stub' },
      make('p', { className: 'place', textContent: `${c.place}, ${c.area}` }),
      make(small ? 'h2' : 'h1', { tabIndex: -1, textContent: c.title }),
      make('p', { className: 'slot' }, make('b', { textContent: `${clock(c.hour)} έως ${clock(c.hour + 1)}` }), make('span', { textContent: `${soon(c.day) ? `${dayWord(c.day)}, ` : ''}${dayText(c.day)}` })),
      make('p', { className: 'price' }, make('span', { textContent: kind.amount(c.count) }), make('span', { className: 'cost' }, ...prices(c.old, c.now)))),
    make('div', { className: 'code' },
      make('span', { textContent: words[state] ?? 'Ο κωδικός σας' }),
      make('strong', { textContent: coupons.spaced(c.code) })));
}

function couponView(c) {
  const state = coupons.stateOf(c), kind = KINDS[c.kind], shop = SHOPS.find(({ id }) => id === c.shop);
  $('shop').dataset.kind = c.kind;
  const paper = make('div', { className: 'slip' }, ticket(c));
  $('panel').className = `panel mine${fresh === c.code ? ' fresh' : ''}`;
  fresh = null;
  const today = c.day === nextDays()[0];
  const actions = make('div', { className: 'actions' });
  const askUse = () => {
    actions.replaceChildren(make('p', { textContent: 'Πατήστε το μόνο μπροστά στο κατάστημα. Μετά το κουπόνι δεν ισχύει ξανά.' }),
      button('primary', 'Ναι, εξαργύρωση', () => { coupons.use(c.code); render(); focusTitle(); toast('Το κουπόνι εξαργυρώθηκε.'); }), button('plain', 'Όχι ακόμα', () => { render(); }));
    actions.querySelector('button').focus();
  };
  if (state === 'active') {
    actions.append(
      today ? button('primary', 'Εξαργύρωση στο κατάστημα', askUse) : button('primary', 'Προσθήκη στο ημερολόγιο', () => calendar(c)),
      ...(today ? [button('plain', 'Προσθήκη στο ημερολόγιο', () => calendar(c))] : []),
      button('plain', 'Ακύρωση κουπονιού', () => {
        coupons.cancel(c.code);
        location.hash = '#/kouponia';
        toast('Το κουπόνι ακυρώθηκε.', 'Αναίρεση', () => { coupons.restore(c); render(); });
      }));
  } else if (shop) actions.append(make('a', { className: 'primary', href: `#/m/${shop.id}`, textContent: 'Νέο κουπόνι από το ίδιο μαγαζί' }));
  $('panel').replaceChildren(
    make('a', { className: 'back', href: '#/kouponia', textContent: 'Τα κουπόνια μου' }),
    paper,
    make('div', { className: 'after' },
      ...(state === 'active' ? [make('p', { textContent: 'Δείξτε τον κωδικό στο κατάστημα μόλις φτάσετε.' })] : []),
      make('ul', { className: 'menu' }, ...c.menu.map((line) => make('li', { textContent: line }))),
      actions,
      make('p', { className: 'fine', textContent: 'Δοκιμαστικό κουπόνι: το κατάστημα είναι παράδειγμα και δεν έχει ειδοποιηθεί.' })));
  stage.show({ index: kind.scene, count: c.count, hour: Math.max(7, c.hour), time: clock(c.hour), label: kind.card(c.count) }, `img/${c.shop}.webp`);
}

function calendar(c) {
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
  const safe = (text) => text.replace(/([\\,;])/g, '\\$1');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${BRAND}//EL`, 'BEGIN:VEVENT', `UID:${c.code}-${c.taken}`, `DTSTAMP:${stamp(c.taken)}`, `DTSTART:${stamp(coupons.startOf(c))}`, `DTEND:${stamp(coupons.endOf(c))}`,
    `SUMMARY:${safe(`${c.place}: ${c.title}`)}`, `LOCATION:${safe(`${c.area}, Αθήνα`)}`, `DESCRIPTION:${safe(`Κωδικός κουπονιού: ${coupons.spaced(c.code)}`)}`, 'END:VEVENT', 'END:VCALENDAR'];
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  make('a', { href: url, download: `kouponi-${c.code}.ics` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------- Τα κουπόνια μου ---------- */

function couponsView() {
  const row = (c) => { const link = make('a', { className: 'slip', href: `#/k/${c.code}` }, ticket(c, true)), item = make('li', {}, link); item.dataset.kind = c.kind; return item; };
  const now = coupons.active(), old = coupons.past();
  $('coupons').replaceChildren(
    heading('Τα κουπόνια μου'),
    now.length ? make('ul', { className: 'tickets' }, ...now.map(row)) : make('div', { className: 'none' }, make('p', { textContent: 'Δεν έχετε ενεργό κουπόνι. Διαλέξτε μαγαζί και προσφορά, και ο κωδικός θα σας περιμένει εδώ.' }), make('a', { className: 'primary', href: '#/', textContent: 'Βρείτε μαγαζί' })),
    ...(old.length ? [make('h2', { className: 'older', textContent: 'Παλιότερα' }), make('ul', { className: 'tickets' }, ...old.map(row))] : []));
}

/* ---------- Μηνύματα και αλλαγή οθόνης ---------- */

let hiding;
function toast(text, action, onclick) {
  clearTimeout(hiding);
  $('toast').replaceChildren(text, ...(action ? [button('plain', action, () => { $('toast').replaceChildren(); onclick(); })] : []));
  hiding = setTimeout(() => $('toast').replaceChildren(), 7000);
}

function focusTitle() {
  [...document.querySelectorAll('main h1')].find((el) => el.offsetParent)?.focus({ preventScroll: true });
  scrollTo(0, 0);
}

function render() {
  const [, page = '', id = '', stepNow = '0'] = location.hash.split('/');
  const shop = page === 'm' && SHOPS.find((s) => s.id === id), coupon = page === 'k' && coupons.find(id);
  const screen = shop || coupon ? 'shop' : page === 'kouponia' || page === 'k' ? 'coupons' : 'home';
  for (const name of ['home', 'shop', 'coupons']) $(name).hidden = name !== screen;
  document.body.dataset.screen = coupon ? 'coupon' : screen;
  const tab = screen === 'coupons' || coupon ? 'coupons' : 'shops';
  for (const el of document.querySelectorAll('[data-tab]')) { if (el.dataset.tab === tab) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); }
  const held = coupons.active().length;
  $('held').hidden = !held;
  $('held').textContent = held;
  if (screen !== 'shop') stage.leave();
  if (shop) {
    if (draft?.shop !== shop) startDraft(shop);
    draft.step = draft.offer ? Math.min(Number(stepNow) || 0, draft.reached) : 0;
    settle();
    document.body.dataset.screen = draft.step ? 'steps' : 'shop';
    shopView();
  } else {
    draft = null;
    if (coupon) couponView(coupon);
    else if (screen === 'coupons') couponsView();
    else homeView();
  }
  document.title = `${shop ? shop.name : coupon ? 'Κουπόνι' : screen === 'coupons' ? 'Τα κουπόνια μου' : 'Κουπόνια για μαγαζιά της Αθήνας'} | ${BRAND}`;
}

let homeScroll = 0;
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (document.body.dataset.screen === 'home') homeScroll = scrollY; }, { passive: true });

addEventListener('hashchange', async () => {
  const back = homeScroll, from = document.body.dataset.screen;
  const change = () => { render(); focusTitle(); if (document.body.dataset.screen === 'home') scrollTo(0, back); };
  const id = location.hash.match(/^#\/m\/([^/]+)$/)?.[1];
  const image = from === 'home' && id && $('tiles').querySelector(`a[href="#/m/${CSS.escape(id)}"] img`);
  if (!document.startViewTransition || calm.matches || !image) { change(); return; }
  // Η εικόνα του μαγαζιού μεγαλώνει και γίνεται η σκηνή του
  image.style.viewTransitionName = 'shop';
  const move = document.startViewTransition(async () => { image.style.viewTransitionName = ''; change(); $('poster').style.viewTransitionName = 'shop'; await $('poster').decode().catch(() => {}); });
  move.finished.finally(() => { $('poster').style.viewTransitionName = ''; });
});
// Ημέρες, ώρες και κουπόνια ανανεώνονται όταν ο χρήστης ξαναγυρίζει στην εφαρμογή
document.addEventListener('visibilitychange', () => { if (!document.hidden && ['home', 'coupons'].includes(document.body.dataset.screen)) render(); });
addEventListener('storage', () => { if (['home', 'coupons'].includes(document.body.dataset.screen)) render(); });

render();
if (!navigator.connection?.saveData) addEventListener('load', () => (window.requestIdleCallback ?? setTimeout)(() => stage.preload(), { timeout: 4000 }));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
