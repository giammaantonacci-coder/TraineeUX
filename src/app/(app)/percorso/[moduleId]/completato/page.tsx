import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MODULES, getModule, modulesByLevel } from "@/content";
import { badgesEarnedFromModule } from "@/content/badges";
import {
  getModuleCompletionData,
  moduleBestPct,
  moduleIsComplete,
  moduleXp,
  exercisesDoneInModule,
} from "@/lib/data";
import { levelMeta } from "@/lib/progression";
import { ModuloCompletato } from "@/components/ModuloCompletato";
import { certificatoPubblico, rilasciaCertificato } from "@/lib/ritorno";
import { origineRichiesta } from "@/lib/origine";
import { MASTERY_THRESHOLD } from "@/lib/progression";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}): Promise<Metadata> {
  const { moduleId } = await params;
  const mod = getModule(moduleId);
  return { title: mod ? `${mod.title} — completato` : "Modulo completato" };
}

export default async function ModuloCompletatoPage({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  const { moduleId } = await params;
  const mod = getModule(moduleId);
  if (!mod) notFound();

  const data = await getModuleCompletionData();
  if (!data) redirect("/benvenuto");

  // Non si arriva qui per indirizzo: la schermata dice "completato" e deve
  // essere vero. Chi non ha finito torna al modulo, dove c'è ancora da fare.
  if (!moduleIsComplete(data.best, mod.id, mod.exercises.length)) {
    redirect(`/percorso/${mod.id}`);
  }

  const premi = badgesEarnedFromModule(
    {
      attempts: data.attempts,
      progress: data.progress,
      streak: data.profile?.streak_count ?? 0,
      intermedioModuleIds: modulesByLevel("intermedio").map((m) => m.id),
      seniorModuleIds: modulesByLevel("senior").map((m) => m.id),
    },
    mod.id,
    new Set(data.badges.map((b) => b.badge_id)),
  );

  // Il modulo successivo nell'ordine del percorso, non "il primo che ti manca":
  // tornare indietro a riprendere un buco non è il passo che si offre a chi ha
  // appena chiuso qualcosa.
  // Il certificato si rilascia qui, all'arrivo: il database controlla da sé
  // che ogni esercizio sia sopra la soglia, e chiamarlo di nuovo torna lo
  // stesso certificato invece di farne un altro.
  const sottoSoglia = mod.exercises.filter((e) => {
    const b = data.best.find((x) => x.module_id === mod.id && x.exercise_id === e.id);
    return !b || b.best_pct < MASTERY_THRESHOLD;
  }).length;
  const certId = sottoSoglia === 0 ? await rilasciaCertificato(mod.id, mod.exercises.length) : null;
  const certificato = certId ? await collegamentiCertificato(certId, mod.title) : null;

  const indice = MODULES.findIndex((m) => m.id === mod.id);
  const prossimo = MODULES[indice + 1] ?? null;

  return (
    <ModuloCompletato
      titolo={mod.title}
      livello={mod.level}
      nomeLivello={levelMeta(mod.level).name}
      punteggio={moduleBestPct(data.best, mod.id)}
      svolti={exercisesDoneInModule(data.best, mod.id)}
      totali={mod.exercises.length}
      xp={moduleXp(data.attempts, mod.id)}
      premi={premi}
      capacita={mod.capabilities}
      prossimo={prossimo ? { id: prossimo.id, title: prossimo.title } : null}
      certificato={certificato}
      sottoSoglia={sottoSoglia}
    />
  );
}

/**
 * I collegamenti del certificato. "Aggiungi al profilo" apre su LinkedIn il
 * modulo delle licenze e certificazioni già compilato: nome, ente, data,
 * indirizzo e codice. È il formato che LinkedIn documenta per chi rilascia
 * certificati.
 */
async function collegamentiCertificato(id: string, titolo: string) {
  const pagina = `/certificato/${id}`;
  const assoluto = `${await origineRichiesta()}${pagina}`;
  const oggi = new Date((await certificatoPubblico(id))?.rilasciatoAt ?? Date.now());
  const aggiungi = new URL("https://www.linkedin.com/profile/add");
  aggiungi.search = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: titolo,
    organizationName: "TraineeUX",
    issueYear: String(oggi.getFullYear()),
    issueMonth: String(oggi.getMonth() + 1),
    certUrl: assoluto,
    certId: id,
  }).toString();
  const condividi = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(assoluto)}`;
  return { pagina, aggiungi: aggiungi.toString(), condividi };
}
