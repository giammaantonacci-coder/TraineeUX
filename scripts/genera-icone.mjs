/**
 * Genera le icone dell'app dall'immagine di riferimento.
 *
 *   node scripts/genera-icone.mjs [percorso/immagine.webp]
 *
 * La sorgente è scripts/icona-sorgente.webp: la squircle menta in rilievo con
 * gli occhi U e X, già scontornata su fondo trasparente. Le icone si ricavano
 * da lì e non si ridisegnano, così restano identiche all'originale.
 *
 * Quattro file, perché ogni sistema vuole il suo formato:
 *   icon-192.png, icon-512.png  la squircle su trasparente (manifest, browser)
 *   icon-maskable-512.png       quadrato pieno: Android ritaglia a cerchio o a
 *                               goccia, e gli occhi devono stare nella zona
 *                               sicura, un cerchio di raggio 40% del lato
 *   apple-touch-icon.png        quadrato pieno senza trasparenza: iOS arrotonda
 *                               da sé gli angoli, e la trasparenza la riempie
 *                               di nero
 *
 * Per i due quadrati pieni si prende la parte interna della squircle, quella
 * che non tocca gli angoli arrotondati: allargare il fondo con un colore piatto
 * non funziona, perché la squircle è sfumata dall'alto al basso e il bordo si
 * vedrebbe.
 */
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const SORGENTE = process.argv[2] ?? fileURLToPath(new URL("./icona-sorgente.webp", import.meta.url));
const PUBLIC = fileURLToPath(new URL("../public/", import.meta.url));

/** Il riquadro della squircle: i pixel non trasparenti. */
async function riquadro(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

const r = await riquadro(SORGENTE);
const lato = Math.max(r.width, r.height);

// La squircle intera, centrata in un quadrato trasparente.
const squircle = await sharp(SORGENTE)
  .extract(r)
  .extend({
    top: Math.floor((lato - r.height) / 2),
    bottom: Math.ceil((lato - r.height) / 2),
    left: Math.floor((lato - r.width) / 2),
    right: Math.ceil((lato - r.width) / 2),
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

// La parte interna: rientro di r·(1 − 1/√2), con r il raggio degli angoli
// (circa il 22% del lato, come le icone di sistema) e un margine.
const rientro = Math.round(lato * 0.22 * (1 - Math.SQRT1_2)) + Math.round(lato * 0.01);
const interno = await sharp(squircle)
  .extract({ left: rientro, top: rientro, width: lato - 2 * rientro, height: lato - 2 * rientro })
  .flatten({ background: "#75dfc1" })
  .png()
  .toBuffer();

async function scrivi(nome, sorgente, px) {
  await sharp(sorgente).resize(px, px, { kernel: "lanczos3" }).png().toFile(PUBLIC + nome);
  console.log(`  ${nome}  ${px}×${px}`);
}

await scrivi("icon-192.png", squircle, 192);
await scrivi("icon-512.png", squircle, 512);
await scrivi("icon-maskable-512.png", interno, 512);
await scrivi("apple-touch-icon.png", interno, 180);
