import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MODULES } from "@/content";
import {
  exercisesDoneInModule,
  getProgressData,
  moduleBestPct,
  type ExerciseBest,
} from "@/lib/data";
import { LEVELS, MASTERY_THRESHOLD } from "@/lib/progression";
import { obiettivo as trovaObiettivo } from "@/lib/obiettivi";
import { PageHeader, Pill, ProgressSegments } from "@/components/ui";
import { ModuloIcon } from "@/components/icone-moduli";
import { Bity, type BityMood } from "@/components/Bity";
import type { LevelId, Module } from "@/lib/types";

export const metadata: Metadata = { title: "Percorso" };

function levelMood(mastered: number, total: number, touched: boolean): BityMood {
  if (mastered === total) return "esulta";
  if (mastered > 0) return "felice";
  return touched ? "curioso" : "assonnato";
}

/**
 * Il percorso, una scheda alla volta.
 *
 * Prima i cinque livelli stavano tutti in fila: dodici card da scorrere per
 * arrivare a quella che serviva. Adesso in cima ci sono le schede — «Per te»
 * e poi un livello per scheda — e la pagina mostra solo i moduli di quella
 * scelta. «Per te» è la scheda di partenza: prima i moduli iniziati, poi
 * quelli dell'obiettivo scelto, poi il resto in ordine di percorso.
 *
 * La scheda sta nell'indirizzo (?livello=senior): il tasto indietro torna
 * alla scheda di prima, e un link dalla pagina dei livelli apre quella giusta.
 */
export default async function PercorsoPage({
  searchParams,
}: {
  searchParams: Promise<{ livello?: string }>;
}) {
  const [data, params] = await Promise.all([getProgressData(), searchParams]);
  if (!data) redirect("/benvenuto");
  const { best, profile } = data;

  const scelto = LEVELS.find((l) => l.id === params.livello)?.id ?? null;
  const goal = trovaObiettivo(profile?.obiettivo);

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Percorso" title="Dal mestiere al giudizio" />

      {/* Le schede scorrono di lato quando non ci stanno: su telefono
          «Lead / Principal» ed «Expert» escono dal bordo, e il taglio dice
          che ce n'è ancora. */}
      <nav aria-label="Livelli del percorso" className="-mx-4 mb-5 overflow-x-auto px-4 [scrollbar-width:none]">
        <ul className="flex w-max gap-1.5">
          <Scheda href="/percorso" attiva={scelto === null}>
            Per te
          </Scheda>
          {LEVELS.map((l) => (
            <Scheda key={l.id} href={`/percorso?livello=${l.id}`} attiva={scelto === l.id}>
              {l.name}
            </Scheda>
          ))}
        </ul>
      </nav>

      {scelto ? <Livello livello={scelto} best={best} /> : <PerTe best={best} goal={goal} />}
    </div>
  );
}

function Scheda({
  href,
  attiva,
  children,
}: {
  href: string;
  attiva: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={attiva ? "page" : undefined}
        className={`tappable block whitespace-nowrap rounded-full px-4 py-2 text-[13px] ${
          attiva ? "bg-black/[0.07] font-bold text-ink" : "font-semibold text-ink-muted hover:text-ink"
        }`}
      >
        {children}
      </Link>
    </li>
  );
}

function PerTe({
  best,
  goal,
}: {
  best: ExerciseBest[];
  goal: ReturnType<typeof trovaObiettivo>;
}) {
  const ordine = (m: Module) => {
    const fatti = exercisesDoneInModule(best, m.id);
    const chiuso =
      fatti >= m.exercises.length && moduleBestPct(best, m.id) >= MASTERY_THRESHOLD;
    const g = goal ? goal.moduli.indexOf(m.id) : -1;
    // Iniziati e non chiusi, poi quelli dell'obiettivo, poi il resto; quelli
    // finiti e padroneggiati in fondo, perché lì non c'è più niente da fare.
    return [chiuso ? 1 : 0, fatti > 0 ? 0 : 1, g === -1 ? 99 : g];
  };
  const moduli = [...MODULES].sort((a, b) => {
    const x = ordine(a);
    const y = ordine(b);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  });

  return (
    <section>
      <p className="mb-4 text-[13px] leading-snug text-ink-muted">
        {goal
          ? `Prima quelli che hai iniziato, poi quelli per «${goal.nome}».`
          : "Prima quelli che hai iniziato, poi il resto del percorso in ordine."}
      </p>
      <ElencoModuli moduli={moduli} best={best} />
    </section>
  );
}

function Livello({ livello, best }: { livello: LevelId; best: ExerciseBest[] }) {
  const level = LEVELS.find((l) => l.id === livello)!;
  const modules = MODULES.filter((m) => m.level === livello);
  const mastered = modules.filter((m) => moduleBestPct(best, m.id) >= MASTERY_THRESHOLD).length;
  const touched = modules.some((m) => exercisesDoneInModule(best, m.id) > 0);

  return (
    <section>
      <div className="mb-4 flex items-start gap-3">
        <Bity
          level={level.id}
          mood={levelMood(mastered, modules.length, touched)}
          size={46}
          className="-mt-1 shrink-0"
        />
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold tracking-tight">{level.name}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Pill>×{level.xpMultiplier} XP</Pill>
            <Pill tone={mastered === modules.length ? "mint" : "neutral"}>
              {mastered}/{modules.length} padroneggiati
            </Pill>
          </div>
          <p className="mt-2 text-[13px] text-ink-muted">{level.subtitle}</p>
        </div>
      </div>
      <ElencoModuli moduli={modules} best={best} />
    </section>
  );
}

function ElencoModuli({ moduli, best }: { moduli: Module[]; best: ExerciseBest[] }) {
  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {moduli.map((module) => {
        const pct = moduleBestPct(best, module.id);
        const done = exercisesDoneInModule(best, module.id);
        const total = module.exercises.length;
        const padroneggiato = pct >= MASTERY_THRESHOLD;

        return (
          <li key={module.id} className="min-w-0">
            <Link
              href={`/percorso/${module.id}`}
              className="card-light tappable flex items-center gap-3 p-2.5 pr-3.5 hover:-translate-y-0.5 active:bg-black/[0.02]"
            >
              {/* Come in Uxcel: un riquadro grande con l'icona, poco margine
                  intorno, e accanto tutto quello che serve in tre righe. Il
                  colore sta nel disegno, il riquadro resta neutro. */}
              <span
                aria-hidden="true"
                className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-black/[0.04] ring-1 ring-black/[0.05]"
              >
                <ModuloIcon moduleId={module.id} className="h-10 w-10" />
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-[15px] font-bold leading-tight">{module.title}</h3>
                <p className="mt-0.5 truncate text-[12px] text-ink-muted">{module.sintesi}</p>
                <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-ink-muted">
                  {/* Una tacca per esercizio: tre esercizi, tre tacche. Il
                      conto si legge guardando, senza un «1/3» da decifrare. */}
                  <ProgressSegments
                    total={total}
                    done={done}
                    tone={padroneggiato ? "mint" : "dark"}
                    className="flex-1"
                  />
                  <span className="sr-only">
                    {done} esercizi su {total}
                  </span>
                  {/* Il miglior punteggio: su fondo verde sopra la soglia di
                      padronanza. */}
                  {done > 0 ? (
                    <span
                      className={`shrink-0 ${
                        padroneggiato
                          ? "rounded-full bg-mint px-1.5 py-px font-bold text-ink"
                          : "font-bold text-ink"
                      }`}
                    >
                      <span className="sr-only">Miglior punteggio </span>
                      {pct}%
                    </span>
                  ) : (
                    <span className="shrink-0">Da iniziare</span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
