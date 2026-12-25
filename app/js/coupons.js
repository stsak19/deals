// Τα κουπόνια του πελάτη. Μένουν μόνο σε αυτή τη συσκευή, μέχρι να μπει κοινή βάση με τα καταστήματα.
import { dateOf } from './time.js';

const KEY = 'stromeno.coupons';
// Μόνο χαρακτήρες που γράφονται ίδια στα ελληνικά και τα λατινικά, χωρίς όσα μπερδεύονται μεταξύ τους
const LETTERS = 'ABEHKMNPTXYZ', DIGITS = '23456789';

let memory = [];
export function all() {
  try { memory = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { /* χωρίς αποθήκευση κρατάει όσο είναι ανοιχτή η σελίδα */ }
  return memory;
}
function save(list) {
  memory = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}

const pick = (set) => set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length];
function newCode() {
  const taken = new Set(all().map((c) => c.code));
  let code;
  do code = pick(LETTERS) + pick(LETTERS) + pick(DIGITS) + pick(DIGITS) + pick(LETTERS) + pick(DIGITS); while (taken.has(code));
  return code;
}

export const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;
export const startOf = (c) => dateOf(c.day, c.hour).getTime();
export const endOf = (c) => dateOf(c.day, c.hour + 1).getTime();
export const stateOf = (c, now = Date.now()) => (c.used ? 'used' : endOf(c) <= now ? 'expired' : 'active');

export const find = (code) => all().find((c) => c.code === code);
export const active = () => all().filter((c) => stateOf(c) === 'active').sort((a, b) => startOf(a) - startOf(b));
export const past = () => all().filter((c) => stateOf(c) !== 'active').sort((a, b) => startOf(b) - startOf(a));
export const holding = (shop, offer) => active().find((c) => c.shop === shop && c.offer === offer);

// Κρατάει αντίγραφο της προσφοράς, ώστε το κουπόνι να μην αλλάζει αν αλλάξει αργότερα η τιμή
export function take(details) {
  const coupon = { code: newCode(), taken: Date.now(), used: null, ...details };
  save([...all(), coupon]);
  return coupon;
}
export const use = (code) => save(all().map((c) => (c.code === code ? { ...c, used: Date.now() } : c)));
export const cancel = (code) => save(all().filter((c) => c.code !== code));
export const restore = (coupon) => save([...all().filter((c) => c.code !== coupon.code), coupon]);
