import type { Fonte } from "@/lib/types";

/*
 * I pezzi della correzione di una domanda, usati dagli esercizi e dalle
 * domande singole (quella del giorno e il ripasso).
 */

/**
 * Le opzioni di una domanda, a correzione: tutte, in ordine e con la lettera.
 *
 * La spiegazione ragiona per lettere — "la (a) ripete l'errore", "la (c)
 * sbaglia su Hick" — ma durante il quiz le opzioni arrivano mescolate e senza
 * lettere. Qui tornano nell'ordine in cui sono scritte, così ogni lettera
 * della spiegazione ha davanti la sua risposta. La giusta e la propria sono
 * segnate anche a parole, non solo col colore.
 */
export function OpzioniCorrette({
  opzioni,
}: {
  opzioni: { lettera: string; label: string; scelta: boolean; giusta: boolean }[];
}) {
  return (
    <ol className="space-y-1.5">
      {opzioni.map((o) => (
        <li
          key={o.lettera}
          className={`flex gap-2.5 rounded-2xl px-3 py-2 text-[14px] leading-snug ${
            o.giusta ? "bg-mint/45" : o.scelta ? "bg-blush/35" : "text-ink-muted"
          }`}
        >
          <span className="w-4 shrink-0 font-bold text-ink">{o.lettera}</span>
          <span className="min-w-0 flex-1">
            <span className={o.giusta || o.scelta ? "text-ink" : undefined}>{o.label}</span>
            {o.giusta || o.scelta ? (
              <span className="mt-0.5 block text-[12px] font-bold text-ink/70">
                {o.giusta && o.scelta
                  ? "La tua risposta: giusta"
                  : o.giusta
                    ? "Risposta giusta"
                    : "La tua risposta"}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Le fonti di una riga di correzione, in coda alla spiegazione. */
export function Approfondisci({ fonti }: { fonti: Fonte[] }) {
  return (
    <div className="mt-3 rounded-2xl bg-surface-muted px-3.5 py-3">
      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-muted">
        Per approfondire
      </p>
      <div className="mt-1.5">
        <ElencoFonti fonti={fonti} />
      </div>
    </div>
  );
}

/**
 * Un elenco di fonti. Con l'indirizzo è un link che apre in un'altra scheda —
 * chi sta leggendo una correzione non deve perderla per guardare la fonte;
 * senza, è un libro: titolo e autore bastano per trovarlo.
 */
export function ElencoFonti({ fonti }: { fonti: Fonte[] }) {
  return (
    <ul className="space-y-1.5 text-[14px] leading-snug">
      {fonti.map((f) => (
        <li key={f.titolo}>
          {f.url ? (
            <a
              href={f.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline decoration-black/25 underline-offset-2 hover:decoration-ink"
            >
              {f.titolo}
              <span aria-hidden="true"> ↗</span>
              <span className="sr-only"> (si apre in una nuova scheda)</span>
            </a>
          ) : (
            <span>{f.titolo}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
