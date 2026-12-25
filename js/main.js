// Συνδέει τον τρισδιάστατο κόσμο με κουμπιά, λίστα και κράτηση.
import { BRAND, NIGHTS, FIRST_NIGHT } from './data.js';
import { setMuted } from './sound.js';

const $ = (id) => document.getElementById(id);
const sheet = $('sheet'), list = $('list');
let world = null;
let current = FIRST_NIGHT;
let currentDeal = null;
let sound = true;
let smashed = 0;

document.querySelector('[data-brand]').textContent = BRAND;

function say(text) { $('live').textContent = text; }

function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

function paintUi() {
  const night = NIGHTS[current];
  const root = document.documentElement.style;
  root.setProperty('--wall', night.wall);
  root.setProperty('--ink', night.ink);
  document.querySelector('meta[name=theme-color]').content = night.wall;
  [...$('nights').children].forEach((button, i) => {
    if (i === current) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    const open = world ? world.stateOf(i).broken.filter(Boolean).length : 0;
    button.querySelector('i').textContent = open ? `${open} από 5` : '';
  });
  $('sweep').hidden = !world || Boolean(world.intro) || !world.hasMess();
}

// Διάφανα κουμπιά πάνω από τα πιάτα, ώστε όλα να γίνονται και με πληκτρολόγιο
function placeTargets() {
  if (!world) return;
  const spots = world.screenSpots();
  const { broken, gold } = world.stateOf(current);
  const night = NIGHTS[current];
  const box = $('targets');
  while (box.children.length < 6) {
    const i = box.children.length;
    box.append(make('button', { type: 'button', onclick: () => world.activate(i) }));
  }
  [...box.children].forEach((button, i) => {
    const spot = spots[i];
    button.hidden = !spot || (i === 5 && !gold);
    if (!spot) return;
    Object.assign(button.style, { left: `${spot.x}px`, top: `${spot.y}px`, width: `${spot.r * 2}px`, height: `${spot.r * 2}px` });
    const deal = i === 5 ? night.gold : night.deals[i];
    if (world.intro) button.ariaLabel = 'Σπάσε το πρώτο πιάτο για να δεις τις προσφορές';
    else if (i === 5) button.ariaLabel = 'Σπάσε το χρυσό πιάτο για το κρυφό τραπέζι';
    else if (broken[i]) button.ariaLabel = `${deal.title}, ${deal.time}, ${deal.now} ευρώ αντί ${deal.old}. Δες το τραπέζι`;
    else button.ariaLabel = `Σπάσε το πιάτο: ${deal.title}, ${deal.old} ευρώ`;
  });
}

function refresh() { paintUi(); placeTargets(); }

function openSheet(deal) {
  currentDeal = deal;
  $('offer').hidden = false;
  $('done').hidden = true;
  $('sheetWhen').textContent = `${deal.night.dateText}, ${deal.time}`;
  $('sheetTitle').textContent = deal.title;
  $('sheetPlace').textContent = deal.gold ? `${deal.place}, κρυφό τραπέζι` : deal.place;
  $('sheetMenu').replaceChildren(...deal.menu.map((line) => make('li', { textContent: line })));
  $('sheetOld').textContent = `€${deal.old}`;
  $('sheetNow').textContent = `€${deal.now}`;
  if (deal.guest) showDone(deal);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

function showDone(deal) {
  $('offer').hidden = true;
  $('done').hidden = false;
  $('doneText').textContent = `${deal.title}, ${deal.night.dateText} στις ${deal.time}, στο όνομα ${deal.guest}. Είναι δοκιμή, οπότε κανένα εστιατόριο δεν σας περιμένει ακόμη.`;
}

$('book').addEventListener('submit', (event) => {
  event.preventDefault();
  const guest = $('guest').value.trim();
  if (!guest) { $('guest').value = ''; $('guest').reportValidity(); return; }
  currentDeal.guest = guest;
  showDone(currentDeal);
  $('done').querySelector('button').focus();
  world?.markBooked(currentDeal);
  refresh();
});

for (const dialog of [sheet, list]) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}

function buildList() {
  $('listBody').replaceChildren(...NIGHTS.map((night) => {
    const rows = night.deals.map((deal) => make('li', {}, make('button', { type: 'button', onclick: () => openSheet(deal) },
      make('span', { textContent: deal.time }),
      make('span', {}, deal.title, make('small', { textContent: deal.place })),
      make('s', { textContent: `€${deal.old}` }),
      make('b', { textContent: `€${deal.now}` }))));
    const section = make('section', {}, make('h3', { textContent: night.dateText }), make('ul', {}, ...rows));
    section.style.setProperty('--c', night.wall);
    section.style.setProperty('--i', night.ink);
    return section;
  }));
}

function buildNights() {
  NIGHTS.forEach((night, i) => {
    const button = make('button', { type: 'button', ariaLabel: night.dateText, onclick: () => world?.goTo(i) },
      make('b', { className: 'long', textContent: night.name }),
      make('b', { className: 'short', textContent: night.short }),
      make('span', { textContent: night.dateNumber }),
      make('i'));
    button.style.setProperty('--c', night.wall);
    button.style.setProperty('--i', night.ink);
    $('nights').append(button);
  });
}

$('openList').addEventListener('click', () => list.showModal());
$('sweep').addEventListener('click', () => { world.sweep(); $('sweep').hidden = true; say('Τα πιάτα ξανακρεμάστηκαν'); setTimeout(refresh, 1600); });
$('sound').addEventListener('click', () => {
  sound = !sound;
  setMuted(!sound);
  $('sound').textContent = `Ήχος: ${sound ? 'ναι' : 'όχι'}`;
  $('sound').setAttribute('aria-pressed', String(sound));
});
addEventListener('keydown', (event) => {
  if (sheet.open || list.open || !world) return;
  if (event.key === 'ArrowRight') world.goTo(current + 1);
  if (event.key === 'ArrowLeft') world.goTo(current - 1);
});

const HINTS = {
  first: "Αυτά είναι τα τραπέζια της βραδιάς. Σπάσε όποιο σου ανοίγει την όρεξη.",
  price: 'Από πίσω βγήκε το τραπέζι σου με τη νέα τιμή. Πάτα το για να το κρατήσεις.',
  all: 'Σπάσε και τα πέντε, και θα βγει ένα κρυφό τραπέζι.',
  gold: 'Τα έσπασες όλα. Πάτα το χρυσό πιάτο για το κρυφό τραπέζι.',
};

const events = {
  intro() { $('hint').textContent = HINTS.first; refresh(); },
  smash(deal) {
    if (deal && !deal.gold) {
      smashed++;
      $('hint').textContent = smashed > 2 ? HINTS.all : HINTS.price;
      say(`${deal.title}: ${deal.now} ευρώ αντί ${deal.old}`);
    }
    queueMicrotask(refresh);
  },
  open: openSheet,
  complete() {
    const opa = $('opa');
    opa.classList.remove('on');
    void opa.offsetWidth;
    opa.classList.add('on');
    $('hint').textContent = HINTS.gold;
    say('Ώπα! Κατεβαίνει το κρυφό τραπέζι');
    const wait = setInterval(() => { if (world.stateOf(current).gold) { clearInterval(wait); refresh(); } }, 400);
  },
  bay(index) { current = index; refresh(); },
};

// Αν δεν υπάρχει WebGL, η λίστα γίνεται όλο το σάιτ.
function flatVersion() {
  document.body.classList.add('flat');
  $('stage').remove();
  $('nights').hidden = true;
  $('hint').textContent = 'Η συσκευή σου δεν δείχνει τρισδιάστατα πιάτα. Δες τα τραπέζια σε λίστα.';
  list.showModal();
}

buildNights();
buildList();
paintUi();

try {
  const [{ World }] = await Promise.all([
    import('./world.js'),
    document.fonts.load('40px "Dela Gothic One"', 'ΣΠΑΣΕ'),
    document.fonts.load('40px "Dela Gothic One"', '€45'),
  ]);
  world = new World($('stage'), current, events);
  refresh();
  addEventListener('resize', () => { world.layout(); placeTargets(); });
} catch (error) {
  console.error(error);
  flatVersion();
}
