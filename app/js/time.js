// Ημέρες, ώρες και πότε ισχύει κάθε προσφορά. Κάθε κουπόνι ισχύει για μία ώρα.
const DAY_NAMES = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
const MONTHS = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];

export const AHEAD = 7; // πόσες ημέρες μπροστά δίνουμε κουπόνια
const LAST_CALL = 30; // λεπτά: μέχρι πότε δίνεται κουπόνι για την ώρα που τρέχει

const pad = (n) => String(n).padStart(2, '0');
export const clock = (h) => `${pad(h % 24)}:00`;
export const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const dateOf = (key, hour = 0) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour); };

export function nextDays(now = new Date()) {
  return Array.from({ length: AHEAD }, (_, i) => keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));
}

export function dayWord(key, now = new Date()) {
  const i = nextDays(now).indexOf(key);
  return i === 0 ? 'Σήμερα' : i === 1 ? 'Αύριο' : DAY_NAMES[dateOf(key).getDay()];
}
export const dayNumber = (key) => dateOf(key).getDate();
export const monthName = (key) => MONTHS[dateOf(key).getMonth()];
export const dayText = (key) => `${DAY_NAMES[dateOf(key).getDay()]} ${dayNumber(key)} ${monthName(key)}`;

// Οι ώρες που μπορεί ακόμα να πάρει κάποιος για μια προσφορά σε μια ημέρα
export function hoursFor(offer, key, now = new Date()) {
  if (offer.days && !offer.days.includes(dateOf(key).getDay())) return [];
  const hours = Array.from({ length: offer.to - offer.from + 1 }, (_, i) => offer.from + i);
  return hours.filter((h) => dateOf(key, h).getTime() + LAST_CALL * 60000 > now.getTime());
}

export function soonest(offer, days = nextDays(), now = new Date()) {
  for (const day of days) {
    const [hour] = hoursFor(offer, day, now);
    if (hour !== undefined) return { day, hour, at: dateOf(day, hour).getTime() };
  }
  return null;
}
