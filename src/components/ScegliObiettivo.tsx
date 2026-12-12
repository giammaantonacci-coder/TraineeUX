"use client";

import { useOptimistic, useTransition } from "react";
import { impostaObiettivo } from "@/app/ritorno-actions";
import { OBIETTIVI, type ObiettivoId } from "@/lib/obiettivi";
import { CheckIcon } from "@/components/icons";

/**
 * La scelta dell'obiettivo: un tocco, nessun "salva".
 *
 * In Home compare finché non se n'è scelto uno, e mette davanti i moduli che
 * servono a quello; nel profilo resta per cambiarlo. Non chiude niente: il
 * percorso resta tutto aperto, cambia solo l'ordine dei consigli.
 */
export function ScegliObiettivo({
  attuale,
  compatto = false,
}: {
  attuale: ObiettivoId | null;
  compatto?: boolean;
}) {
  const [scelto, setScelto] = useOptimistic(attuale);
  const [pending, startTransition] = useTransition();

  function scegli(id: ObiettivoId | null) {
    startTransition(async () => {
      setScelto(id);
      await impostaObiettivo(id);
    });
  }

  return (
    <div aria-busy={pending}>
      <ul className={compatto ? "flex flex-wrap gap-2" : "space-y-2"}>
        {OBIETTIVI.map((o) => {
          const attivo = scelto === o.id;
          return (
            <li key={o.id}>
              <button
                type="button"
                aria-pressed={attivo}
                onClick={() => scegli(attivo && !compatto ? null : o.id)}
                className={
                  compatto
                    ? `tappable rounded-full border px-3.5 py-2 text-[14px] font-semibold ${
                        attivo ? "border-ink bg-ink text-white" : "border-black/10 bg-white/70"
                      }`
                    : `tappable flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left ${
                        attivo ? "border-ink bg-ink/5" : "border-black/10 hover:border-black/25"
                      }`
                }
              >
                {compatto ? (
                  o.nome
                ) : (
                  <>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        attivo ? "bg-ink text-white" : "border border-black/20"
                      }`}
                    >
                      {attivo ? <CheckIcon className="h-3 w-3" /> : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold">{o.nome}</span>
                      <span className="block text-[13px] leading-snug text-ink-muted">
                        {o.descrizione}
                      </span>
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
