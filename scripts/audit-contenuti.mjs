/**
 * Controlla che i contenuti stiano in piedi: fonti, lettere, schermi.
 *
 *   npm run audit:contenuti
 *
 * - Ogni domanda dei quiz ha una fonte, e ogni critique, scenario e brief ne
 *   ha almeno una per l'esercizio intero. È la promessa fatta ai beta tester:
 *   ogni risposta dice da dove viene.
 * - Nessuna chiave delle fonti è orfana: se un esercizio cambia id, la fonte
 *   smetterebbe di comparire senza che nessuno se ne accorga.
 * - Le opzioni dei quiz hanno id a, b, c, d in quest'ordine. A correzione le
 *   mostriamo con la lettera presa dall'id, e le spiegazioni le chiamano per
 *   lettera: un id diverso spezzerebbe il collegamento.
 * - Ogni schermo citato da una domanda esiste fra i mock.
 *
 * Esce con codice 1 al primo gruppo di errori.
 */
import fs from "node:fs";
import { intermedioModules } from "../src/content/modules/intermedio.ts";
import { avanzatoModules } from "../src/content/modules/avanzato.ts";
import { seniorModules } from "../src/content/modules/senior.ts";
import { leadModules } from "../src/content/modules/lead.ts";
import { expertModules } from "../src/content/modules/expert.ts";
import { CHIAVI_FONTI, fontiDi } from "../src/content/fonti.ts";
import { CHIAVI_VIDEO, TUTTI_I_VIDEO } from "../src/content/video.ts";

const MODULES = [
  ...intermedioModules,
  ...avanzatoModules,
  ...seniorModules,
  ...leadModules,
  ...expertModules,
];

// I mock sono JSX e Node non li carica: gli id si leggono dal registro.
const sorgenteMock = fs.readFileSync(new URL("../src/components/mocks/index.tsx", import.meta.url), "utf8");
const registro = sorgenteMock.slice(sorgenteMock.indexOf("const MOCKS"));
const MOCK = new Set([...registro.matchAll(/^\s+"?([\w-]+)"?:\s*\w+Mock,/gm)].map((m) => m[1]));

const errori = [];
const chiaviValide = new Set();
const idEsercizi = new Set();

function controllaFonti(chiave, dove) {
  const fonti = fontiDi(chiave);
  if (!fonti?.length) return errori.push(`${dove}: nessuna fonte`);
  for (const f of fonti) {
    if (!f.titolo?.trim()) errori.push(`${dove}: fonte senza titolo`);
    if (f.url && !f.url.startsWith("https://")) errori.push(`${dove}: indirizzo non https (${f.url})`);
  }
}

for (const mod of MODULES) {
  for (const es of mod.exercises) {
    if (idEsercizi.has(es.id)) errori.push(`${es.id}: id di esercizio ripetuto`);
    idEsercizi.add(es.id);

    if (es.type === "quiz") {
      for (const q of es.questions) {
        const dove = `${es.id}/${q.id}`;
        chiaviValide.add(dove);
        const ids = q.options.map((o) => o.id).join("");
        if (ids !== "abcd") errori.push(`${dove}: opzioni con id "${ids}", attesi "abcd"`);
        if (!q.options.some((o) => o.id === q.correctId)) errori.push(`${dove}: correctId inesistente`);
        if (q.mockId && !MOCK.has(q.mockId)) errori.push(`${dove}: mock "${q.mockId}" inesistente`);
        controllaFonti(dove, dove);
      }
    } else {
      chiaviValide.add(es.id);
      controllaFonti(es.id, es.id);
    }
  }
}

for (const chiave of CHIAVI_FONTI) {
  if (!chiaviValide.has(chiave)) errori.push(`fonti: la chiave "${chiave}" non corrisponde a niente`);
}

// I video: ogni chiave deve esistere, ogni id avere la forma di YouTube e la
// sua anteprima stare nel repository (il browser non la chiede a YouTube).
for (const chiave of CHIAVI_VIDEO) {
  if (!chiaviValide.has(chiave)) errori.push(`video: la chiave "${chiave}" non corrisponde a niente`);
}
for (const v of TUTTI_I_VIDEO) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(v.id)) errori.push(`video: id "${v.id}" non valido`);
  if (!fs.existsSync(new URL(`../public/video/${v.id}.jpg`, import.meta.url)))
    errori.push(`video: manca l'anteprima public/video/${v.id}.jpg`);
}

const domande = [...chiaviValide].filter((c) => c.includes("/")).length;
console.log(`${MODULES.length} moduli · ${idEsercizi.size} esercizi · ${domande} domande di quiz`);
console.log(`${CHIAVI_FONTI.length} voci di fonti · ${CHIAVI_VIDEO.length} con video (${TUTTI_I_VIDEO.length} video) · ${MOCK.size} schermi disegnati`);

if (errori.length > 0) {
  console.error(`\nFALLITO, ${errori.length} errori:`);
  errori.forEach((e) => console.error("  " + e));
  process.exit(1);
}
console.log("\nOK: ogni risposta ha la sua fonte, lettere e schermi tornano.");
