// Επιλογή παρέας, βραδιάς και ώρας, λίστα προσφορών και δοκιμαστική κράτηση.
import { BRAND, NIGHTS, FIRST_NIGHT, PARTIES, menuFor } from './data.js';

const $ = (id) => document.getElementById(id);
const START = 19 * 60 + 30, END = 22 * 60;
let night = NIGHTS[FIRST_NIGHT];
let from = START;
let people = 2;
let scene = null;

for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;

const clock = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
const minutesOf = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
const count = (n) => (n === 1 ? '1 τραπέζι' : `${n} τραπέζια`);

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

const found = () => night.deals
  .filter((deal) => minutesOf(deal.time) >= from && deal.max >= people)
  .sort((a, b) => minutesOf(a.time) - minutesOf(b.time));

function bookingForm(deal) {
  const id = `guest-${night.day}-${deal.time.replace(':', '')}`;
  const input = make('input', { id, name: 'guest', autocomplete: 'name', maxLength: 40, required: true });
  const form = make('form', {},
    make('label', { htmlFor: id, textContent: 'Όνομα κράτησης' }),
    input,
    make('button', { className: 'primary', type: 'submit', textContent: `Κράτηση για €${deal.now * people}` }),
    make('p', { className: 'fine', textContent: 'Δοκιμαστική λειτουργία. Δεν γίνεται πληρωμή και δεν στέλνονται στοιχεία.' }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const guest = input.value.trim();
    if (!guest) { input.value = ''; input.reportValidity(); return; }
    deal.booking = { guest, people };
    const done = confirmation(deal);
    form.replaceWith(done);
    done.focus();
  });
  return form;
}

function confirmation(deal) {
  return make('div', { className: 'done', tabIndex: -1 },
    make('strong', { textContent: 'Η δοκιμαστική κράτηση καταχωρίστηκε' }),
    make('p', { textContent: `${deal.night.dateText}, ${deal.time}, ${deal.booking.people} άτομα, στο όνομα ${deal.booking.guest}. Δεν έχει ειδοποιηθεί κάποιο εστιατόριο.` }));
}

function dealRow(deal, open) {
  const summary = make('summary', {},
    make('span', { className: 'time', textContent: deal.time }),
    make('span', { className: 'what' }, make('strong', { textContent: deal.title }), make('small', { textContent: deal.place })),
    make('span', { className: 'cost' }, make('s', { ariaLabel: `Από ${deal.old} ευρώ`, textContent: `€${deal.old}` }), make('b', { textContent: `€${deal.now}` }), make('small', { textContent: 'το άτομο' })));
  const row = make('details', { name: 'deal', open }, summary,
    make('div', { className: 'inside' },
      make('div', {},
        make('h3', { textContent: 'Περιλαμβάνονται' }),
        make('ul', {}, ...menuFor(deal, people).map((line) => make('li', { textContent: line }))),
        make('p', { className: 'sum' }, `Σύνολο για ${people} άτομα: `, make('b', { textContent: `€${deal.now * people}` }))),
      deal.booking ? confirmation(deal) : bookingForm(deal)));
  row.addEventListener('toggle', () => { if (row.open) scene?.setCard(deal.time, people); });
  return row;
}

function render() {
  const deals = found();
  for (const group of document.querySelectorAll('[data-nights]')) {
    [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(NIGHTS[i] === night)));
  }
  for (const group of document.querySelectorAll('[data-parties]')) {
    [...group.children].forEach((button, i) => button.setAttribute('aria-pressed', String(PARTIES[i] === people)));
  }
  const time = clock(from);
  $('hourValue').textContent = time;
  $('hour').value = from;
  $('hour').setAttribute('aria-valuetext', `από τις ${time}`);
  $('hour').style.setProperty('--fill', `${((from - START) / (END - START)) * 100}%`);
  $('see').textContent = deals.length ? `Δείτε ${count(deals.length)}` : 'Δείτε όλη τη βραδιά';
  $('listTitle').textContent = night.dateText;
  $('listCount').textContent = `${count(deals.length)} για ${people} άτομα${from > START ? `, από τις ${time} και μετά` : ''}`;
  $('all').hidden = from === START;
  $('deals').replaceChildren(...(deals.length
    ? deals.map((deal, i) => dealRow(deal, i === 0))
    : [make('p', { className: 'empty', textContent: `Δεν υπάρχει τραπέζι για ${people} άτομα από τις ${time} και μετά. Δοκιμάστε νωρίτερα ή άλλη μέρα.` })]));
  scene?.setParty(people);
  scene?.setCard(time, people);
  scene?.setEvening((from - START) / (END - START));
}

for (const group of document.querySelectorAll('[data-nights]')) {
  group.append(...NIGHTS.map((n) => make('button', { type: 'button', ariaLabel: n.dateText, onclick: () => { night = n; render(); } },
    make('span', { className: 'long', textContent: n.name }), make('span', { className: 'short', textContent: n.short }), make('b', { textContent: n.dateNumber }))));
}
for (const group of document.querySelectorAll('[data-parties]')) {
  group.append(...PARTIES.map((n) => make('button', { type: 'button', ariaLabel: `${n} άτομα`, textContent: n, onclick: () => { people = n; render(); } })));
}
$('hour').addEventListener('input', (event) => { from = Number(event.target.value); render(); });
$('all').addEventListener('click', () => { from = START; render(); });
$('see').addEventListener('click', () => { if (!found().length) { from = START; render(); } });

render();

// Η σελίδα δουλεύει ολόκληρη και χωρίς τη σκηνή, αν η συσκευή δεν υποστηρίζει WebGL.
try {
  const [{ TableScene }] = await Promise.all([import('./scene.js'), document.fonts.load('600 40px Commissioner', '20:30 τραπέζι')]);
  scene = new TableScene($('scene'), $('spot'));
  scene.setParty(people, true);
  scene.setCard(clock(from), people);
  scene.setEvening((from - START) / (END - START));
  $('scene').classList.add('ready');
} catch (error) {
  console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
  $('scene').remove();
}
