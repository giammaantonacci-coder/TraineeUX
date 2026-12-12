import Link from "next/link";
import type { StatoLega } from "@/lib/ritorno";
import { TrophyIcon } from "@/components/icons";

/**
 * La lega della settimana: fino a venti persone della stessa divisione, che
 * da lunedì si contano gli XP.
 *
 * Esiste accanto agli amici, non al posto loro. Gli amici sono pochi e
 * spesso nessuno, e una classifica di uno non spinge nessuno a tornare; la
 * lega c'è dal primo esercizio. I primi tre salgono di divisione, gli ultimi
 * tre scendono: è quello che dà un motivo per tornare giovedì e non solo
 * lunedì.
 *
 * Degli altri si vede solo nome e iniziale del cognome, e gli XP della
 * settimana: sono sconosciuti, e non c'è altro che serva sapere.
 */

export const DIVISIONI = ["Schizzo", "Wireframe", "Prototipo", "Rifinitura", "Pixel perfect"];

export function nomeDivisione(d: number): string {
  return DIVISIONI[Math.max(0, Math.min(DIVISIONI.length - 1, d))];
}

/** Quanti salgono e quanti scendono, con le stesse soglie del database. */
function zone(totale: number) {
  return {
    salgono: totale >= 3 ? 3 : 0,
    scendono: totale >= 6 ? 3 : 0,
  };
}

/** Giorni alla chiusura: la lega finisce lunedì a mezzanotte, ora italiana. */
export function giorniAllaFine(settimana: string, oggi: string): number {
  const fine = Date.parse(`${settimana}T00:00:00Z`) + 7 * 86_400_000;
  return Math.max(1, Math.round((fine - Date.parse(`${oggi}T00:00:00Z`)) / 86_400_000));
}

function scadenza(giorni: number): string {
  return giorni === 1 ? "Chiude stanotte" : `Chiude fra ${giorni} giorni`;
}

export function LegaCompleta({ lega, oggi }: { lega: StatoLega; oggi: string }) {
  if (lega.tipo === "esclusa") {
    return (
      <div className="card-light p-5">
        <p className="font-bold">Non partecipi alle leghe</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          Puoi rientrare quando vuoi dal profilo: entri nella lega della settimana al primo
          esercizio.
        </p>
        <Link
          href="/profilo#preferenze"
          className="tappable mt-3 inline-flex rounded-full bg-black/5 px-4 py-2 text-[13px] font-bold"
        >
          Vai al profilo
        </Link>
      </div>
    );
  }

  if (lega.tipo === "fuori") {
    return (
      <div className="card-light p-5">
        <p className="font-bold">Divisione {nomeDivisione(lega.divisione)}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          Entri nella lega di questa settimana al primo esercizio, o rispondendo alla domanda
          del giorno. Ti mettiamo con altre persone della tua divisione, fino a venti.
        </p>
      </div>
    );
  }

  const { salgono, scendono } = zone(lega.righe.length);
  const totale = lega.righe.length;
  const giorni = giorniAllaFine(lega.settimana, oggi);

  return (
    <div className="card-light overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <div>
          <p className="font-bold">Divisione {nomeDivisione(lega.divisione)}</p>
          <p className="text-[13px] text-ink-muted">{scadenza(giorni)}</p>
        </div>
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-butter"
        >
          <TrophyIcon className="h-[22px] w-[22px]" />
        </span>
      </div>
      <ol className="border-t border-black/[0.06]">
        {lega.righe.map((r, i) => {
          const sale = r.xp > 0 && r.posizione <= salgono && lega.divisione < DIVISIONI.length - 1;
          const scende = scendono > 0 && i >= totale - scendono && lega.divisione > 0;
          return (
            <li
              key={`${r.nome}-${i}`}
              className={`flex items-center gap-3 px-5 py-2.5 text-[14px] ${
                r.sonoIo ? "bg-mint/40 font-bold" : ""
              } ${i > 0 ? "border-t border-black/[0.04]" : ""}`}
            >
              <span className="w-6 shrink-0 text-right font-bold tabular-nums text-ink-muted">
                {r.posizione}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {r.sonoIo ? `${r.nome} (tu)` : r.nome}
              </span>
              {sale ? (
                <span className="shrink-0 rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-ink">sale</span>
              ) : scende ? (
                <span className="shrink-0 rounded-full bg-blush/70 px-2 py-0.5 text-[11px] font-bold text-ink">scende</span>
              ) : null}
              <span className="w-16 shrink-0 text-right tabular-nums">{r.xp} XP</span>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-black/[0.06] px-5 py-3 text-[13px] leading-relaxed text-ink-muted">
        {salgono > 0
          ? `I primi ${salgono} salgono di divisione${scendono > 0 ? `, gli ultimi ${scendono} scendono` : ""}.`
          : "Quando la lega si riempie, i primi tre salgono di divisione."}{" "}
        Contano gli XP da lunedì: esercizi, domanda del giorno e ripasso.
      </p>
    </div>
  );
}

/** Una riga in Home: dove sei e quanto manca. Il resto sta negli Amici. */
export function LegaAnteprima({ lega, oggi }: { lega: StatoLega; oggi: string }) {
  if (lega.tipo === "esclusa") return null;

  let titolo: string;
  let sotto: string;
  if (lega.tipo === "fuori") {
    titolo = `Lega ${nomeDivisione(lega.divisione)}`;
    sotto = "Ci entri al primo esercizio della settimana";
  } else {
    const io = lega.righe.find((r) => r.sonoIo);
    const { salgono } = zone(lega.righe.length);
    titolo = `Lega ${nomeDivisione(lega.divisione)}: ${io?.posizione ?? "–"}° su ${lega.righe.length}`;
    const terzo = lega.righe[salgono - 1];
    const distacco = io && terzo && io.posizione > salgono ? terzo.xp - io.xp + 1 : 0;
    sotto =
      distacco > 0
        ? `${distacco} XP per entrare fra i primi ${salgono} · ${scadenza(giorniAllaFine(lega.settimana, oggi)).toLowerCase()}`
        : scadenza(giorniAllaFine(lega.settimana, oggi));
  }

  return (
    <Link
      href="/amici#lega"
      className="card-light tappable flex items-center gap-4 p-4 hover:-translate-y-0.5 active:bg-black/[0.02]"
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter"
      >
        <TrophyIcon className="h-[22px] w-[22px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{titolo}</span>
        <span className="block text-[13px] leading-snug text-ink-muted">{sotto}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-ink-muted">
        ›
      </span>
    </Link>
  );
}
