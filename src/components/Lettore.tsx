"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CheckIcon } from "@/components/icons";

/**
 * I pezzi del lettore a tutto schermo degli esercizi, sul modello di Uxcel:
 * fondo bianco, la X per uscire, la barra di avanzamento e il menu in alto,
 * una cosa sola per schermata e il pulsante in fondo.
 *
 * Copre tutta l'app, barra di navigazione compresa: mentre si risponde non
 * serve altro, e un tocco sulla navigazione in basso a metà esercizio
 * buttava via le risposte.
 */

export function Lettore({
  passo,
  avanzamento,
  onEsci,
  menu,
  pulsante,
  children,
}: {
  /** cambia a ogni schermata: riporta lo scorrimento in cima */
  passo: number;
  /** da 0 a 100 */
  avanzamento: number;
  onEsci: () => void;
  menu: { etichetta: string; onClick: () => void }[];
  pulsante: { etichetta: string; onClick: () => void; disabilitato?: boolean; occupato?: boolean };
  children: ReactNode;
}) {
  const corpo = useRef<HTMLDivElement>(null);
  const [menuAperto, setMenuAperto] = useState(false);

  useEffect(() => {
    corpo.current?.scrollTo({ top: 0 });
  }, [passo]);

  // Sotto il lettore la pagina non deve scorrere: su iOS lo scorrimento
  // passerebbe al documento e farebbe rimbalzare la barra in basso.
  useEffect(() => {
    const prima = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prima;
    };
  }, []);

  // Fuori dall'albero della pagina, direttamente nel body: il contenitore
  // della pagina ha un'animazione d'ingresso, che crea un suo livello, e lì
  // dentro la barra di navigazione dell'app restava sopra il lettore.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Esercizio"
      className="fixed inset-0 z-[60] flex flex-col bg-[#fcfcfd]"
    >
      <div className="mx-auto flex w-full max-w-xl items-center gap-4 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <button
          type="button"
          onClick={onEsci}
          aria-label="Esci dall'esercizio"
          className="tappable -ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted active:bg-black/5"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div
          role="progressbar"
          aria-label="Avanzamento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(avanzamento)}
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]"
        >
          <div
            className="h-full rounded-full bg-ink transition-[width] duration-300"
            style={{ width: `${Math.max(4, Math.min(100, avanzamento))}%` }}
          />
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuAperto((a) => !a)}
            aria-label="Altre azioni"
            aria-expanded={menuAperto}
            className="tappable -mr-1 flex h-10 w-10 items-center justify-center rounded-full text-ink-muted active:bg-black/5"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="currentColor">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
          {menuAperto ? (
            <ul className="absolute right-0 top-11 z-10 w-56 overflow-hidden rounded-2xl border border-black/10 bg-white py-1 shadow-[0_18px_36px_-16px_rgba(15,17,23,0.35)]">
              {menu.map((v) => (
                <li key={v.etichetta}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuAperto(false);
                      v.onClick();
                    }}
                    className="block w-full px-4 py-3 text-left text-[14px] font-semibold active:bg-black/5"
                  >
                    {v.etichetta}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div ref={corpo} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-xl px-4 pb-8 pt-3">{children}</div>
      </div>

      <div className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
        <button
          type="button"
          onClick={pulsante.onClick}
          disabled={pulsante.disabilitato || pulsante.occupato}
          aria-busy={pulsante.occupato}
          className="tappable w-full rounded-2xl bg-ink py-4 text-[15px] font-bold text-white disabled:opacity-30"
        >
          {pulsante.etichetta}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Il titolo di una schermata: la domanda, a corpo pieno e allineata a sinistra. */
export function Domanda({ children }: { children: ReactNode }) {
  return <h2 className="text-[18px] font-semibold leading-snug">{children}</h2>;
}

/**
 * Una risposta: una card larga con il testo, bordo che si scurisce quando è
 * scelta. Con più risposte possibili compare la casella a destra, perché la
 * differenza fra «una sola» e «quante vuoi» si deve vedere prima di toccare.
 */
export function Opzione({
  etichetta,
  scelta,
  multipla = false,
  onClick,
}: {
  etichetta: string;
  scelta: boolean;
  multipla?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={multipla ? "checkbox" : "radio"}
      aria-checked={scelta}
      onClick={onClick}
      className={`tappable flex w-full items-center gap-3 rounded-2xl border-[1.5px] bg-white px-5 py-[18px] text-left text-[15px] leading-snug ${
        scelta ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-black/[0.09] active:bg-black/[0.02]"
      }`}
    >
      <span className="min-w-0 flex-1">{etichetta}</span>
      {multipla ? (
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] ${
            scelta ? "border-ink bg-ink text-white" : "border-black/20"
          }`}
        >
          {scelta ? <CheckIcon className="h-4 w-4" /> : null}
        </span>
      ) : null}
    </button>
  );
}

/**
 * La cornice colorata attorno a una schermata disegnata, come le immagini
 * delle domande di Uxcel: lo schermo sta su un fondo pieno e si legge come
 * «guarda questo», separato dalle risposte sotto.
 */
export function Cornice({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-[#4f9e99] p-4">
      <div className="overflow-hidden rounded-xl bg-white">{children}</div>
    </div>
  );
}

export interface PaginaTeoria {
  titolo: string;
  paragrafi: string[];
  /** posizione dentro la lezione, per «1 di 3» */
  n: number;
  di: number;
  fonte?: string;
}

/**
 * La teoria a pagine brevi: le lezioni sono di due-trecento parole, e su un
 * telefono un blocco così si scorre senza leggerlo. Le pagine si chiudono a
 * circa ottanta parole; un elenco resta attaccato al paragrafo che lo
 * introduce.
 */
export function impagina(
  lezioni: { title: string; body: string[]; source?: string }[],
): PaginaTeoria[] {
  const out: PaginaTeoria[] = [];
  for (const l of lezioni) {
    const pagine: string[][] = [];
    let corrente: string[] = [];
    let parole = 0;
    for (const p of l.body) {
      const elenco = p.startsWith("— ");
      const n = p.split(/\s+/).length;
      if (corrente.length > 0 && !elenco && parole + n > 80) {
        pagine.push(corrente);
        corrente = [];
        parole = 0;
      }
      corrente.push(p);
      parole += n;
    }
    if (corrente.length) pagine.push(corrente);
    pagine.forEach((paragrafi, i) =>
      out.push({
        titolo: l.title,
        paragrafi,
        n: i + 1,
        di: pagine.length,
        fonte: i === pagine.length - 1 ? l.source : undefined,
      }),
    );
  }
  return out;
}
