import { useId, type ReactNode } from "react";
import type { LevelId } from "@/lib/types";

/**
 * Bity, la mascotte dell'app.
 *
 * È disegnata in SVG e non caricata come immagine: compare in molti punti e in
 * molte varianti, e un'immagine per combinazione sarebbe una richiesta di rete
 * ciascuna. Così è markup, arriva con la pagina, scala senza sfocare ed eredita
 * il tema.
 *
 * Non ha bocca: tutte le espressioni stanno negli occhi. Lo stile è quello
 * della tavola di riferimento scelta da Gianmarco: una palla opaca, come di
 * argilla, con la luce in alto a sinistra e il bordo in basso più scuro; occhi
 * a bottone bianchi in rilievo, con un filo d'ombra sotto; le espressioni
 * fatte da tratti neri spessi — una linea che taglia la parte alta
 * dell'occhio, archi, stelle, > <. Niente riflessi lucidi.
 *
 * Disegnata e non presa dall'immagine: a 165 pixel per palla, la Bity grande
 * della correzione (128 punti, cioè quasi 400 pixel su un iPhone) sarebbe
 * sgranata, e una foto non potrebbe cambiare colore col livello né battere le
 * palpebre.
 *
 * Nessun "use client": sono forme e animazioni CSS, niente stato. useId si
 * può usare anche lato server, e serve a dare a ogni Bity sfumature sue: con
 * id ripetuti, il primo Bity della pagina presterebbe le sue agli altri, e se
 * fosse dentro una finestra chiusa (display: none) le sfumature sparirebbero
 * per tutti.
 */

/**
 * I primi cinque umori sono anche una scala.
 *
 * neutro → felice → sicuro → fiero → trionfante e' una progressione di
 * sicurezza, e la usa la presentazione dei livelli: la faccia dice quanto sei padrone
 * della materia prima che tu abbia letto il nome del livello. Fuori di li'
 * restano umori qualsiasi, usabili da soli.
 */
export type BityMood =
  | "neutro"
  | "felice"
  | "sicuro"
  | "fiero"
  | "trionfante"
  | "esulta"
  | "curioso"
  | "pensieroso"
  | "spiacente"
  | "assonnato";

/** La scala, in ordine. Il primo gradino e' il livello d'ingresso. */
const SCALA_SICUREZZA: BityMood[] = [
  "neutro",
  "felice",
  "sicuro",
  "fiero",
  "trionfante",
];

/** Il gradino di ciascun livello. Sta qui accanto alle tinte perche' e' la
 *  stessa cosa detta con un altro canale: il colore dice dove sei, la faccia
 *  quanto sei padrone di starci. */
export const BITY_MOOD_BY_LEVEL: Record<LevelId, BityMood> = {
  intermedio: "neutro",
  avanzato: "felice",
  senior: "sicuro",
  lead: "fiero",
  expert: "trionfante",
};

/** Un gradino piu' su, se ce n'e' uno. */
export function unGradinoSopra(mood: BityMood): BityMood {
  const i = SCALA_SICUREZZA.indexOf(mood);
  if (i < 0) return mood;
  return SCALA_SICUREZZA[Math.min(i + 1, SCALA_SICUREZZA.length - 1)];
}

export type BityTint = "mint" | "sky" | "butter" | "blush" | "plum";

/** Ogni livello ha la sua tinta: il colore di Bity dice a che punto sei. */
const BITY_TINT_BY_LEVEL: Record<LevelId, BityTint> = {
  intermedio: "sky",
  avanzato: "mint",
  senior: "butter",
  lead: "blush",
  expert: "plum",
};

/**
 * Quattro toni per tinta, campionati dalla tavola di riferimento: la luce in
 * alto a sinistra, il colore pieno, l'ombra in basso a destra e il bordo
 * inferiore.
 */
const TINTS: Record<BityTint, { light: string; base: string; deep: string; bordo: string }> = {
  mint: { light: "#a6efcc", base: "#87d6ac", deep: "#5b9f78", bordo: "#4d8f69" },
  sky: { light: "#abe6fc", base: "#82c6e8", deep: "#5391b3", bordo: "#4781a4" },
  butter: { light: "#feea9e", base: "#f3cd79", deep: "#bb924a", bordo: "#ad843e" },
  blush: { light: "#ffb3d4", base: "#ef96bb", deep: "#b9607e", bordo: "#aa5574" },
  plum: { light: "#d0b9fa", base: "#b29ae5", deep: "#7e6ab0", bordo: "#6e5c9d" },
};

const INK = "#0f1117";

/** Centro verticale degli occhi: a metà della palla, come nel riferimento. */
const OCCHI_Y = 62;

/** Occhi che si aprono e si chiudono: a quelli ad arco o strizzati non si
 *  può battere le palpebre. */
const OCCHI_APERTI = new Set<BityMood>([
  "neutro",
  "felice",
  "sicuro",
  "trionfante",
  "curioso",
  "pensieroso",
  "spiacente",
  "assonnato",
]);

export function Bity({
  mood = "felice",
  tint = "mint",
  level,
  size = 96,
  float = false,
  pop = false,
  lente = false,
  alive = true,
  seed = 0,
  label,
  className = "",
}: {
  mood?: BityMood;
  tint?: BityTint;
  /** se presente vince su tint: Bity prende il colore del livello */
  level?: LevelId;
  size?: number;
  /** galleggiamento lento e continuo */
  float?: boolean;
  /** comparsa a molla, per i momenti di premio */
  pop?: boolean;
  /** lente d'ingrandimento appoggiata al corpo: Bity che guarda in giro */
  lente?: boolean;
  /** respiro e battito di palpebre. Si spegne dove Bity è un pittogramma. */
  alive?: boolean;
  /** sfasa respiro e palpebre: più Bity nella stessa schermata non devono
   *  battere le palpebre all'unisono, che è la cosa che le fa sembrare finte */
  seed?: number;
  /** nome accessibile. Senza, Bity è decorativa e sparisce agli screen reader. */
  label?: string;
  className?: string;
}) {
  const id = `bity${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const t = TINTS[level ? BITY_TINT_BY_LEVEL[level] : tint];

  // Solo la comparsa a molla resta sull'intera figura: quella deve prendere
  // anche l'ombra. Il galleggiamento invece sta più in dentro, sul solo corpo,
  // perché un'ombra che si alza insieme a chi la proietta non è un'ombra.
  const motion = pop ? "animate-bity-pop" : "";

  const battePalpebre = alive && OCCHI_APERTI.has(mood);
  const ritardo = `${((seed * 1.37) % 4.6).toFixed(2)}s`;

  const corpo = `url(#${id}-corpo)`;
  const occhio = (cx: number, lato: -1 | 1) => (
    <g
      className={battePalpebre ? "bity-occhio" : undefined}
      style={battePalpebre ? { animationDelay: ritardo } : undefined}
    >
      <Occhio cx={cx} cy={OCCHI_Y} mood={mood} lato={lato} bianco={`url(#${id}-occhio)`} taglio={`${id}-taglio${lato}`} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`${motion} ${className}`}
      /* Il ruolo cambia con l'uso: se non ha un nome è ornamento e va nascosta,
         altrimenti raddoppia ogni testo che le sta accanto. */
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        {/* La luce: una zona più chiara in alto a sinistra, poi colore quasi
            pieno su tutta la palla. Come nell'argilla, il volume si vede dal
            bordo, non da una sfumatura forte. In coordinate della figura. */}
        <radialGradient id={`${id}-corpo`} gradientUnits="userSpaceOnUse" cx="40" cy="34" r="72">
          <stop offset="0" stopColor={t.light} />
          <stop offset="0.48" stopColor={t.base} />
          <stop offset="0.8" stopColor={t.base} />
          <stop offset="1" stopColor={t.deep} />
        </radialGradient>
        {/* Il bordo: un anello più scuro, più marcato in basso, dove la palla
            gira e non prende luce. */}
        <radialGradient id={`${id}-bordo`} gradientUnits="userSpaceOnUse" cx="60" cy="57" r="48">
          <stop offset="0.78" stopColor={t.bordo} stopOpacity="0" />
          <stop offset="1" stopColor={t.bordo} stopOpacity="0.75" />
        </radialGradient>
        {/* L'ombra sotto la palla, sfumata con un gradiente e non con un
            filtro: si anima insieme al galleggiamento, e animare un filtro
            rallenta i telefoni. */}
        <radialGradient id={`${id}-ombra`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={INK} stopOpacity="0.28" />
          <stop offset="1" stopColor={INK} stopOpacity="0" />
        </radialGradient>
        {/* Il bottone dell'occhio: bianco, appena grigio verso il basso,
            dove il rilievo gira e prende meno luce. */}
        <linearGradient id={`${id}-occhio`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#fbfbfc" />
          <stop offset="1" stopColor="#e3e6ea" />
        </linearGradient>
      </defs>

      {/* Ombra di contatto. Sta fuori dal gruppo che galleggia, e resta
          inchiodata a terra: quando il corpo sale lei si stringe, quando
          scende si allarga. */}
      <g className={float ? "bity-ombra" : undefined}>
        <ellipse cx="63" cy="105" rx="38" ry="9" fill={`url(#${id}-ombra)`} />
      </g>

      <g className={float ? "animate-bity-float" : undefined}>
          <g
            className={alive ? "bity-respiro" : undefined}
            style={alive ? { animationDelay: ritardo } : undefined}
          >
            <circle cx="60" cy="62" r="42" fill={corpo} />
            <circle cx="60" cy="62" r="42" fill={`url(#${id}-bordo)`} />
            {occhio(47.5, -1)}
            {occhio(72.5, 1)}
          </g>

        {/* La lente sta nel gruppo che galleggia, perche' Bity la tiene in
            mano e deve salire e scendere con lei. */}
        {lente ? <Lente /> : null}
      </g>
    </svg>
  );
}

/**
 * Un occhio, con tutta l'espressione dentro.
 *
 * Il bottone bianco è in rilievo: un filo d'ombra sotto, e il bianco che
 * scurisce appena verso il basso. Le espressioni con la palpebra sono una
 * linea nera spessa che taglia la parte alta dell'occhio: sopra la linea il
 * bianco non c'è. Inclinata con gli estremi interni in basso è sicurezza,
 * con gli estremi interni in alto è tristezza, dritta è noia o sonno, a
 * seconda di quanto scende.
 *
 * lato: -1 per l'occhio sinistro, 1 per il destro, per le espressioni
 * speculari.
 */
function Occhio({
  cx,
  cy,
  mood,
  lato,
  bianco,
  taglio,
}: {
  cx: number;
  cy: number;
  mood: BityMood;
  lato: -1 | 1;
  bianco: string;
  taglio: string;
}) {
  const bottone = (r = 10.2) => (
    <>
      <ellipse cx={cx} cy={cy + 1.4} rx={r} ry={r * 1.03} fill={INK} opacity="0.16" />
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 1.03} fill={bianco} />
    </>
  );
  const pupilla = (dx: number, dy: number, r: number, doppia = false) => (
    <>
      <circle cx={cx + dx} cy={cy + dy} r={r} fill={INK} />
      <circle cx={cx + dx - r * 0.38} cy={cy + dy - r * 0.4} r={r * 0.3} fill="#ffffff" />
      {doppia ? <circle cx={cx + dx + r * 0.4} cy={cy + dy + r * 0.38} r={r * 0.15} fill="#ffffff" /> : null}
    </>
  );
  const tratto = (d: string, w = 3) => (
    <path d={d} stroke={INK} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );
  /**
   * Occhio con la linea della palpebra da (sinistra, ySx) a (destra, yDx):
   * il bianco e la pupilla esistono solo sotto la linea.
   */
  const conPalpebra = (ySx: number, yDx: number, pupille: ReactNode) => {
    const x0 = cx - 13;
    const x1 = cx + 13;
    const k = (yDx - ySx) / 23;
    return (
      <>
        <clipPath id={taglio}>
          <path d={`M ${x0} ${ySx - k * 1.5} L ${x1} ${yDx + k * 1.5} L ${x1} ${cy + 14} L ${x0} ${cy + 14} Z`} />
        </clipPath>
        <g clipPath={`url(#${taglio})`}>
          {bottone()}
          {pupille}
        </g>
        {/* Spostata un po' verso l'esterno: fra le due linee resta uno
            stacco, come nel riferimento, invece di quasi toccarsi al centro. */}
        {tratto(`M ${cx - 11.5 + lato * 1.3} ${ySx} L ${cx + 11.5 + lato * 1.3} ${yDx}`, 3.5)}
      </>
    );
  };

  switch (mood) {
    case "neutro":
      return (
        <>
          {bottone()}
          {pupilla(0, 0.3, 3.9)}
        </>
      );
    case "felice":
      // Pupille grandi, con due punti di luce.
      return (
        <>
          {bottone()}
          {pupilla(-0.4, -0.3, 4.9, true)}
        </>
      );
    case "sicuro": {
      // Linee con gli estremi interni più bassi: lo sguardo di chi sa
      // quello che fa.
      const esterno = cy - 6.4;
      const interno = cy - 3.6;
      return lato < 0
        ? conPalpebra(esterno, interno, pupilla(0.4, 1.8, 3.8))
        : conPalpebra(interno, esterno, pupilla(-0.4, 1.8, 3.8));
    }
    case "fiero":
      // Occhi ad arco: sorride con gli occhi.
      return tratto(`M ${cx - 9.8} ${cy + 3.4} Q ${cx} ${cy - 8.2} ${cx + 9.8} ${cy + 3.4}`, 3.8);
    case "trionfante": {
      // Pupille a stella, coi lati incurvati.
      const r = 7.2;
      const q = r * 0.22;
      const stella = `M ${cx} ${cy - r} Q ${cx + q} ${cy - q} ${cx + r} ${cy} Q ${cx + q} ${cy + q} ${cx} ${cy + r} Q ${cx - q} ${cy + q} ${cx - r} ${cy} Q ${cx - q} ${cy - q} ${cx} ${cy - r} Z`;
      return (
        <>
          {bottone()}
          <path d={stella} fill={INK} />
        </>
      );
    }
    case "esulta":
      // Strizzati: > <
      return lato < 0
        ? tratto(`M ${cx - 7} ${cy - 8.4} L ${cx + 6} ${cy} L ${cx - 7} ${cy + 8.4}`, 4)
        : tratto(`M ${cx + 7} ${cy - 8.4} L ${cx - 6} ${cy} L ${cx + 7} ${cy + 8.4}`, 4);
    case "curioso":
      // Occhi più grandi, pupille piccole che guardano in alto.
      return (
        <>
          {bottone(11.2)}
          {pupilla(-1.6, -1.8, 3.4)}
        </>
      );
    case "pensieroso":
      // Linea dritta in alto, pupille che guardano su, a filo della linea.
      return conPalpebra(cy - 4, cy - 4, pupilla(0.8, -0.4, 3.9));
    case "spiacente": {
      // Linee con gli estremi interni più alti, sguardo in basso.
      const esterno = cy - 3.2;
      const interno = cy - 6.6;
      return lato < 0
        ? conPalpebra(esterno, interno, pupilla(0, 2.4, 3.8))
        : conPalpebra(interno, esterno, pupilla(0, 2.4, 3.8));
    }
    case "assonnato":
      // Palpebre a metà: resta solo la parte bassa dell'occhio.
      return conPalpebra(cy - 0.6, cy - 0.6, pupilla(0, 2.6, 3.9));
  }
}

/**
 * La lente d'ingrandimento.
 *
 * Poggia sul bordo in basso a destra e sborda dal corpo: appoggiata dentro
 * sembrerebbe un disegno sulla palla, mentre sporgendo si legge come un
 * oggetto tenuto in mano. Il vetro è bianco a metà opacità, così sotto si
 * intravede il colore del livello e non diventa una macchia.
 */
function Lente() {
  return (
    <g>
      <circle cx="88" cy="82" r="16" fill="#ffffff" opacity="0.5" />
      <circle cx="88" cy="82" r="16" fill="none" stroke={INK} strokeWidth="5" />
      <path
        d="M99.5 93.5 111 105"
        stroke={INK}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Reazione di Bity al punteggio. Le soglie seguono quelle già usate altrove
 * (padronanza al 70%, punteggio debole sotto il 45%) così l'espressione non
 * contraddice il colore dell'anello del punteggio accanto.
 */
export function moodForScore(pct: number): BityMood {
  if (pct >= 90) return "esulta";
  if (pct >= 70) return "felice";
  if (pct >= 45) return "pensieroso";
  return "spiacente";
}
