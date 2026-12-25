// Όλο το περιεχόμενο του σάιτ. Άλλαξε εδώ όνομα, βραδιές, πιάτα και τιμές.

export const BRAND = "Σπάσ' το"; // προσωρινό όνομα

// wall: χρώμα τοίχου, word: η τεράστια λέξη πίσω από τα πιάτα, ink: κείμενο πάνω στον τοίχο
// label: η λέξη στο κέντρο του πιάτου, rim: το σχέδιο στο χείλος (βλ. paint.js)
export const NIGHTS = [
  {
    day: 0, name: 'Κυριακή', short: 'Κυρ', word: 'ΚΥΡΙΑΚΗ',
    wall: '#dd2a10', wordColor: '#ff6a45', ink: '#ffffff',
    deals: [
      { label: 'ΨΑΡΙ', title: 'Ψάρι ημέρας στα κάρβουνα', place: 'Ψαροταβέρνα', time: '20:30', old: 80, now: 48, menu: ['Ψάρι ημέρας για δύο', 'Χόρτα και πατάτες φούρνου', 'Ταραμοσαλάτα', 'Μισό κιλό λευκό κρασί'], rim: 'fish', glaze: '#fdfcf7', paint: '#1238b8', accent: '#ff5a36' },
      { label: 'ΖΥΜΑΡΙΚΑ', title: 'Φρέσκα ζυμαρικά και τιραμισού', place: 'Ιταλικό', time: '21:00', old: 62, now: 38, menu: ['Δύο πιάτα φρέσκα ζυμαρικά', 'Μπουράτα με ντομάτα', 'Ένα τιραμισού στη μέση', 'Δύο ποτήρια κρασί'], rim: 'tomato', glaze: '#fff6d8', paint: '#0f6b3c', accent: '#e8301a' },
      { label: 'ΜΕΖΕ', title: 'Οκτώ μεζέδες στη μέση', place: 'Μεζεδοπωλείο', time: '19:30', old: 58, now: 35, menu: ['Οκτώ μεζέδες της ημέρας', 'Καραφάκι τσίπουρο', 'Χαλβάς'], rim: 'eye', glaze: '#fdfcf7', paint: '#0a5fd0', accent: '#ffc21a' },
      { label: 'ΚΡΕΑΣ', title: 'Κοψίδια για δύο', place: 'Ψησταριά', time: '20:00', old: 66, now: 40, menu: ['Ποικιλία σχάρας για δύο', 'Χωριάτικη', 'Τζατζίκι', 'Δύο μπίρες'], rim: 'chili', glaze: '#ffc21a', paint: '#8a1204', accent: '#e8301a' },
      { label: 'ΟΣΤΡΑΚΑ', title: 'Θαλασσινά στον ατμό', place: 'Ουζερί', time: '21:15', old: 84, now: 50, menu: ['Μύδια αχνιστά', 'Γαρίδες σαγανάκι', 'Χταπόδι ξιδάτο', 'Καραφάκι ούζο'], rim: 'shrimp', glaze: '#fdfcf7', paint: '#0b7d86', accent: '#ff7350' },
    ],
    gold: { label: 'ΚΡΥΦΟ', title: 'Το τραπέζι δίπλα στην κουζίνα', place: 'Μοντέρνα ελληνική', time: '21:30', old: 120, now: 70, menu: ['Πέντε πιάτα που διαλέγει ο σεφ', 'Επιδόρπιο', 'Ένα μπουκάλι κρασί'] },
  },
  {
    day: 1, name: 'Δευτέρα', short: 'Δευ', word: 'ΔΕΥΤΕΡΑ',
    wall: '#1a3fd6', wordColor: '#5c8bff', ink: '#ffffff',
    deals: [
      { label: 'ΠΙΤΣΑ', title: 'Δύο ναπολιτάνικες πίτσες', place: 'Πιτσαρία', time: '20:00', old: 46, now: 28, menu: ['Δύο πίτσες της επιλογής σας', 'Πράσινη σαλάτα', 'Δύο μπίρες'], rim: 'tomato', glaze: '#fdfcf7', paint: '#e02a12', accent: '#e8301a' },
      { label: 'ΛΕΜΟΝΙ', title: 'Κοτόπουλο λεμονάτο στη γάστρα', place: 'Μαγειρείο', time: '19:30', old: 44, now: 27, menu: ['Κοτόπουλο γάστρας για δύο', 'Πατάτες λεμονάτες', 'Σαλάτα εποχής', 'Μισό κιλό κρασί'], rim: 'lemon', glaze: '#fdfcf7', paint: '#0f6b3c', accent: '#ffc21a' },
      { label: 'ΣΟΥΣΙ', title: 'Σαράντα κομμάτια για δύο', place: 'Ιαπωνικό', time: '21:00', old: 78, now: 46, menu: ['Σαράντα κομμάτια σούσι', 'Σούπα μίσο', 'Εντάμαμε', 'Δύο ποτήρια κρασί'], rim: 'wave', glaze: '#ffd9e4', paint: '#c01050', accent: '#ff5a8f' },
      { label: 'ΚΡΑΣΙ', title: 'Τυριά, αλλαντικά και τέσσερα κρασιά', place: 'Wine bar', time: '20:30', old: 64, now: 39, menu: ['Τέσσερα κρασιά ο καθένας', 'Πλατό τυριών και αλλαντικών', 'Ζεστό ψωμί'], rim: 'grape', glaze: '#fdfcf7', paint: '#6a1a8a', accent: '#8a35b5' },
      { label: 'ΜΟΣΧΑΡΙ', title: 'Μοσχαρίσια κοπή στη σχάρα', place: 'Steak house', time: '21:30', old: 98, now: 59, menu: ['Μία κοπή 800 γρ. στη μέση', 'Δύο συνοδευτικά', 'Ένα μπουκάλι κόκκινο'], rim: 'sun', glaze: '#ff6a3d', paint: '#fff6d8', accent: '#ffd23a' },
    ],
    gold: { label: 'ΚΡΥΦΟ', title: 'Δείπνο πάνω στον πάγκο του σεφ', place: 'Ιαπωνικό', time: '21:30', old: 130, now: 78, menu: ['Δώδεκα πιάτα στον πάγκο', 'Σάκε για δύο', 'Επιδόρπιο'] },
  },
  {
    day: 2, name: 'Τρίτη', short: 'Τρι', word: 'ΤΡΙΤΗ',
    wall: '#ff5ba0', wordColor: '#e01668', ink: '#2b0014',
    deals: [
      { label: 'ΕΛΛΑΔΑ', title: 'Μοντέρνα ελληνική κουζίνα', place: 'Μοντέρνα ελληνική', time: '20:30', old: 75, now: 45, menu: ['Δύο ορεκτικά', 'Δύο κυρίως', 'Ένα επιδόρπιο στη μέση', 'Δύο ποτήρια κρασί'], rim: 'meander', glaze: '#fdfcf7', paint: '#1238b8', accent: '#1238b8' },
      { label: 'ΤΑΚΟΣ', title: 'Τάκος και μαργαρίτες', place: 'Μεξικάνικο', time: '21:00', old: 56, now: 34, menu: ['Οκτώ τάκος', 'Γουακαμόλε και νάτσος', 'Δύο μαργαρίτες'], rim: 'chili', glaze: '#fff6d8', paint: '#0f6b3c', accent: '#e8301a' },
      { label: 'ΣΧΑΡΑ', title: 'Αρνίσια παϊδάκια για δύο', place: 'Ψησταριά', time: '20:00', old: 70, now: 43, menu: ['Ένα κιλό παϊδάκια', 'Πατάτες τηγανητές', 'Χωριάτικη', 'Μισό κιλό κόκκινο'], rim: 'olive', glaze: '#fdfcf7', paint: '#3d5a12', accent: '#6d8f1e' },
      { label: 'ΡΑΜΕΝ', title: 'Δύο μπολ και gyoza', place: 'Ασιατικό', time: '19:30', old: 48, now: 29, menu: ['Δύο μπολ ράμεν', 'Έξι gyoza', 'Δύο μπίρες'], rim: 'wave', glaze: '#1a3fd6', paint: '#ffffff', accent: '#8fc4ff' },
      { label: 'ΓΑΡΙΔΑ', title: 'Γαριδομακαρονάδα στην κατσαρόλα', place: 'Ψαροταβέρνα', time: '21:15', old: 72, now: 44, menu: ['Γαριδομακαρονάδα για δύο', 'Πράσινη σαλάτα', 'Μισό κιλό λευκό'], rim: 'shrimp', glaze: '#fdfcf7', paint: '#e8431c', accent: '#ff7350' },
    ],
    gold: { label: 'ΚΡΥΦΟ', title: 'Τραπέζι στην ταράτσα', place: 'Μοντέρνα ελληνική', time: '20:45', old: 125, now: 75, menu: ['Έξι πιάτα στη μέση', 'Επιδόρπιο', 'Ένα μπουκάλι αφρώδες'] },
  },
  {
    day: 3, name: 'Τετάρτη', short: 'Τετ', word: 'ΤΕΤΑΡΤΗ',
    wall: '#ffb900', wordColor: '#ff8a00', ink: '#2a1500',
    deals: [
      { label: 'ΚΡΗΤΗ', title: 'Κρητικό τραπέζι', place: 'Κρητική ταβέρνα', time: '20:00', old: 60, now: 37, menu: ['Γαμοπίλαφο για δύο', 'Ντάκος', 'Σφακιανή πίτα με μέλι', 'Ρακί'], rim: 'olive', glaze: '#fdfcf7', paint: '#0f6b3c', accent: '#3d8a2e' },
      { label: 'ΜΠΕΡΓΚΕΡ', title: 'Δύο μπέργκερ με τα όλα τους', place: 'Μπεργκεράδικο', time: '20:30', old: 42, now: 26, menu: ['Δύο μπέργκερ', 'Πατάτες στη μέση', 'Δύο μπίρες βαρελίσιες'], rim: 'tomato', glaze: '#e8301a', paint: '#fff6d8', accent: '#ffb91a' },
      { label: 'ΙΝΔΙΑ', title: 'Δύο κάρι και ζεστό νάαν', place: 'Ινδικό', time: '21:00', old: 54, now: 33, menu: ['Δύο κάρι της επιλογής σας', 'Ρύζι και νάαν', 'Δύο λάσι'], rim: 'sun', glaze: '#fdfcf7', paint: '#c01050', accent: '#ff5a8f' },
      { label: 'ΤΑΒΕΡΝΑ', title: 'Μαγειρευτά όπως την Κυριακή', place: 'Ταβέρνα', time: '19:30', old: 45, now: 28, menu: ['Δύο μαγειρευτά ημέρας', 'Φέτα και χωριάτικη', 'Μισό κιλό χύμα'], rim: 'gingham', glaze: '#fdfcf7', paint: '#1a3fd6', accent: '#1a3fd6' },
      { label: 'ΧΤΑΠΟΔΙ', title: 'Χταπόδι στα κάρβουνα και ούζο', place: 'Ουζερί', time: '21:15', old: 68, now: 41, menu: ['Χταπόδι στα κάρβουνα', 'Φάβα', 'Κολοκυθάκια τηγανητά', 'Καραφάκι ούζο'], rim: 'fish', glaze: '#fdfcf7', paint: '#0b7d86', accent: '#0b7d86' },
    ],
    gold: { label: 'ΚΡΥΦΟ', title: 'Το τραπέζι μέσα στην κάβα', place: 'Wine bar', time: '21:00', old: 118, now: 70, menu: ['Πέντε πιάτα με πέντε κρασιά', 'Τυριά στο τέλος'] },
  },
  {
    day: 4, name: 'Πέμπτη', short: 'Πεμ', word: 'ΠΕΜΠΤΗ',
    wall: '#00aa9c', wordColor: '#5fdccb', ink: '#00211e',
    deals: [
      { label: 'ΤΑΠΑΣ', title: 'Δέκα τάπας για δύο', place: 'Ισπανικό', time: '21:00', old: 64, now: 39, menu: ['Δέκα τάπας', 'Κανάτα σανγκρία', 'Τσούρος με σοκολάτα'], rim: 'sun', glaze: '#fff6d8', paint: '#e02a12', accent: '#ffb91a' },
      { label: 'ΓΛΥΚΟ', title: 'Δείπνο με τρία επιδόρπια', place: 'Μπιστρό', time: '20:30', old: 66, now: 40, menu: ['Δύο κυρίως', 'Τρία επιδόρπια στη μέση', 'Δύο ποτήρια κρασί'], rim: 'flower', glaze: '#ff7db2', paint: '#ffffff', accent: '#ffe0ec' },
      { label: 'ΛΑΧΑΝΙΚΑ', title: 'Τραπέζι χωρίς κρέας', place: 'Χορτοφαγικό', time: '20:00', old: 52, now: 32, menu: ['Έξι πιάτα στη μέση', 'Σπιτική λεμονάδα', 'Ένα επιδόρπιο'], rim: 'lemon', glaze: '#fdfcf7', paint: '#3d5a12', accent: '#ffc21a' },
      { label: 'ΠΑΕΓΙΑ', title: 'Παέγια στο τηγάνι της', place: 'Ισπανικό', time: '21:30', old: 74, now: 45, menu: ['Παέγια θαλασσινών για δύο', 'Πράσινη σαλάτα', 'Δύο ποτήρια κρασί'], rim: 'shrimp', glaze: '#ffc21a', paint: '#b01e08', accent: '#f04a20' },
      { label: 'ΚΟΚΤΕΙΛ', title: 'Μικρά πιάτα και κοκτέιλ', place: 'Μπαρ με κουζίνα', time: '22:00', old: 58, now: 35, menu: ['Πέντε μικρά πιάτα', 'Δύο κοκτέιλ'], rim: 'flower', glaze: '#fdfcf7', paint: '#d81560', accent: '#ff5a8f' },
    ],
    gold: { label: 'ΚΡΥΦΟ', title: 'Το μακρύ τραπέζι της αυλής', place: 'Ταβέρνα', time: '21:00', old: 110, now: 66, menu: ['Αρνί στη γάστρα για δύο', 'Τέσσερα ορεκτικά', 'Ένα μπουκάλι κρασί'] },
  },
];

const MONTHS = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];

// Κάθε βραδιά δείχνει την επόμενη φορά που πέφτει αυτή η μέρα, από αύριο και μετά.
const today = new Date();
for (const night of NIGHTS) {
  const ahead = ((night.day - today.getDay() + 6) % 7) + 1;
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead);
  night.ahead = ahead;
  night.dateNumber = date.getDate();
  night.dateText = `${night.name} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  night.gold.gold = true;
  for (const deal of [...night.deals, night.gold]) deal.night = night;
}

export const FIRST_NIGHT = NIGHTS.reduce((best, n, i) => (n.ahead < NIGHTS[best].ahead ? i : best), 0);
