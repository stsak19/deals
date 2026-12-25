// Η τρισδιάστατη σκηνή του καταστήματος. Φορτώνει μόνο όταν ανοίξει κατάστημα και μέχρι τότε φαίνεται η εικόνα του.
const canvas = document.getElementById('scene'), poster = document.getElementById('poster'), spot = document.getElementById('spot');
let scene = null, loading = null, wanted = null, shown = -1;

export const preload = () => (loading ??= load());

async function load() {
  try {
    const [{ ShopScene }, { Bakery, Cafe, Patisserie }] = await Promise.all([import('../../js/scene.js'), import('../../js/stages.js'), document.fonts.load('600 40px Commissioner', '20:30 τραπέζι')]);
    return () => {
      scene = new ShopScene(canvas, spot);
      scene.addStages([Bakery, Cafe, Patisserie]);
    };
  } catch (error) {
    console.warn('Χωρίς τρισδιάστατη σκηνή:', error);
    return null;
  }
}

function apply() {
  const { index, count, hour, time, label } = wanted;
  const fresh = shown !== index;
  if (fresh) {
    // Άλλο κατάστημα: η σκηνή αλλάζει αμέσως, χωρίς πέρασμα από το προηγούμενο
    scene.slide = null;
    scene.shop = scene.goalShop = index;
    scene.hour = hour;
    shown = index;
  }
  scene.setCount(count, fresh);
  scene.setCard(time, label);
  scene.setHour(hour);
  if (fresh) scene.layout();
  canvas.classList.add('ready');
}

export async function show(next, picture) {
  wanted = next;
  if (picture && !poster.src.endsWith(picture)) poster.src = picture;
  if (scene) { apply(); return; }
  if (shown === -2) return;
  const build = await preload();
  if (scene || !wanted) return;
  try {
    if (!build) throw new Error('δεν φόρτωσε');
    build();
    apply();
  } catch (error) {
    // Χωρίς WebGL μένει η εικόνα και όλα τα άλλα δουλεύουν
    console.warn(error);
    shown = -2;
    scene = null;
    canvas.hidden = true;
  }
}

export function leave() {
  wanted = null;
  shown = shown === -2 ? -2 : -1;
  canvas.classList.remove('ready');
}
