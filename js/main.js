// Η κράτηση σε στάδια: άτομα, ημέρα, ώρα, τραπέζι, όνομα.
import { BRAND, DAYS, HOURS, PARTIES, menuFor } from './data.js';

const $ = (id) => document.getElementById(id);
const PEOPLE = 0, DAY = 1, HOUR = 2, TABLE = 3, NAME = 4;
let people = 2;
let day = DAYS[0];
let hour = 19;
let chosen = null; // το τραπέζι που διάλεξε ο επισκέπτης
let guest = '';
let booked = false;
let step = PEOPLE;
let reached = PEOPLE; // το πιο μακρινό στάδιο που έχει ανοίξει
let scene = null;

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

const clock = (h) => `${h}:00`;
const fits = (deal, h = hour) => deal.max >= people && deal.from <= h && deal.to >= h;
const available = () => day.deals.filter((deal) => fits(deal));

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

// Το τρισδιάστατο τραπέζι δείχνει την παρέα και το φως της ώρας
function show(h = hour) {
  if (!scene) return;
  scene.setParty(people);
  scene.setCard(clock(h), people);
  scene.setHour(h);
}

const heading = (text) => make('h2', { tabIndex: -1, textContent: text });
const move = (...extra) => make('div', { className: 'move' },
  ...(step > PEOPLE ? [make('button', { type: 'button', className: 'back', textContent: 'Πίσω', onclick: () => go(step - 1) })] : []), ...extra);
const next = () => make('button', { type: 'button', className: 'primary', textContent: 'Συνέχεια', onclick: () => go(step + 1) });

// Κουμπί επιλογής: το πάτημα φαίνεται αμέσως στο τραπέζι, χωρίς να αλλάξει στάδιο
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

// Κάτοψη του τραπεζιού για κάθε παρέα: μισό μήκος, μισό πλάτος, στρογγύλεμα και οι καρέκλες ως [x, y, μοίρες]
const around = (r, ...degrees) => degrees.map((d) => [Math.cos(d * Math.PI / 180) * r, Math.sin(d * Math.PI / 180) * r, d]);
const sides = (half, ...xs) => [[half, 0, 0], [-half, 0, 180], ...xs.flatMap((x) => [[x, 11, 90], [x, -11, 270]])];
const PLANS = {
  2: [10, 10, 10, around(10, 0, 180)],
  3: [11, 11, 11, around(11, 22, 158, 270)],
  4: [12, 12, 5, around(12, 0, 90, 180, 270)],
  5: [14, 14, 14, around(14, 69, 141, 213, 285, 357)],
  6: [18, 11, 4, sides(18, -7, 7)],
  8: [25, 11, 4, sides(25, -13, 0, 13)],
};

function plan(n) {
  const [w, h, corner, seats] = PLANS[n];
  const box = make('span', { className: 'plan', ariaHidden: 'true' });
  box.innerHTML = `<svg viewBox="-34 -22 68 44"><rect x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="${corner}"/>${
    seats.map(([x, y, turn]) => `<path d="M4.5 -4Q7.5 0 4.5 4" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})"/>`).join('')}</svg>`;
  return box;
}

const peopleView = () => [
  heading('Πόσοι θα είστε;'),
  make('div', { className: 'pick people' }, ...PARTIES.map((n) => option(`${n} άτομα`, n === people, () => { people = n; }, plan(n), make('b', { textContent: n })))),
  move(next()),
];

const dayView = () => [
  heading('Ποια ημέρα;'),
  make('div', { className: 'pick days' }, ...DAYS.map((d) => {
    const from = Math.min(...d.deals.filter((deal) => deal.max >= people).map((deal) => deal.now));
    return option(`${d.dateText}, από ${from} ευρώ το άτομο`, d === day, () => { day = d; }, make('span', { className: 'long', textContent: d.name }), make('span', { className: 'short', textContent: d.short }),
      make('b', { textContent: d.dateNumber }), make('span', { className: 'long', textContent: d.month }), make('span', { className: 'from', textContent: `από €${from}` }));
  })),
  move(next()),
];

function hourView() {
  const parts = HOURS.map(({ name, hours }) => make('div', { className: 'part' },
    make('span', { textContent: name }),
    ...hours.map((h) => {
      const button = option(clock(h), h === hour, () => { hour = h; }, clock(h));
      button.disabled = !day.deals.some((deal) => fits(deal, h));
      button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !button.disabled) show(h); });
      return button;
    })));
  const grid = make('div', { className: 'pick' }, ...parts);
  grid.addEventListener('pointerleave', () => show());
  return [heading('Τι ώρα;'), grid, move(next())];
}

function tableView(notice) {
  const rows = available().map((deal) => make('button', { type: 'button', className: 'offer', onclick: () => { chosen = deal; go(NAME); } },
    make('span', { className: 'what' }, make('strong', { textContent: deal.title }), make('small', { textContent: deal.place })),
    make('span', { className: 'cost' },
      make('span', {}, make('s', { ariaLabel: `από ${deal.old} ευρώ`, textContent: `€${deal.old}` }), ' ', make('b', { textContent: `€${deal.now}` })),
      make('small', { textContent: 'το άτομο' })),
    make('span', { className: 'go' }, make('span', { textContent: 'Επιλογή' }))));
  if (!rows.length) notice = `Δεν υπάρχει τραπέζι για ${people} άτομα στις ${clock(hour)}. Δοκιμάστε άλλη ώρα.`;
  return [heading('Ποιο τραπέζι;'), ...(notice ? [make('p', { className: 'notice', textContent: notice })] : []), ...rows, move()];
}

function nameView() {
  const deal = chosen;
  const input = make('input', { id: 'guest', name: 'guest', autocomplete: 'name', maxLength: 40, required: true, value: guest });
  input.addEventListener('input', () => { guest = input.value; });
  const form = make('form', {},
    make('label', { htmlFor: 'guest', textContent: 'Σε ποιο όνομα;' }),
    make('div', { className: 'line' }, input, make('button', { className: 'primary', type: 'submit', textContent: `Κράτηση για €${deal.now * people}` })),
    make('p', { className: 'fine', textContent: 'Δοκιμαστική λειτουργία. Δεν γίνεται πληρωμή και δεν στέλνονται στοιχεία.' }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    guest = input.value.trim();
    if (!guest) { input.value = ''; input.reportValidity(); return; }
    booked = true;
    render();
  });
  return [make('div', { className: 'paper' },
    make('div', { className: 'top' }, heading(deal.title), make('button', { type: 'button', className: 'back', textContent: 'Άλλο τραπέζι', onclick: () => go(TABLE) })),
    make('p', { className: 'when', textContent: `${deal.place}, ${day.dateText} στις ${clock(hour)}` }),
    make('ul', { className: 'menu' }, ...menuFor(deal, people).map((line) => make('li', { textContent: line }))),
    make('p', { className: 'sum' }, make('span', { textContent: `${people} άτομα με €${deal.now} το άτομο` }), make('b', { textContent: `€${deal.now * people}` })),
    form)];
}

const doneView = () => [make('div', { className: 'paper' },
  heading('Το τραπέζι σας κρατήθηκε'),
  make('p', { className: 'when', textContent: `${chosen.title}, ${chosen.place}` }),
  make('p', { className: 'big', ariaHidden: 'true', textContent: clock(hour) }),
  make('dl', {},
    make('dt', { textContent: 'Πότε' }), make('dd', { textContent: `${day.dateText} στις ${clock(hour)}` }),
    make('dt', { textContent: 'Άτομα' }), make('dd', { textContent: people }),
    make('dt', { textContent: 'Όνομα' }), make('dd', { textContent: guest }),
    make('dt', { textContent: 'Σύνολο' }), make('dd', { textContent: `€${chosen.now * people}` })),
  make('p', { className: 'fine', textContent: 'Είναι δοκιμή: δεν χρεωθήκατε και κανένα εστιατόριο δεν έχει ειδοποιηθεί.' }),
  make('button', { type: 'button', className: 'primary', textContent: 'Νέα κράτηση', onclick: () => { booked = false; chosen = null; reached = PEOPLE; go(PEOPLE); } }))];

const NAMES = ['Άτομα', 'Ημέρα', 'Ώρα', 'Τραπέζι', 'Όνομα'];
$('steps').append(...NAMES.map((name, i) => make('li', {}, make('button', { type: 'button', onclick: () => go(i) }, make('span', { textContent: `${i + 1}. ${name}` }), make('b')))));

// Η γραμμή με τα στάδια γράφει ό,τι έχει ήδη διαλέξει ο επισκέπτης και γυρνάει πίσω σε αυτό
function renderSteps() {
  const values = [people, `${day.short} ${day.dateNumber}`, clock(hour), chosen && available().includes(chosen) ? `€${chosen.now * people}` : '', ''];
  $('steps').hidden = booked;
  $('steps').querySelectorAll('button').forEach((button, i) => {
    button.disabled = i > reached;
    if (i === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.querySelector('b').textContent = i <= reached ? values[i] : '';
  });
}

function render({ notice = '', focus = true } = {}) {
  const views = [peopleView, dayView, hourView, () => tableView(notice), nameView];
  $('step').replaceChildren(...(booked ? doneView() : views[step]()));
  renderSteps();
  show();
  if (!focus) return;
  $('step').classList.add('enter');
  $('step').querySelector('h2').focus({ preventScroll: true });
  // Στο κινητό: όσο διαλέγει άτομα, ημέρα και ώρα βλέπει και το τραπέζι που αλλάζει, μετά μόνο την κράτηση
  const top = $(step <= HOUR ? 'spot' : 'booking');
  if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
}

function go(to) {
  let notice = '';
  // Αν άλλαξε παρέα, ημέρα ή ώρα, το τραπέζι μπορεί να μην ισχύει πια
  if (chosen && to >= TABLE && !available().includes(chosen)) {
    notice = `Το «${chosen.title}» δεν είναι διαθέσιμο με αυτές τις επιλογές. Διαλέξτε ένα από αυτά:`;
    chosen = null;
    reached = to = TABLE;
  }
  step = to;
  reached = Math.max(reached, step);
  render({ notice });
}

render({ focus: false });

// Η σελίδα δουλεύει ολόκληρη και χωρίς τη σκηνή, αν η συσκευή δεν υποστηρίζει WebGL.
try {
  const [{ TableScene }] = await Promise.all([import('./scene.js'), document.fonts.load('600 40px Commissioner', '20:30 τραπέζι')]);
  scene = new TableScene($('scene'), $('spot'));
  scene.setParty(people, true);
  show();
  $('scene').classList.add('ready');
} catch (error) {
  console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
  $('scene').remove();
}
