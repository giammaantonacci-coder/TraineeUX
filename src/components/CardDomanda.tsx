"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { rispondiDomanda, type RispostaDomanda } from "@/app/ritorno-actions";
import type { DomandaPubblica, EsitoDomanda } from "@/lib/domande";
import { levelMeta } from "@/lib/progression";
import { Pill } from "@/components/ui";
import { Approfondisci, OpzioniCorrette } from "@/components/correzione";

/**
 * Una domanda sola, con la sua correzione subito sotto.
 *
 * È la forma più corta di allenamento dell'app: trenta secondi, e la serie
 * resta viva anche nei giorni in cui un esercizio intero non ci sta. Per
 * questo sta in cima alla Home e non in una pagina a parte.
 *
 * Prima si sceglie e poi si conferma, come nei quiz: un tocco solo
 * risponderebbe anche quando il dito scivola mentre si scorre.
 */
export function CardDomanda({
  domanda,
  fonte,
  esitoIniziale = null,
  eyebrow,
  onRisposta,
}: {
  domanda: DomandaPubblica;
  fonte: "giorno" | "ripasso";
  esitoIniziale?: EsitoDomanda | null;
  eyebrow: string;
  onRisposta?: (r: RispostaDomanda) => void;
}) {
  const [scelta, setScelta] = useState<string | null>(null);
  const [risposta, setRisposta] = useState<RispostaDomanda | null>(
    esitoIniziale ? { ok: true, esito: esitoIniziale, giaRisposto: true } : null,
  );
  const [pending, startTransition] = useTransition();
  const nome = useId();
  const esitoRef = useRef<HTMLParagraphElement>(null);
  const risposto = Boolean(risposta?.esito) && !risposta?.giaRisposto;

  // Rispondendo, il pulsante premuto sparisce con tutte le opzioni: senza
  // spostare il focus sull'esito, chi usa la tastiera o uno screen reader
  // ripartirebbe dall'inizio della pagina.
  useEffect(() => {
    if (risposto) esitoRef.current?.focus();
  }, [risposto]);

  const esito = risposta?.esito ?? null;
  const xpInPalio = fonte === "giorno" ? 5 : 3;

  // Già risposta in un'altra visita: la Home non deve ripresentare ogni
  // volta tutta la correzione, che resta a un tocco per chi la vuole rileggere.
  if (esitoIniziale && risposta?.esito === esitoIniziale) {
    return (
      <section className="card-light p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">
            {eyebrow}
          </p>
          <Pill size="sm" tone={esitoIniziale.giusta ? "mint" : "neutral"}>
            {esitoIniziale.giusta ? "Fatta, giusta" : "Fatta"}
          </Pill>
        </div>
        <p className="mt-2 text-[14px] font-bold leading-snug">{domanda.prompt}</p>
        <p className="mt-1 text-[13px] text-ink-muted">Domani ne arriva un&apos;altra.</p>
        <details className="group mt-3">
          <summary className="tappable -ml-2 inline-flex cursor-pointer list-none rounded-full px-2 py-1.5 text-[13px] font-semibold text-ink-muted hover:text-ink">
            <span className="group-open:hidden">Rivedi la correzione ›</span>
            <span className="hidden group-open:inline">Nascondi la correzione</span>
          </summary>
          <div className="mt-2">
            <OpzioniCorrette opzioni={esitoIniziale.opzioni} />
            <p className="mt-3 border-t border-black/5 pt-3 text-[13px] leading-relaxed">
              {esitoIniziale.explanation}
            </p>
            {esitoIniziale.fonti?.length || esitoIniziale.video?.length ? (
              <Approfondisci fonti={esitoIniziale.fonti} video={esitoIniziale.video} />
            ) : null}
          </div>
        </details>
      </section>
    );
  }

  function invia() {
    if (!scelta || pending) return;
    startTransition(async () => {
      const r = await rispondiDomanda(domanda.chiave, scelta, fonte);
      setRisposta(r);
      if (r.ok) onRisposta?.(r);
    });
  }

  return (
    <section className="card-light p-5" aria-live="polite">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">
          {eyebrow}
        </p>
        <Pill size="sm">{levelMeta(domanda.level).name}</Pill>
      </div>
      <p className="text-[15px] font-bold leading-snug">{domanda.prompt}</p>
      <p className="mt-1 text-[13px] text-ink-muted">{domanda.moduleTitle}</p>

      {esito ? (
        <div className="mt-4">
          <p
            ref={esitoRef}
            tabIndex={-1}
            className={`mb-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-bold outline-none ${
              esito.giusta ? "bg-mint/60" : "bg-blush/45"
            }`}
          >
            {titoloEsito(risposta, esito)}
          </p>
          <OpzioniCorrette opzioni={esito.opzioni} />
          <p className="mt-3 border-t border-black/5 pt-3 text-[13px] leading-relaxed">
            {esito.explanation}
          </p>
          {esito.fonti?.length || esito.video?.length ? (
            <Approfondisci fonti={esito.fonti} video={esito.video} />
          ) : null}
          {risposta?.salvataggiUsati ? (
            <p className="mt-3 text-[13px] font-semibold text-ink-muted">
              Un salvataggio ha coperto il giorno saltato: la serie è salva.
            </p>
          ) : null}
        </div>
      ) : (
        <fieldset className="mt-4" disabled={pending}>
          <legend className="sr-only">Scegli una risposta</legend>
          <div className="space-y-2">
            {domanda.options.map((o) => (
              <label
                key={o.id}
                className={`tappable flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-[14px] leading-relaxed ${
                  scelta === o.id ? "border-ink bg-ink/5" : "border-black/10 hover:border-black/25"
                }`}
              >
                <input
                  type="radio"
                  name={nome}
                  value={o.id}
                  checked={scelta === o.id}
                  onChange={() => setScelta(o.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0f1117]"
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
          {risposta && !risposta.ok ? (
            <p role="alert" className="mt-3 rounded-2xl bg-blush/45 px-3.5 py-2.5 text-[13px] font-semibold">
              {risposta.errore}
            </p>
          ) : null}
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-ink-muted">
              {xpInPalio > 0 ? `+${xpInPalio} XP se è giusta` : null}
            </span>
            <button
              type="button"
              onClick={invia}
              disabled={!scelta || pending}
              className="tappable rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white disabled:opacity-40"
            >
              {pending ? "Un attimo…" : "Rispondi"}
            </button>
          </div>
        </fieldset>
      )}
    </section>
  );
}

function titoloEsito(r: RispostaDomanda | null, e: EsitoDomanda): string {
  // Riaprendo la Home dopo aver risposto non si sa più cosa si era scelto,
  // solo com'era andata: il titolo lo dice senza inventare il resto.
  if (r?.giaRisposto && r.xp === undefined) {
    return e.giusta ? "Oggi hai risposto giusto." : "Oggi non era questa: ecco la giusta.";
  }
  const xp = r?.xp ? ` +${r.xp} XP` : "";
  return e.giusta ? `Giusta.${xp}` : `Non era questa.${xp}`;
}
