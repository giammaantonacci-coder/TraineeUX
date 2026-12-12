"use client";

import { useOptimistic, useTransition } from "react";
import { impostaLega } from "@/app/ritorno-actions";

/**
 * Dentro o fuori dalle leghe settimanali.
 *
 * Le leghe mettono il tuo nome (con l'iniziale del cognome) davanti a persone
 * che non conosci: deve potersi spegnere senza scrivere a nessuno. Uscendo si
 * sparisce subito dalla classifica della settimana.
 */
export function InterruttoreLega({ dentro }: { dentro: boolean }) {
  const [attivo, setAttivo] = useOptimistic(dentro);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={attivo}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setAttivo(!attivo);
          await impostaLega(!attivo);
        })
      }
      className="tappable flex w-full items-center justify-between gap-4 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[15px] font-bold">Partecipa alle leghe settimanali</span>
        <span className="block text-[13px] leading-snug text-ink-muted">
          Gli altri della lega vedono il tuo nome con l&apos;iniziale del cognome e gli XP
          della settimana. Nient&apos;altro.
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          attivo ? "bg-ink" : "bg-black/15"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${
            attivo ? "left-6" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}
