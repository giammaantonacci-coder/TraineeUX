/**
 * Genera le icone dell'app da un unico disegno.
 *
 *   node scripts/genera-icone.mjs
 *
 * L'icona è la faccia di TraineeUX senza bocca: due occhi, una U e una X,
 * al centro della squircle menta. Senza la bocca gli occhi scendono al centro
 * e crescono un po': la U X è la prima cosa che si legge, anche a 40 pixel.
 *
 * Quattro file, perché ogni sistema vuole il suo formato:
 *   icon-192.png, icon-512.png  squircle su fondo trasparente (manifest, browser)
 *   icon-maskable-512.png       fondo pieno, faccia dentro la zona sicura: Android
 *                               ritaglia a cerchio o a goccia, e un'icona che
 *                               arriva al bordo perderebbe gli occhi
 *   apple-touch-icon.png        fondo pieno e niente trasparenza: iOS arrotonda
 *                               da sé, e sulla trasparenza mette il nero
 */
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const PUBLIC = fileURLToPath(new URL("../public/", import.meta.url));

const MENTA = "#9fe7c7";
const MENTA_SCURA = "#6fd4a8";
const INK = "#0f1117";

/** La faccia, centrata su (250, 252): il centro della parte chiara, che è
 *  spostata in alto a sinistra rispetto al bordo scuro. */
function faccia(scala) {
  const occhio = (cx) => `<ellipse cx="${cx}" cy="252" rx="54" ry="58" fill="#fff"/>`;
  return `
  <g transform="translate(250 252) scale(${scala}) translate(-250 -252)">
    <ellipse cx="180" cy="146" rx="62" ry="38" fill="#fff" opacity="0.45" transform="rotate(-24 180 146)"/>
    <circle cx="292" cy="120" r="11" fill="#fff" opacity="0.35"/>
    ${occhio(172)}${occhio(328)}
    <path d="M 155 232 V 258 Q 155 276 172 276 Q 189 276 189 258 V 232"
          stroke="${INK}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M 311 233 L 345 271 M 345 233 L 311 271"
          stroke="${INK}" stroke-width="19" stroke-linecap="round" fill="none"/>
  </g>`;
}

/** squircle: forma arrotondata su trasparente. pieno: tutto il quadrato. */
function svg({ forma, scala }) {
  const fondo =
    forma === "squircle"
      ? `<rect width="512" height="512" rx="118" fill="${MENTA_SCURA}"/>
         <rect width="500" height="500" rx="114" fill="${MENTA}"/>`
      : `<rect width="512" height="512" fill="${MENTA_SCURA}"/>
         <rect width="500" height="500" fill="${MENTA}"/>`;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${fondo}${faccia(scala)}</svg>`,
  );
}

async function scrivi(nome, lato, opzioni, pieno) {
  let img = sharp(svg(opzioni), { density: 300 }).resize(lato, lato);
  if (pieno) img = img.flatten({ background: MENTA });
  await img.png().toFile(PUBLIC + nome);
  console.log(`  ${nome}  ${lato}×${lato}`);
}

await scrivi("icon-192.png", 192, { forma: "squircle", scala: 1 });
await scrivi("icon-512.png", 512, { forma: "squircle", scala: 1 });
// Zona sicura delle maskable: un cerchio di raggio 40% del lato. La faccia,
// occhi compresi, ci deve stare dentro con margine.
await scrivi("icon-maskable-512.png", 512, { forma: "pieno", scala: 0.78 }, true);
await scrivi("apple-touch-icon.png", 180, { forma: "pieno", scala: 0.9 }, true);
