import type { Fonte } from "@/lib/types";
import type { Video } from "@/content/video";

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
          className={`flex gap-2.5 rounded-2xl px-3 py-2 text-[13px] leading-snug ${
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

/** Fonti e video di una riga di correzione, in coda alla spiegazione. */
export function Approfondisci({ fonti, video }: { fonti?: Fonte[]; video?: Video[] }) {
  return (
    <div className="mt-3 rounded-2xl bg-surface-muted px-3.5 py-3">
      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-muted">
        Per approfondire
      </p>
      {video?.length ? (
        <div className="mt-2">
          <ElencoVideo video={video} />
        </div>
      ) : null}
      {fonti?.length ? (
        <div className={video?.length ? "mt-3" : "mt-1.5"}>
          <ElencoFonti fonti={fonti} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * I video, come anteprime che si aprono su YouTube.
 *
 * L'anteprima è una copia nostra (public/video): finché non si tocca, il
 * browser non chiede niente a YouTube. Il video si apre fuori, in un'altra
 * scheda o nell'app di YouTube, così la correzione resta dov'era.
 */
export function ElencoVideo({ video }: { video: Video[] }) {
  return (
    <ul className="space-y-2">
      {video.map((v) => (
        <li key={v.id}>
          <a
            href={`https://www.youtube.com/watch?v=${v.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="tappable flex items-center gap-3 rounded-2xl bg-white/70 p-2 pr-3 hover:bg-white"
          >
            <span className="relative block h-[63px] w-[112px] shrink-0 overflow-hidden rounded-xl bg-black/10">
              {/* eslint-disable-next-line @next/next/no-img-element -- anteprima statica già della misura giusta */}
              <img
                src={`/video/${v.id}.jpg`}
                alt=""
                width={112}
                height={63}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 m-auto flex h-8 w-8 items-center justify-center rounded-full bg-ink/80"
              >
                <svg viewBox="0 0 24 24" className="ml-0.5 h-3.5 w-3.5 fill-white">
                  <path d="M7 4.8v14.4c0 .8.9 1.3 1.6.9l11.3-7.2c.6-.4.6-1.3 0-1.7L8.6 3.9C7.9 3.5 7 4 7 4.8Z" />
                </svg>
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[13px] font-semibold leading-snug">
                {v.titolo}
              </span>
              <span className="mt-0.5 block text-[12px] text-ink-muted">
                Video NN/g{v.minuti ? ` · ${v.minuti} min` : ""}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> (si apre su YouTube, fuori dall&apos;app)</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Un elenco di fonti. Con l'indirizzo è un link che apre in un'altra scheda —
 * chi sta leggendo una correzione non deve perderla per guardare la fonte;
 * senza, è un libro: titolo e autore bastano per trovarlo.
 */
export function ElencoFonti({ fonti }: { fonti: Fonte[] }) {
  return (
    <ul className="space-y-1.5 text-[13px] leading-snug">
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
