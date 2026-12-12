"use client";

import Link from "next/link";
import { useState } from "react";
import type { DomandaPubblica } from "@/lib/domande";
import { CardDomanda } from "@/components/CardDomanda";
import { Bity } from "@/components/Bity";

/**
 * Le domande da rivedere, una alla volta.
 *
 * Una alla volta perché il ripasso funziona se si risponde senza guardare la
 * soluzione della domanda accanto. Dopo ogni risposta la correzione resta
 * aperta finché non si va avanti: è lei la parte che insegna.
 */
export function SessioneRipasso({ domande: iniziali }: { domande: DomandaPubblica[] }) {
  // La lista si fissa all'apertura: ogni risposta aggiorna la pagina sul
  // server, e la lista nuova — senza la domanda appena azzeccata — farebbe
  // saltare l'indice a quella dopo ancora.
  const [domande] = useState(iniziali);
  const [indice, setIndice] = useState(0);
  const [risposta, setRisposta] = useState(false);
  const [giuste, setGiuste] = useState(0);

  if (indice >= domande.length) {
    return (
      <div className="card-light p-6 text-center">
        <Bity mood={giuste === domande.length ? "fiero" : "felice"} size={96} className="mx-auto" />
        <p className="mt-3 text-lg font-extrabold">Ripasso finito</p>
        <p className="mx-auto mt-1 max-w-sm text-[14px] leading-relaxed text-ink-muted">
          {giuste} su {domande.length} giuste. Quelle sbagliate tornano fra qualche giorno,
          quelle giuste escono dalla lista.
        </p>
        <Link
          href="/"
          className="tappable mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white"
        >
          Torna alla Home
        </Link>
      </div>
    );
  }

  const d = domande[indice];
  return (
    <div>
      <p className="mb-3 text-[13px] font-semibold text-ink-muted">
        Domanda {indice + 1} di {domande.length}
      </p>
      <CardDomanda
        key={d.chiave}
        domanda={d}
        fonte="ripasso"
        eyebrow="Ripasso"
        onRisposta={(r) => {
          setRisposta(true);
          if (r.esito?.giusta) setGiuste((g) => g + 1);
        }}
      />
      {risposta ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setRisposta(false);
              setIndice((i) => i + 1);
            }}
            className="tappable rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white"
          >
            {indice + 1 < domande.length ? "Prossima ›" : "Finisci"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
