import "server-only";
import { MODULES } from "@/content";
import { fontiDi } from "@/content/fonti";
import { videoDi, type Video } from "@/content/video";
import type { Fonte, LevelId, QuizQuestion } from "./types";

/**
 * Le domande singole: quella del giorno e quelle del ripasso.
 *
 * Vengono tutte dai quiz dei moduli, non da un archivio a parte: una domanda
 * scritta una volta sola si corregge in un posto solo, e chi la incontra nel
 * ripasso la riconosce dal quiz in cui l'ha sbagliata.
 *
 * Restano fuori quelle con una schermata disegnata accanto: hanno senso dentro
 * l'esercizio, dove c'è spazio per guardarla, e non in una card della Home.
 */

export interface DomandaCompleta {
  /** "modulo/esercizio/domanda": la chiave che il database conserva */
  chiave: string;
  moduleId: string;
  moduleTitle: string;
  exerciseId: string;
  level: LevelId;
  domanda: QuizQuestion;
}

/** Quello che il browser vede prima di rispondere: niente soluzione. */
export interface DomandaPubblica {
  chiave: string;
  moduleTitle: string;
  level: LevelId;
  prompt: string;
  options: { id: string; label: string }[];
}

export interface EsitoDomanda {
  giusta: boolean;
  sceltaId: string;
  correctId: string;
  explanation: string;
  /** tutte le opzioni nell'ordine scritto, con la lettera: la spiegazione
   *  le chiama per lettera */
  opzioni: { lettera: string; label: string; scelta: boolean; giusta: boolean }[];
  fonti?: Fonte[];
  video?: Video[];
}

const TUTTE: DomandaCompleta[] = MODULES.flatMap((m) =>
  m.exercises.flatMap((e) =>
    e.type === "quiz"
      ? e.questions
          .filter((q) => !q.mockId)
          .map((q) => ({
            chiave: `${m.id}/${e.id}/${q.id}`,
            moduleId: m.id,
            moduleTitle: m.title,
            exerciseId: e.id,
            level: m.level,
            domanda: q,
          }))
      : [],
  ),
);

const PER_CHIAVE = new Map(TUTTE.map((d) => [d.chiave, d]));

export function domandaPerChiave(chiave: string): DomandaCompleta | undefined {
  return PER_CHIAVE.get(chiave);
}

/** La data di oggi in Italia, come la conta il database. */
export function oggiInItalia(adesso = new Date()): string {
  // en-CA scrive le date come AAAA-MM-GG, che è il formato di Postgres.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(adesso);
}

/** Un numero stabile da una stringa: la stessa data dà sempre lo stesso. */
function hash(testo: string): number {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) {
    h ^= testo.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * La domanda di oggi: la stessa per tutti, cambia a mezzanotte italiana.
 *
 * Uguale per tutti perché se ne possa parlare ("hai visto quella di oggi?") e
 * perché non si possa cambiare ricaricando finché non esce una facile.
 * Il giro è una permutazione fissa: passano tutte prima che una ritorni.
 */
export function domandaDelGiorno(giorno = oggiInItalia()): DomandaCompleta {
  const giorni = Math.floor(Date.parse(`${giorno}T00:00:00Z`) / 86_400_000);
  const ordine = [...TUTTE].sort(
    (a, b) => hash(`giro:${a.chiave}`) - hash(`giro:${b.chiave}`),
  );
  return ordine[((giorni % ordine.length) + ordine.length) % ordine.length];
}

/**
 * Le opzioni in un ordine mescolato ma stabile.
 *
 * Mescolate perché nel quiz lo erano, e la posizione non deve diventare un
 * indizio; stabili perché la pagina si disegna sul server e poi nel browser, e
 * due ordini diversi farebbero saltare le risposte sotto il dito.
 */
export function pubblica(d: DomandaCompleta): DomandaPubblica {
  const options = [...d.domanda.options]
    .sort((a, b) => hash(`${d.chiave}:${a.id}`) - hash(`${d.chiave}:${b.id}`))
    .map((o) => ({ id: o.id, label: o.label }));
  return {
    chiave: d.chiave,
    moduleTitle: d.moduleTitle,
    level: d.level,
    prompt: d.domanda.prompt,
    options,
  };
}

export function correggi(d: DomandaCompleta, sceltaId: string): EsitoDomanda {
  const q = d.domanda;
  return {
    giusta: sceltaId === q.correctId,
    sceltaId,
    correctId: q.correctId,
    explanation: q.explanation,
    opzioni: q.options.map((o) => ({
      lettera: o.id,
      label: o.label,
      scelta: o.id === sceltaId,
      giusta: o.id === q.correctId,
    })),
    fonti: fontiDi(`${d.exerciseId}/${q.id}`),
    video: videoDi(`${d.exerciseId}/${q.id}`),
  };
}

/* ------------------------------------------------------------------ */
/* Ripasso                                                             */
/* ------------------------------------------------------------------ */

/** Quanto deve passare fra un errore e il ripasso: abbastanza da non
 *  ricordare la risposta a memoria, ma non così tanto da averla persa. */
const ATTESA_MS = 20 * 60 * 60 * 1000;

export interface RispostaPassata {
  chiave: string;
  giusta: boolean;
  quando: string;
}

/**
 * Le domande da rivedere: quelle la cui ultima risposta è sbagliata, data da
 * almeno venti ore.
 *
 * Conta l'ultima risposta e non la peggiore: chi ha sbagliato e poi ha
 * azzeccato la stessa domanda, nel quiz o nel ripasso, l'ha imparata, e
 * rivederla sarebbe ripetere quello che sa già.
 */
export function codaRipasso(
  risposte: RispostaPassata[],
  adesso = Date.now(),
): DomandaCompleta[] {
  const ultima = new Map<string, RispostaPassata>();
  for (const r of risposte) {
    const prima = ultima.get(r.chiave);
    if (!prima || Date.parse(prima.quando) < Date.parse(r.quando)) ultima.set(r.chiave, r);
  }
  return [...ultima.values()]
    .filter((r) => !r.giusta && adesso - Date.parse(r.quando) >= ATTESA_MS)
    .sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando))
    .map((r) => PER_CHIAVE.get(r.chiave))
    .filter((d): d is DomandaCompleta => Boolean(d));
}

/**
 * Le risposte date dentro i quiz, una per domanda, dai tentativi salvati.
 * Ogni tentativo conserva le scelte: si ricostruisce da lì cosa era giusto.
 */
export function risposteDaiTentativi(
  tentativi: { module_id: string; exercise_id: string; answer: unknown; created_at: string }[],
): RispostaPassata[] {
  const out: RispostaPassata[] = [];
  for (const t of tentativi) {
    const scelte = (t.answer as { choices?: Record<string, string> } | null)?.choices;
    if (!scelte) continue;
    for (const [qId, scelta] of Object.entries(scelte)) {
      const d = PER_CHIAVE.get(`${t.module_id}/${t.exercise_id}/${qId}`);
      if (!d) continue;
      out.push({
        chiave: d.chiave,
        giusta: scelta === d.domanda.correctId,
        quando: t.created_at,
      });
    }
  }
  return out;
}
