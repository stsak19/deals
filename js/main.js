// Η κράτηση γίνεται όλη στην ίδια κάρτα: άτομα, βραδιά, τραπέζι, όνομα.
import { BRAND, NIGHTS, FIRST_NIGHT, PARTIES, menuFor } from './data.js';

const $ = (id) => document.getElementById(id);
const START = 19 * 60 + 30, END = 22 * 60;
let night = NIGHTS[FIRST_NIGHT];
let people = 2;
let chosen = null; // το τραπέζι που διάλεξε ο επισκέπτης
let booked = false;
let guest = '';
let scene = null;

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

const minutesOf = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

const available = () => night.deals
  .filter((deal) => deal.max >= people)
  .sort((a, b) => minutesOf(a.time) - minutesOf(b.time));

// Το τρισδιάστατο τραπέζι δείχνει την ώρα και το φως της προσφοράς
function show(deal) {
  if (!deal || !scene) return;
  scene.setCard(deal.time, people);
  scene.setEvening((minutesOf(deal.time) - START) / (END - START));
}

function listView(notice) {
  const deals = available();
  const rows = deals.map((deal) => {
    const row = make('button', { type: 'button', className: 'offer', onclick: () => choose(deal) },
      make('span', { className: 'time', textContent: deal.time }),
      make('span', { className: 'what' }, make('strong', { textContent: deal.title }), make('small', { textContent: deal.place })),
      make('span', { className: 'cost' },
        make('span', {}, make('s', { ariaLabel: `από ${deal.old} ευρώ`, textContent: `€${deal.old}` }), ' ', make('b', { textContent: `€${deal.now}` })),
        make('small', { textContent: 'το άτομο' })),
      make('span', { className: 'go' }, make('span', { textContent: 'Επιλογή' })));
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(deal); });
    row.addEventListener('focus', () => show(deal));
    return row;
  });
  return [
    make('h2', { tabIndex: -1, textContent: 'Ποιο τραπέζι θέλετε;' }),
    ...(notice ? [make('p', { className: 'notice', textContent: notice })] : []),
    ...(rows.length ? rows : [make('p', { className: 'notice', textContent: `Δεν υπάρχει τραπέζι για ${people} άτομα αυτή τη βραδιά. Δοκιμάστε άλλη μέρα.` })]),
  ];
}

function bookingView() {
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
    render({ focus: true });
  });
  return [
    make('button', { type: 'button', className: 'back', textContent: 'Άλλο τραπέζι', onclick: back }),
    make('h2', { tabIndex: -1, textContent: deal.title }),
    make('p', { className: 'when', textContent: `${deal.place}, ${night.dateText} στις ${deal.time}` }),
    make('p', { className: 'menu', textContent: menuFor(deal, people).map((line, i) => (i ? line[0].toLocaleLowerCase('el') + line.slice(1) : line)).join(', ') }),
    make('p', { className: 'sum' }, `${people} άτομα με €${deal.now} το άτομο: `, make('b', { textContent: `€${deal.now * people}` })),
    form,
  ];
}

function doneView() {
  return [
    make('h2', { tabIndex: -1, textContent: 'Το τραπέζι σας κρατήθηκε' }),
    make('p', { className: 'when', textContent: `${chosen.title}, ${chosen.place}` }),
    make('dl', {},
      make('dt', { textContent: 'Πότε' }), make('dd', { textContent: `${night.dateText} στις ${chosen.time}` }),
      make('dt', { textContent: 'Άτομα' }), make('dd', { textContent: people }),
      make('dt', { textContent: 'Όνομα' }), make('dd', { textContent: guest }),
      make('dt', { textContent: 'Σύνολο' }), make('dd', { textContent: `€${chosen.now * people}` })),
    make('p', { className: 'fine', textContent: 'Είναι δοκιμή: δεν χρεωθήκατε και κανένα εστιατόριο δεν έχει ειδοποιηθεί.' }),
    make('button', { type: 'button', className: 'primary', textContent: 'Νέα κράτηση', onclick: back }),
  ];
}

function render({ notice = '', focus = false } = {}) {
  [...$('parties').children].forEach((button, i) => button.setAttribute('aria-pressed', String(PARTIES[i] === people)));
  [...$('nights').children].forEach((button, i) => button.setAttribute('aria-pressed', String(NIGHTS[i] === night)));
  $('step').replaceChildren(...(booked ? doneView() : chosen ? bookingView() : listView(notice)));
  if (focus) {
    $('step').querySelector('h2').focus({ preventScroll: true });
    // Στο κινητό η αρχή του βήματος μπορεί να έχει μείνει πάνω από την οθόνη
    if ($('step').getBoundingClientRect().top < 0) $('step').scrollIntoView({ block: 'start' });
  }
  scene?.setParty(people);
  show(chosen ?? available()[0]);
}

function choose(deal) {
  chosen = deal;
  render({ focus: true });
}

function back() {
  const last = chosen;
  chosen = null;
  booked = false;
  render();
  ($('step').querySelectorAll('.offer')[available().indexOf(last)] ?? $('step').querySelector('h2')).focus({ preventScroll: true });
}

function setPeople(n) {
  people = n;
  let notice = '';
  if (booked) { booked = false; chosen = null; }
  if (chosen && chosen.max < n) {
    notice = `«${chosen.title}»: έως ${chosen.max} άτομα. Αυτά χωράνε την παρέα σας:`;
    chosen = null;
  }
  render({ notice });
}

function setNight(n) {
  night = n;
  chosen = null;
  booked = false;
  render();
}

$('parties').append(...PARTIES.map((n) => make('button', { type: 'button', ariaLabel: `${n} άτομα`, textContent: n, onclick: () => setPeople(n) })));
$('nights').append(...NIGHTS.map((n) => make('button', { type: 'button', ariaLabel: n.dateText, onclick: () => setNight(n) },
  make('span', { className: 'long', textContent: n.name }), make('span', { className: 'short', textContent: n.short }), make('b', { textContent: n.dateNumber }))));

render();

// Η σελίδα δουλεύει ολόκληρη και χωρίς τη σκηνή, αν η συσκευή δεν υποστηρίζει WebGL.
try {
  const [{ TableScene }] = await Promise.all([import('./scene.js'), document.fonts.load('600 40px Commissioner', '20:30 τραπέζι')]);
  scene = new TableScene($('scene'), $('spot'));
  scene.setParty(people, true);
  show(chosen ?? available()[0]);
  $('scene').classList.add('ready');
} catch (error) {
  console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
  $('scene').remove();
}
