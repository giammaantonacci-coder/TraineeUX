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
 * Non ha bocca: tutte le espressioni stanno negli occhi — forma, palpebre,
 * pupille. Ed è opaca, non lucida: il volume viene da sfumature morbide, una
 * luce in alto a sinistra e un bordo più scuro, come un oggetto di argilla e
 * non di plastica. Niente riflessi bianchi.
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
 * Quattro toni per tinta, dalla luce al bordo. Base e deep sono i pastelli
 * dell'app; light e bordo li allungano verso il bianco e verso lo scuro, che è
 * quello che serve per far girare la luce attorno a una forma senza lucidarla.
 */
const TINTS: Record<BityTint, { light: string; base: string; deep: string; bordo: string }> = {
  mint: { light: "#d6f7e8", base: "#9fe7c7", deep: "#6fd4a8", bordo: "#4bb98a" },
  sky: { light: "#d9f1fa", base: "#a8ddf0", deep: "#6cc7e8", bordo: "#46acd3" },
  butter: { light: "#fff3d1", base: "#ffe3a3", deep: "#f5c76a", bordo: "#dfa83f" },
  blush: { light: "#ffdcef", base: "#ffb6dc", deep: "#ff8ec9", bordo: "#ee6aae" },
  plum: { light: "#e6dcfc", base: "#cbb8f7", deep: "#a98ceb", bordo: "#8a68d8" },
};

const INK = "#0f1117";

/** Centro verticale degli occhi. Senza bocca scendono al centro della palla. */
const OCCHI_Y = 61;

/**
 * Il corpo si deforma con l'umore: è quello che rende un cerchio un personaggio
 * invece di un bollino. Schiacciato quando esulta o riposa, teso quando è
 * incuriosito. Scala orizzontale, verticale, spostamento in basso.
 */
const SQUASH: Record<BityMood, [number, number, number]> = {
  /* Il gradino zero: nessuna emozione, non un'emozione triste. */
  neutro: [1, 1, 0],
  felice: [1, 1, 0],
  /* Il corpo si tira su di mezzo punto: a 44 pixel non si nota da solo, ma si
     somma alla palpebra storta. */
  sicuro: [0.985, 1.025, -1],
  /* Petto in fuori: la sicurezza si vede da come sta. */
  fiero: [1.03, 1.05, -3],
  /* Resta dritto anche se esulta: nella scala dei livelli sta in fila con
     altri quattro, e uno schiacciato in mezzo sembrerebbe difettoso. */
  trionfante: [1, 1, 0],
  curioso: [0.975, 1.035, -1],
  esulta: [1.065, 0.935, 3],
  pensieroso: [1, 1, 0],
  spiacente: [1.035, 0.96, 2],
  assonnato: [1.05, 0.93, 4],
};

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

const STELLINE = new Set<BityMood>(["trionfante", "esulta"]);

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
  const [sx, sy, ty] = SQUASH[mood];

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
      <Occhio cx={cx} cy={OCCHI_Y} mood={mood} lato={lato} pelle={corpo} bianco={`url(#${id}-occhio)`} />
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
        {/* La luce: in alto a sinistra, sfuma verso il pastello e poi verso un
            bordo più scuro. In coordinate della figura, non del singolo
            elemento, così le palpebre — dipinte con la stessa sfumatura — si
            confondono con la pelle invece di sembrare toppe di un altro tono. */}
        <radialGradient id={`${id}-corpo`} gradientUnits="userSpaceOnUse" cx="46" cy="42" r="62">
          <stop offset="0" stopColor={t.light} />
          <stop offset="0.42" stopColor={t.base} />
          <stop offset="0.8" stopColor={t.deep} />
          <stop offset="1" stopColor={t.bordo} />
        </radialGradient>
        {/* Luce di rimbalzo dal basso: è il dettaglio che fa leggere una
            sfera opaca invece di un disco sfumato. */}
        <radialGradient id={`${id}-rimbalzo`} gradientUnits="userSpaceOnUse" cx="56" cy="104" r="34">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {/* L'occhio è una piccola sfera incassata: bianco al centro, appena
            in ombra verso il bordo alto, dove la palpebra lo copre. */}
        <radialGradient id={`${id}-occhio`} cx="0.5" cy="0.62" r="0.62">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.68" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfe4ea" />
        </radialGradient>
      </defs>

      {/* Ombra di contatto. Sta fuori dal gruppo che galleggia, e resta
          inchiodata a terra: quando il corpo sale lei si stringe, quando
          scende si allarga. */}
      <g className={float ? "bity-ombra" : undefined}>
        <ellipse cx="60" cy="108" rx="27" ry="4.5" fill={INK} opacity="0.08" />
        <ellipse cx="60" cy="108" rx="18" ry="3" fill={INK} opacity="0.06" />
      </g>

      <g className={float ? "animate-bity-float" : undefined}>
        {STELLINE.has(mood) ? <Sparkles color={t.deep} /> : null}

        {/* Due gruppi annidati e non uno: la deformazione dell'umore sta
            nell'attributo transform, il respiro in una animazione CSS. Sullo
            stesso elemento la seconda cancellerebbe la prima. */}
        <g transform={`translate(60 ${62 + ty}) scale(${sx} ${sy}) translate(-60 -62)`}>
          <g
            className={alive ? "bity-respiro" : undefined}
            style={alive ? { animationDelay: ritardo } : undefined}
          >
            <ellipse cx="60" cy="62" rx="42" ry="41" fill={corpo} />
            <ellipse cx="60" cy="62" rx="42" ry="41" fill={`url(#${id}-rimbalzo)`} />
            {occhio(46, -1)}
            {occhio(74, 1)}
          </g>
        </g>

        {/* La lente sta fuori dal gruppo che si deforma, come le stelline: un
            vetro schiacciato non sarebbe piu' un vetro. Dentro il gruppo che
            galleggia, invece, perche' Bity la tiene in mano e deve salire e
            scendere con lei. */}
        {lente ? <Lente /> : null}
      </g>
    </svg>
  );
}

/**
 * Un occhio, con tutta l'espressione dentro.
 *
 * Gli strumenti sono tre: la forma (tondo, ad arco, strizzato), la palpebra
 * — un lembo di pelle che scende sull'occhio, dritto, storto o pesante — e
 * dove guarda la pupilla. Senza bocca, è la palpebra a fare quasi tutto:
 * storta da un lato è sicurezza, abbassata ai lati esterni è tristezza,
 * pesante e bassa è sonno.
 *
 * lato: -1 per l'occhio sinistro, 1 per il destro, per le espressioni
 * asimmetriche o speculari.
 */
function Occhio({
  cx,
  cy,
  mood,
  lato,
  pelle,
  bianco,
}: {
  cx: number;
  cy: number;
  mood: BityMood;
  lato: -1 | 1;
  pelle: string;
  bianco: string;
}) {
  const sclera = (rx = 10, ry = 11) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={bianco} />;
  const pupilla = (dx: number, dy: number, r: number) => (
    <>
      <circle cx={cx + dx} cy={cy + dy} r={r} fill={INK} />
      {/* Un punto di luce piccolo e tenue: dà vita allo sguardo senza fare
          brillare la faccia. */}
      <circle cx={cx + dx - r * 0.35} cy={cy + dy - r * 0.42} r={r * 0.26} fill="#ffffff" opacity="0.75" />
    </>
  );
  /** Palpebra: il lembo di pelle sopra la linea da (sinistra) a (destra). */
  const palpebra = (ySx: number, yDx: number, curva = 0): ReactNode => (
    <>
      <path
        d={`M ${cx - 12.5} ${cy - 13.5} H ${cx + 12.5} V ${yDx} Q ${cx} ${(ySx + yDx) / 2 + curva} ${cx - 12.5} ${ySx} Z`}
        fill={pelle}
      />
      <path
        d={`M ${cx - 10.5} ${ySx + (yDx - ySx) * 0.05} Q ${cx} ${(ySx + yDx) / 2 + curva} ${cx + 10.5} ${yDx - (yDx - ySx) * 0.05}`}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
    </>
  );
  const tratto = (d: string) => (
    <path d={d} stroke={INK} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );

  switch (mood) {
    case "neutro":
      return (
        <>
          {sclera()}
          {pupilla(0, 0, 5)}
        </>
      );
    case "felice":
      // Pupille grandi e un po' in alto: lo sguardo contento.
      return (
        <>
          {sclera()}
          {pupilla(0, -1.5, 5.6)}
        </>
      );
    case "sicuro": {
      // Palpebre a mezz'asta inclinate nello stesso verso, e sguardo di lato:
      // "so quello che faccio". Non speculari, a differenza di spiacente: è
      // l'asimmetria della faccia intera a fare la differenza fra sicurezza e
      // tristezza.
      return (
        <>
          {sclera()}
          {pupilla(2.2, 1.8, 5)}
          {palpebra(cy - 1.5, cy - 5.5)}
        </>
      );
    }
    case "fiero":
      // Occhi ad arco: sorride con gli occhi.
      return tratto(`M ${cx - 8.5} ${cy + 3} Q ${cx} ${cy - 8} ${cx + 8.5} ${cy + 3}`);
    case "trionfante": {
      // Pupille a stella.
      const r = 7.5;
      const s = `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
      return (
        <>
          {sclera(10.5, 11.5)}
          <path d={s} fill={INK} />
        </>
      );
    }
    case "esulta":
      // Strizzati: > <
      return lato < 0
        ? tratto(`M ${cx - 6} ${cy - 7} L ${cx + 5} ${cy} L ${cx - 6} ${cy + 7}`)
        : tratto(`M ${cx + 6} ${cy - 7} L ${cx - 5} ${cy} L ${cx + 6} ${cy + 7}`);
    case "curioso": {
      // Spalancati, e uno più grande dell'altro: la curiosità è un po' storta.
      const k = lato < 0 ? 1 : 1.16;
      return (
        <>
          {sclera(10.5 * k, 11.5 * k)}
          {pupilla(0, -1, 3.8 * k)}
        </>
      );
    }
    case "pensieroso":
      // Guarda di lato verso l'alto, palpebre appena abbassate.
      return (
        <>
          {sclera()}
          {pupilla(-4, -1, 4.6)}
          {palpebra(cy - 8.5, cy - 8.5)}
        </>
      );
    case "spiacente": {
      // Palpebre che scendono verso l'esterno e sguardo in basso.
      const esterno = cy - 0.5;
      const interno = cy - 7.5;
      return (
        <>
          {sclera()}
          {pupilla(0, 3.5, 4.6)}
          {lato < 0 ? palpebra(esterno, interno) : palpebra(interno, esterno)}
        </>
      );
    }
    case "assonnato":
      // Palpebre pesanti, a metà dell'occhio.
      return (
        <>
          {sclera()}
          {pupilla(0, 4, 4.4)}
          {palpebra(cy + 1.5, cy + 1.5, 3)}
        </>
      );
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

/** Stelline dell'esultanza: fuori dal corpo, così non si deformano con lui. */
function Sparkles({ color }: { color: string }) {
  const star = (x: number, y: number, s: number) =>
    `M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`;
  return (
    <g fill={color}>
      <path d={star(15, 40, 7)} opacity="0.75" />
      <path d={star(105, 50, 5.5)} opacity="0.6" />
      <path d={star(22, 88, 4.5)} opacity="0.5" />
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
