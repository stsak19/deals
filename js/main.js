// Ένα μαγαζί τη φορά στο slide, και για το καθένα τα ίδια στάδια: πόσα, ημέρα, ώρα, προσφορά, όνομα.
// Ο καταστηματάρχης στήνει μια προσφορά και στο τέλος βλέπει το κουπόνι όπως θα το έχει ο πελάτης.
// Το μυστήριο έχει λιγότερα στάδια (flow): είδος μαγαζιού, ήσυχη ώρα, όνομα.
import { BRAND, DAYS, SHOPS, menuFor } from './data.js';

const $ = (id) => document.getElementById(id);
const OFFER = ['count', 'day', 'hour', 'deal', 'name'];
// Κάθε μαγαζί θυμάται τις δικές του επιλογές. reached: το πιο μακρινό στάδιο που έχει ανοίξει.
const visits = SHOPS.map((shop) => ({ count: shop.count, day: DAYS[0], hour: shop.hour, chosen: null, own: '', done: false, step: 0, reached: 0 }));
let index = 0;
let shop = SHOPS[0];
let now = visits[0];
let scene = null;

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

const clock = (h) => `${h}:00`;
const euro = (value) => `€${Number.isInteger(+value.toFixed(2)) ? +value.toFixed(2) : value.toFixed(2).replace('.', ',')}`;
const flow = () => shop.flow ?? OFFER;
const total = () => euro(now.chosen.now * now.count);
const onDay = (deal, day) => !deal.days || deal.days.includes(day.day);
const fits = (deal, h = now.hour) => onDay(deal, now.day) && deal.max >= now.count && deal.from <= h && deal.to >= h;
const available = () => shop.deals.filter((deal) => fits(deal));

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

// Η σκηνή δείχνει την ποσότητα και το φως της ώρας
function show(h = now.hour) {
  if (!scene) return;
  scene.setCount(now.count);
  scene.setCard(clock(h), shop.card(now.count));
  scene.setHour(h);
}

const heading = (text) => make('h2', { tabIndex: -1, textContent: text });
const move = (...extra) => make('div', { className: 'move' },
  ...(now.step > 0 ? [make('button', { type: 'button', className: 'back', textContent: 'Πίσω', onclick: () => go(now.step - 1) })] : []), ...extra);
const next = () => make('button', { type: 'button', className: 'primary', textContent: 'Συνέχεια', onclick: () => go(now.step + 1) });

// Κουμπί επιλογής: το πάτημα φαίνεται αμέσως στη σκηνή, χωρίς να αλλάξει στάδιο
function option(label, selected, pick, ...children) {
  const button = make('button', { type: 'button', ariaLabel: label, onclick: () => {
    for (const other of $('step').querySelectorAll('[aria-pressed]')) other.setAttribute('aria-pressed', String(other === button));
    pick();
    show();
    renderSteps();
  } }, ...children);
  button.setAttribute('aria-pressed', String(selected));
  return button;
}

// Μικρό σχέδιο για κάθε ποσότητα, ίδια διάταξη με τη σκηνή
const point = (r, degrees) => [Math.cos(degrees * Math.PI / 180) * r, Math.sin(degrees * Math.PI / 180) * r];
const around = (r, ...degrees) => degrees.map((d) => [...point(r, d), d]);
const sides = (half, ...xs) => [[half, 0, 0], [-half, 0, 180], ...xs.flatMap((x) => [[x, 11, 90], [x, -11, 270]])];
const box = (w, h, corner) => `<rect x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="${corner}"/>`;
const chairs = (seats) => seats.map(([x, y, turn]) => `<path d="M4.5 -4Q7.5 0 4.5 4" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})"/>`).join('');
const TABLES = {
  2: [10, 10, 10, around(10, 0, 180)],
  3: [11, 11, 11, around(11, 22, 158, 270)],
  4: [12, 12, 5, around(12, 0, 90, 180, 270)],
  5: [14, 14, 14, around(14, 69, 141, 213, 285, 357)],
  6: [18, 11, 4, sides(18, -7, 7)],
  8: [25, 11, 4, sides(25, -13, 0, 13)],
};
const CAFES = { 1: [8, [180]], 2: [9, [180, 0]], 3: [10.5, [158, 22, 270]], 4: [12, [135, 45, 225, 315]], 5: [13.5, [141, 69, 213, 285, 357]], 6: [15, [150, 90, 30, 330, 270, 210]] };
const TRAYS = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 10: [5, 2], 12: [4, 3], 16: [4, 4] };
const CAKES = { 4: [10], 6: [12], 8: [14], 10: [16, 8], 12: [18, 10], 16: [20, 13, 6.5] };
const DRAWINGS = {
  restaurant: (n) => { const [w, h, corner, seats] = TABLES[n]; return box(w, h, corner) + chairs(seats); },
  cafe: (n) => { const [size, seats] = CAFES[n]; return box(size, size, size) + chairs(around(size, ...seats)); },
  bakery: (n) => {
    const [across, deep] = TRAYS[n];
    const pieces = Array.from({ length: n }, (_, i) => `<circle class="dot" r="3" cx="${((i % across) - (across - 1) / 2) * 9.6}" cy="${(Math.floor(i / across) - (deep - 1) / 2) * 9.6}"/>`);
    return box(across * 4.8 + 1.6, deep * 4.8 + 1.6, 3) + pieces.join('');
  },
  patisserie: (n) => {
    const tiers = CAKES[n], ring = tiers[1] ? (tiers[0] + tiers[1]) / 2 : tiers[0] - 3.4;
    return tiers.map((r) => box(r, r, r)).join('') + Array.from({ length: n }, (_, i) => { const [x, y] = point(ring, (i / n) * 360 + 17); return `<circle class="dot" r="1.7" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"/>`; }).join('');
  },
  // Περιγράμματα για τα μαγαζιά που λείπουν
  mystery: (kind) => `<g transform="scale(1.15)">${{
    bar: '<path d="M-11 -13H11L0 1ZM0 1V14M-7 14H7M-6.5 -7.5H6.5"/>',
    hair: '<path d="M-9 -14L6 7M9 -14L-6 7"/><path d="M-6 7a4 4 0 1 0 -5 6a4 4 0 0 0 5 -6M6 7a4 4 0 1 1 5 6a4 4 0 0 1 -5 -6"/>',
    flowers: '<path d="M0 -3V15M0 9Q-9 9 -10 2Q-1 2 0 9M0 6Q8 6 9 0Q1 0 0 6M-7 -13Q-7 -3 0 -3Q7 -3 7 -13L3 -9L0 -14L-3 -9Z"/>',
    books: '<path d="M0 -9Q-7 -13 -15 -11V10Q-7 8 0 12Q7 8 15 10V-11Q7 -13 0 -9V12"/>',
    gym: '<path d="M-7 0H7M-11 -10V10M-7 -10V10M-16 -5V5M11 -10V10M7 -10V10M16 -5V5"/>',
    other: '<path d="M-6 -7Q-6 -14 0 -14Q7 -14 7 -7.500Q7 -3 2.500 -0.500Q0 1 0 6"/><circle class="dot" r="1.800" cy="12.500"/>',
  }[kind]}</g>`,
};

function drawing(n) {
  const holder = make('span', { className: 'plan', ariaHidden: 'true' });
  holder.innerHTML = `<svg viewBox="-34 -22 68 44">${DRAWINGS[shop.id](n)}</svg>`;
  return holder;
}

const countView = () => [
  heading(shop.ask),
  make('div', { className: shop.flow ? 'pick people words' : 'pick people' }, ...shop.counts.map((n) => option(shop.amount(n), n === now.count, () => { now.count = n; }, drawing(n), make('b', { textContent: shop.flow ? shop.amount(n) : n })))),
  move(next()),
];

const dayView = () => [
  heading(shop.askDay),
  make('div', { className: 'pick days' }, ...DAYS.map((d) => {
    return option(d.dateText, d === now.day, () => { now.day = d; }, make('span', { className: 'long', textContent: d.name }), make('span', { className: 'short', textContent: d.short }),
      make('b', { textContent: d.dateNumber }), make('span', { className: 'long', textContent: d.month }));
  })),
  move(next()),
];

function hourView() {
  const parts = shop.hours.map(({ name, hours }) => make('div', { className: 'part' },
    make('span', { textContent: name }),
    ...hours.map((h) => {
      const button = option(clock(h), h === now.hour, () => { now.hour = h; }, clock(h));
      button.disabled = shop.deals.length > 0 && !shop.deals.some((deal) => fits(deal, h));
      button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !button.disabled) show(h); });
      return button;
    })));
  const grid = make('div', { className: 'pick' }, ...parts);
  grid.addEventListener('pointerleave', () => show());
  return [heading(shop.askHour), grid, move(next())];
}

function dealView(notice) {
  const rows = available().map((deal) => make('button', { type: 'button', className: 'offer', onclick: () => { now.chosen = deal; go(flow().indexOf('name')); } },
    make('span', { className: 'what' }, make('strong', { textContent: deal.title }), make('small', { textContent: deal.place })),
    make('span', { className: 'cost' },
      make('span', {}, make('s', { ariaLabel: `από ${euro(deal.old)}`, textContent: euro(deal.old) }), ' ', make('b', { textContent: euro(deal.now) })),
      make('small', { textContent: shop.each })),
    make('span', { className: 'go' }, make('span', { textContent: 'Επιλογή' }))));
  if (!rows.length) notice = `Δεν έχουμε παράδειγμα για ${shop.amount(now.count)} στις ${clock(now.hour)}. Δοκιμάστε άλλη ώρα.`;
  return [heading(shop.askDeal), make('p', { className: 'hint', textContent: `Ιδέες για ${now.day.dateText} στις ${clock(now.hour)}` }), ...(notice ? [make('p', { className: 'notice', textContent: notice })] : []), ...rows, move()];
}

// Το τελευταίο στάδιο ζητάει το όνομα του μαγαζιού και μετά δείχνει το αποτέλεσμα
function ownForm(button, fine) {
  const input = make('input', { id: 'own', name: 'own', autocomplete: 'organization', maxLength: 40, required: true, value: now.own });
  input.addEventListener('input', () => { now.own = input.value; });
  const form = make('form', {},
    make('label', { htmlFor: 'own', textContent: 'Πώς λέγεται το μαγαζί σας;' }),
    make('div', { className: 'line' }, input, make('button', { className: 'primary', type: 'submit', textContent: button })),
    make('p', { className: 'fine', textContent: fine }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    now.own = input.value.trim();
    if (!now.own) { input.value = ''; input.reportValidity(); return; }
    now.done = true;
    render();
  });
  return form;
}

function nameView() {
  const deal = now.chosen;
  return [make('div', { className: 'paper' },
    make('div', { className: 'top' }, heading(deal.title), make('button', { type: 'button', className: 'back', textContent: 'Άλλη προσφορά', onclick: () => go(flow().indexOf('deal')) })),
    make('p', { className: 'when', textContent: `${now.day.dateText} στις ${clock(now.hour)}` }),
    make('ul', { className: 'menu' }, ...menuFor(deal, now.count).map((line) => make('li', { textContent: line }))),
    make('p', { className: 'sum' }, make('span', { textContent: `Για ${shop.amount(now.count)}, αντί για ${euro(deal.old * now.count)}` }), make('b', { textContent: total() })),
    ownForm('Δείτε το κουπόνι', 'Παράδειγμα. Περιεχόμενο και τιμή τα ορίζετε εσείς.'))];
}

const ownView = () => [make('div', { className: 'paper' },
  make('div', { className: 'top' }, heading('Πείτε μας το όνομά του'), make('button', { type: 'button', className: 'back', textContent: 'Πίσω', onclick: () => go(now.step - 1) })),
  make('p', { className: 'when', textContent: `${shop.amount(now.count)}, πιο ήσυχο γύρω στις ${clock(now.hour)}` }),
  ownForm('Προσθέστε το', 'Δοκιμαστική λειτουργία. Δεν στέλνεται ακόμα πουθενά.'))];

const result = (title, rows, fine, again) => [make('div', { className: 'paper' },
  heading(title),
  make('p', { className: 'big own', textContent: now.own }),
  make('dl', {}, ...rows.flatMap(([name, value]) => [make('dt', { textContent: name }), make('dd', { textContent: value })])),
  make('p', { className: 'fine', textContent: fine }),
  make('button', { type: 'button', className: 'primary', textContent: again, onclick: () => { Object.assign(now, { done: false, chosen: null, reached: 0 }); go(0); } }))];

const couponView = () => result('Αυτό θα κρατάει ο πελάτης', [
  ['Προσφορά', now.chosen.title],
  ['Ισχύει', `${now.day.dateText} στις ${clock(now.hour)}`],
  ['Για', shop.amount(now.count)],
  ['Τιμή', `${total()} αντί για ${euro(now.chosen.old * now.count)}`],
  ['Κωδικός', 'Διαφορετικός σε κάθε κουπόνι'],
], 'Είναι δοκιμή: η προσφορά δεν δημοσιεύτηκε και δεν στάλθηκε πουθενά.', 'Νέα προσφορά');

const welcomeView = () => result('Υπάρχει θέση και για εσάς', [
  ['Είδος', shop.amount(now.count)],
  ['Ήσυχη ώρα', `Γύρω στις ${clock(now.hour)}`],
], 'Είναι δοκιμή: το μαγαζί δεν δηλώθηκε και δεν αποθηκεύτηκε.', 'Από την αρχή');

$('steps').append(...OFFER.map((_, i) => make('li', {}, make('button', { type: 'button', onclick: () => go(i) }, make('span'), make('b')))));

// Η γραμμή με τα στάδια γράφει ό,τι έχει ήδη διαλέξει ο επισκέπτης και γυρνάει πίσω σε αυτό
function renderSteps() {
  const values = { count: shop.flow ? shop.amount(now.count) : now.count, day: `${now.day.short} ${now.day.dateNumber}`, hour: clock(now.hour), deal: now.chosen && fits(now.chosen) ? total() : '' };
  $('steps').hidden = now.done;
  $('steps').style.setProperty('--steps', flow().length);
  [...$('steps').children].forEach((item, i) => { item.hidden = i >= flow().length; });
  $('steps').querySelectorAll('button').forEach((button, i) => {
    button.disabled = i > now.reached;
    if (i === now.step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.querySelector('span').textContent = `${i + 1}. ${shop.steps[i] ?? ''}`;
    button.querySelector('b').textContent = i <= now.reached ? values[flow()[i]] ?? '' : '';
  });
}

function render({ notice = '', focus = true, enter = 'enter' } = {}) {
  const views = { count: countView, day: dayView, hour: hourView, deal: () => dealView(notice), name: nameView, own: ownView };
  const done = shop.flow ? welcomeView : couponView;
  $('step').className = enter;
  $('step').replaceChildren(...(now.done ? done() : views[flow()[now.step]]()));
  renderSteps();
  show();
  if (!focus) return;
  $('step').querySelector('h2').focus({ preventScroll: true });
  // Στο κινητό: όσο διαλέγει ποσότητα, ημέρα και ώρα βλέπει και τη σκηνή που αλλάζει, μετά μόνο την προσφορά
  const top = $(['count', 'day', 'hour'].includes(flow()[now.step]) ? 'spot' : 'booking');
  if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
}

function go(to) {
  let notice = '';
  // Αν άλλαξε ποσότητα, ημέρα ή ώρα, η προσφορά μπορεί να μην ισχύει πια
  const deal = flow().indexOf('deal');
  if (now.chosen && to >= deal && !fits(now.chosen)) {
    notice = `Το «${now.chosen.title}» δεν ταιριάζει με αυτές τις επιλογές. Διαλέξτε κάτι από αυτά:`;
    now.chosen = null;
    now.reached = to = deal;
  }
  now.step = to;
  now.reached = Math.max(now.reached, to);
  render({ notice });
}

/* ---------- Slide ανάμεσα στα μαγαζιά ---------- */

$('shops').append(...SHOPS.map(({ name }, i) => make('button', { type: 'button', textContent: name, onclick: () => goShop(i) })));

function renderShop() {
  document.documentElement.dataset.shop = shop.id;
  $('title').textContent = shop.title;
  $('note').textContent = shop.note ?? 'Στήστε μια προσφορά και δείτε το κουπόνι της.';
  [...$('shops').children].forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  const tab = $('shops').children[index];
  $('shops').scrollTo({ left: tab.offsetLeft - ($('shops').clientWidth - tab.offsetWidth) / 2 });
}

// side: από πού έρχεται το νέο μαγαζί, 1 από δεξιά και -1 από αριστερά
function goShop(to, side = to > index ? 1 : -1) {
  to = (to + SHOPS.length) % SHOPS.length;
  if (to === index) return;
  index = to;
  shop = SHOPS[index];
  now = visits[index];
  scene?.setShop(index, side);
  renderShop();
  render({ focus: false, enter: side > 0 ? 'from-right' : 'from-left' });
}

$('before').onclick = () => goShop(index - 1, -1);
$('after').onclick = () => goShop(index + 1, 1);

// Σύρσιμο πάνω στη σκηνή, με δάχτυλο ή ποντίκι
let grab = null;
$('spot').addEventListener('pointerdown', (e) => { grab = e.target.closest('button') ? null : e; });
addEventListener('pointerup', (e) => {
  if (!grab) return;
  const dx = e.clientX - grab.clientX, dy = e.clientY - grab.clientY;
  grab = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) goShop(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});
addEventListener('pointercancel', () => { grab = null; });

renderShop();
render({ focus: false, enter: '' });

// Η σελίδα δουλεύει ολόκληρη και χωρίς τη σκηνή, αν η συσκευή δεν υποστηρίζει WebGL.
try {
  const [{ ShopScene }] = await Promise.all([import('./scene.js'), document.fonts.load('600 40px Commissioner', '20:30 τραπέζι')]);
  scene = new ShopScene($('scene'), $('spot'));
  scene.setCount(now.count, true);
  if (index === 0) show();
  $('scene').classList.add('ready');
  const { Bakery, Cafe, Patisserie, Mystery } = await import('./stages.js');
  scene.addStages([Bakery, Cafe, Patisserie, Mystery]);
  if (index) scene.setShop(index);
  show();
} catch (error) {
  console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
  $('scene').remove();
  scene = null;
}
