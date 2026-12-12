"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  correggi,
  domandaDelGiorno,
  domandaPerChiave,
  type EsitoDomanda,
} from "@/lib/domande";
import { OBIETTIVI, type ObiettivoId } from "@/lib/obiettivi";

/**
 * Azioni delle funzioni che fanno tornare: rispondere a una domanda,
 * scegliere un obiettivo, entrare o uscire dalla lega.
 *
 * Come per gli amici, i limiti veri stanno nel database (XP massimi, una
 * domanda del giorno sola, colonne del profilo scrivibili): qui si corregge e
 * si traduce, ma un controllo scritto solo in questo file si potrebbe saltare.
 */

export interface RispostaDomanda {
  ok: boolean;
  errore?: string;
  esito?: EsitoDomanda;
  xp?: number;
  serie?: number;
  salvataggiUsati?: number;
  giaRisposto?: boolean;
}

/** XP di una domanda singola: poca cosa rispetto a un esercizio, apposta. */
const XP = {
  giorno: { giusta: 5, sbagliata: 2 },
  ripasso: { giusta: 3, sbagliata: 0 },
} as const;

export async function rispondiDomanda(
  chiave: string,
  sceltaId: string,
  fonte: "giorno" | "ripasso",
): Promise<RispostaDomanda> {
  if (fonte !== "giorno" && fonte !== "ripasso") {
    return { ok: false, errore: "Richiesta non valida." };
  }
  const d = domandaPerChiave(chiave);
  if (!d || !d.domanda.options.some((o) => o.id === sceltaId)) {
    return { ok: false, errore: "Domanda non trovata." };
  }
  // La domanda del giorno è una sola: rispondere a un'altra con fonte
  // "giorno" vorrebbe dire scegliersi la più facile.
  if (fonte === "giorno" && domandaDelGiorno().chiave !== chiave) {
    return {
      ok: false,
      errore: "Nel frattempo la domanda del giorno è cambiata. Ricarica la pagina.",
    };
  }

  const esito = correggi(d, sceltaId);
  const xp = XP[fonte][esito.giusta ? "giusta" : "sbagliata"];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("registra_risposta", {
    p_chiave: chiave,
    p_giusta: esito.giusta,
    p_fonte: fonte,
    p_xp: xp,
  });
  if (error) {
    return { ok: false, errore: "Non siamo riusciti a salvare la risposta. Riprova." };
  }

  const r = (data ?? {}) as {
    gia_risposto?: boolean;
    xp_awarded?: number;
    streak?: number;
    salvataggi_usati?: number;
  };

  revalidatePath("/");
  revalidatePath("/oggi");
  revalidatePath("/ripasso");
  revalidatePath("/amici");

  if (r.gia_risposto) {
    return { ok: true, esito, giaRisposto: true, xp: 0 };
  }
  return {
    ok: true,
    esito,
    xp: r.xp_awarded ?? 0,
    serie: r.streak,
    salvataggiUsati: r.salvataggi_usati ?? 0,
  };
}

export async function impostaObiettivo(obiettivo: ObiettivoId | null): Promise<{ ok: boolean }> {
  if (obiettivo !== null && !OBIETTIVI.some((o) => o.id === obiettivo)) {
    return { ok: false };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return { ok: false };
  const { error } = await supabase.from("profiles").update({ obiettivo }).eq("id", id);
  revalidatePath("/");
  revalidatePath("/oggi");
  revalidatePath("/profilo");
  return { ok: !error };
}

export async function impostaLega(dentro: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return { ok: false };
  const { error } = await supabase
    .from("profiles")
    .update({ in_lega: Boolean(dentro) })
    .eq("id", id);
  revalidatePath("/");
  revalidatePath("/oggi");
  revalidatePath("/amici");
  revalidatePath("/profilo");
  return { ok: !error };
}
