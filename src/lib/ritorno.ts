import "server-only";
import { createClient } from "./supabase/server";
import {
  codaRipasso,
  correggi,
  domandaDelGiorno,
  oggiInItalia,
  pubblica,
  risposteDaiTentativi,
  type DomandaCompleta,
  type DomandaPubblica,
  type EsitoDomanda,
} from "./domande";

/**
 * Le letture delle cose che fanno tornare: domanda del giorno, ripasso, lega,
 * certificati.
 *
 * Ognuna degrada a "niente" se la lettura non riesce. Sono sezioni in più
 * della Home, e nessuna deve poter far cadere la schermata principale.
 */

async function utente() {
  const supabase = await createClient();
  try {
    const { data } = await supabase.auth.getClaims();
    const id = data?.claims?.sub;
    return id ? { supabase, id } : null;
  } catch {
    return null;
  }
}

export interface StatoDomande {
  oggi: {
    domanda: DomandaPubblica;
    /** valorizzato se oggi si è già risposto: la card mostra la correzione */
    esito: EsitoDomanda | null;
  };
  /** domande sbagliate da rivedere, le più vecchie prima */
  ripasso: DomandaCompleta[];
}

export async function getStatoDomande(): Promise<StatoDomande | null> {
  const u = await utente();
  if (!u) return null;
  const { supabase, id } = u;
  const giorno = oggiInItalia();

  const [risposteRes, tentativiRes] = await Promise.all([
    supabase
      .from("risposte_domande")
      .select("chiave, giusta, fonte, giorno, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(400),
    supabase
      .from("attempts")
      .select("module_id, exercise_id, answer, created_at")
      .eq("user_id", id)
      .eq("exercise_type", "quiz")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const risposte =
    (risposteRes.data as
      | { chiave: string; giusta: boolean; fonte: string; giorno: string; created_at: string }[]
      | null) ?? [];
  const tentativi =
    (tentativiRes.data as
      | { module_id: string; exercise_id: string; answer: unknown; created_at: string }[]
      | null) ?? [];

  const diOggi = domandaDelGiorno(giorno);
  const giaData = risposte.find((r) => r.fonte === "giorno" && r.giorno === giorno);
  // La scelta non si conserva, solo se era giusta: per la correzione basta.
  // Chi ha sbagliato vede la giusta segnata, senza la propria accanto.
  const esito = giaData
    ? correggi(diOggi, giaData.giusta ? diOggi.domanda.correctId : "")
    : null;

  const ripasso = codaRipasso([
    ...risposteDaiTentativi(tentativi),
    ...risposte.map((r) => ({ chiave: r.chiave, giusta: r.giusta, quando: r.created_at })),
  ]);

  return {
    oggi: { domanda: pubblica(diOggi), esito },
    ripasso,
  };
}

/* ------------------------------------------------------------------ */
/* Lega                                                                */
/* ------------------------------------------------------------------ */

export interface RigaLega {
  nome: string;
  sonoIo: boolean;
  xp: number;
  posizione: number;
}

export type StatoLega =
  | { tipo: "esclusa" }
  | { tipo: "fuori"; divisione: number }
  | { tipo: "dentro"; divisione: number; settimana: string; righe: RigaLega[] };

export async function getLega(): Promise<StatoLega | null> {
  const u = await utente();
  if (!u) return null;
  const { data, error } = await u.supabase.rpc("lega_corrente");
  if (error || !data) return null;
  const d = data as {
    esclusa?: boolean;
    iscritta?: boolean;
    divisione?: number;
    settimana?: string;
    righe?: { nome: string; sono_io: boolean; xp: number; posizione: number }[];
  };
  if (d.esclusa) return { tipo: "esclusa" };
  if (!d.iscritta) return { tipo: "fuori", divisione: d.divisione ?? 0 };
  return {
    tipo: "dentro",
    divisione: d.divisione ?? 0,
    settimana: d.settimana ?? "",
    righe: (d.righe ?? []).map((r) => ({
      nome: r.nome,
      sonoIo: r.sono_io,
      xp: r.xp,
      posizione: r.posizione,
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Certificati                                                         */
/* ------------------------------------------------------------------ */

export interface Certificato {
  id: string;
  moduleId: string;
  nome: string;
  rilasciatoAt: string;
}

export async function getCertificati(): Promise<Certificato[]> {
  const u = await utente();
  if (!u) return [];
  const { data } = await u.supabase
    .from("certificati")
    .select("id, module_id, nome, rilasciato_at")
    .eq("user_id", u.id)
    .order("rilasciato_at", { ascending: false });
  return (
    (data as { id: string; module_id: string; nome: string; rilasciato_at: string }[] | null) ??
    []
  ).map((c) => ({ id: c.id, moduleId: c.module_id, nome: c.nome, rilasciatoAt: c.rilasciato_at }));
}

/**
 * Rilascia il certificato di un modulo, se è meritato, e ne torna l'id.
 *
 * Il controllo vero lo fa il database: almeno il 70% in ogni esercizio del
 * modulo. Chiamarla due volte torna lo stesso certificato.
 */
export async function rilasciaCertificato(
  moduleId: string,
  esercizi: number,
): Promise<string | null> {
  const u = await utente();
  if (!u) return null;
  const { data, error } = await u.supabase.rpc("rilascia_certificato", {
    p_module_id: moduleId,
    p_esercizi: esercizi,
  });
  if (error) return null;
  return (data as string | null) ?? null;
}

export async function certificatoPubblico(
  id: string,
): Promise<{ nome: string; moduleId: string; rilasciatoAt: string } | null> {
  if (!/^[0-9a-f]{12}$/.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("certificato_pubblico", { p_id: id });
  const riga = (data as { nome: string; module_id: string; rilasciato_at: string }[] | null)?.[0];
  if (!riga) return null;
  return { nome: riga.nome, moduleId: riga.module_id, rilasciatoAt: riga.rilasciato_at };
}
