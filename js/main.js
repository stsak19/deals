// Ένα μαγαζί τη φορά στο slide, και για το καθένα η ίδια κράτηση σε στάδια: πόσα, ημέρα, ώρα, προσφορά, όνομα.
import { BRAND, DAYS, SHOPS, menuFor } from './data.js';

const $ = (id) => document.getElementById(id);
const COUNT = 0, DAY = 1, HOUR = 2, DEAL = 3, NAME = 4;
// Κάθε μαγαζί θυμάται τις δικές του επιλογές. reached: το πιο μακρινό στάδιο που έχει ανοίξει.
const visits = SHOPS.map((shop) => ({ count: shop.count, day: DAYS[0], hour: shop.hour, chosen: null, booked: false, step: COUNT, reached: COUNT }));
let index = 0;
let shop = SHOPS[0];
let now = visits[0];
let guest = '';
let scene = null;

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

const clock = (h) => `${h}:00`;
const euro = (value) => `€${Number.isInteger(+value.toFixed(2)) ? +value.toFixed(2) : value.toFixed(2).replace('.', ',')}`;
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
  ...(now.step > COUNT ? [make('button', { type: 'button', className: 'back', textContent: 'Πίσω', onclick: () => go(now.step - 1) })] : []), ...extra);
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
};

function drawing(n) {
  const holder = make('span', { className: 'plan', ariaHidden: 'true' });
  holder.innerHTML = `<svg viewBox="-34 -22 68 44">${DRAWINGS[shop.id](n)}</svg>`;
  return holder;
}

const countView = () => [
  heading(shop.ask),
  make('div', { className: 'pick people' }, ...shop.counts.map((n) => option(shop.amount(n), n === now.count, () => { now.count = n; }, drawing(n), make('b', { textContent: n })))),
  move(next()),
];

const dayView = () => [
  heading('Ποια ημέρα;'),
  make('div', { className: 'pick days' }, ...DAYS.map((d) => {
    const from = euro(Math.min(...shop.deals.filter((deal) => onDay(deal, d) && deal.max >= now.count).map((deal) => deal.now)));
    return option(`${d.dateText}, από ${from} ${shop.each}`, d === now.day, () => { now.day = d; }, make('span', { className: 'long', textContent: d.name }), make('span', { className: 'short', textContent: d.short }),
      make('b', { textContent: d.dateNumber }), make('span', { className: 'long', textContent: d.month }), make('span', { className: 'from', textContent: `από ${from}` }));
  })),
  move(next()),
];

function hourView() {
  const parts = shop.hours.map(({ name, hours }) => make('div', { className: 'part' },
    make('span', { textContent: name }),
    ...hours.map((h) => {
      const button = option(clock(h), h === now.hour, () => { now.hour = h; }, clock(h));
      button.disabled = !shop.deals.some((deal) => fits(deal, h));
      button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !button.disabled) show(h); });
      return button;
    })));
  const grid = make('div', { className: 'pick' }, ...parts);
  grid.addEventListener('pointerleave', () => show());
  return [heading(shop.askHour), grid, move(next())];
}

function dealView(notice) {
  const rows = available().map((deal) => make('button', { type: 'button', className: 'offer', onclick: () => { now.chosen = deal; go(NAME); } },
    make('span', { className: 'what' }, make('strong', { textContent: deal.title }), make('small', { textContent: deal.place })),
    make('span', { className: 'cost' },
      make('span', {}, make('s', { ariaLabel: `από ${euro(deal.old)}`, textContent: euro(deal.old) }), ' ', make('b', { textContent: euro(deal.now) })),
      make('small', { textContent: shop.each })),
    make('span', { className: 'go' }, make('span', { textContent: 'Επιλογή' }))));
  if (!rows.length) notice = `Δεν υπάρχει προσφορά για ${shop.amount(now.count)} στις ${clock(now.hour)}. Δοκιμάστε άλλη ώρα.`;
  return [heading(shop.askDeal), ...(notice ? [make('p', { className: 'notice', textContent: notice })] : []), ...rows, move()];
}

function nameView() {
  const deal = now.chosen;
  const input = make('input', { id: 'guest', name: 'guest', autocomplete: 'name', maxLength: 40, required: true, value: guest });
  input.addEventListener('input', () => { guest = input.value; });
  const form = make('form', {},
    make('label', { htmlFor: 'guest', textContent: 'Σε ποιο όνομα;' }),
    make('div', { className: 'line' }, input, make('button', { className: 'primary', type: 'submit', textContent: `Κράτηση για ${total()}` })),
    make('p', { className: 'fine', textContent: 'Δοκιμαστική λειτουργία. Δεν γίνεται πληρωμή και δεν στέλνονται στοιχεία.' }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    guest = input.value.trim();
    if (!guest) { input.value = ''; input.reportValidity(); return; }
    now.booked = true;
    render();
  });
  return [make('div', { className: 'paper' },
    make('div', { className: 'top' }, heading(deal.title), make('button', { type: 'button', className: 'back', textContent: shop.other, onclick: () => go(DEAL) })),
    make('p', { className: 'when', textContent: `${deal.place}, ${now.day.dateText} στις ${clock(now.hour)}` }),
    make('ul', { className: 'menu' }, ...menuFor(deal, now.count).map((line) => make('li', { textContent: line }))),
    make('p', { className: 'sum' }, make('span', { textContent: `${shop.amount(now.count)} με ${euro(deal.now)} ${shop.each}` }), make('b', { textContent: total() })),
    form)];
}

const doneView = () => [make('div', { className: 'paper' },
  heading(shop.done),
  make('p', { className: 'when', textContent: `${now.chosen.title}, ${now.chosen.place}` }),
  make('p', { className: 'big', ariaHidden: 'true', textContent: clock(now.hour) }),
  make('dl', {},
    make('dt', { textContent: 'Πότε' }), make('dd', { textContent: `${now.day.dateText} στις ${clock(now.hour)}` }),
    make('dt', { textContent: shop.steps[COUNT] }), make('dd', { textContent: now.count }),
    make('dt', { textContent: 'Όνομα' }), make('dd', { textContent: guest }),
    make('dt', { textContent: 'Σύνολο' }), make('dd', { textContent: total() })),
  make('p', { className: 'fine', textContent: 'Είναι δοκιμή: δεν χρεωθήκατε και κανένα κατάστημα δεν έχει ειδοποιηθεί.' }),
  make('button', { type: 'button', className: 'primary', textContent: 'Νέα κράτηση', onclick: () => { Object.assign(now, { booked: false, chosen: null, reached: COUNT }); go(COUNT); } }))];

$('steps').append(...shop.steps.map((_, i) => make('li', {}, make('button', { type: 'button', onclick: () => go(i) }, make('span'), make('b')))));

// Η γραμμή με τα στάδια γράφει ό,τι έχει ήδη διαλέξει ο επισκέπτης και γυρνάει πίσω σε αυτό
function renderSteps() {
  const values = [now.count, `${now.day.short} ${now.day.dateNumber}`, clock(now.hour), now.chosen && fits(now.chosen) ? total() : '', ''];
  $('steps').hidden = now.booked;
  $('steps').querySelectorAll('button').forEach((button, i) => {
    button.disabled = i > now.reached;
    if (i === now.step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.querySelector('span').textContent = `${i + 1}. ${shop.steps[i]}`;
    button.querySelector('b').textContent = i <= now.reached ? values[i] : '';
  });
}

function render({ notice = '', focus = true, enter = 'enter' } = {}) {
  const views = [countView, dayView, hourView, () => dealView(notice), nameView];
  $('step').className = enter;
  $('step').replaceChildren(...(now.booked ? doneView() : views[now.step]()));
  renderSteps();
  show();
  if (!focus) return;
  $('step').querySelector('h2').focus({ preventScroll: true });
  // Στο κινητό: όσο διαλέγει ποσότητα, ημέρα και ώρα βλέπει και τη σκηνή που αλλάζει, μετά μόνο την κράτηση
  const top = $(now.step <= HOUR ? 'spot' : 'booking');
  if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
}

function go(to) {
  let notice = '';
  // Αν άλλαξε ποσότητα, ημέρα ή ώρα, η προσφορά μπορεί να μην ισχύει πια
  if (now.chosen && to >= DEAL && !fits(now.chosen)) {
    notice = `Το «${now.chosen.title}» δεν είναι διαθέσιμο με αυτές τις επιλογές. Διαλέξτε κάτι από αυτά:`;
    now.chosen = null;
    now.reached = to = DEAL;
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
  const { Bakery, Cafe, Patisserie } = await import('./stages.js');
  scene.addStages([Bakery, Cafe, Patisserie]);
  if (index) scene.setShop(index);
  show();
} catch (error) {
  console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
  $('scene').remove();
  scene = null;
}
