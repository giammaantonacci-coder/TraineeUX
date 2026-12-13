import Link from "next/link";
import { redirect } from "next/navigation";
import {
  EXERCISE_TYPE_LABEL,
  MODULES,
} from "@/content";
import { getAnteprimaAmici } from "@/lib/amici";
import {
  bestPctPerExercise,
  getProgressData,
  levelInProgress,
  levelProgress,
  highestLevelReached,
  totalExercisesDone,
} from "@/lib/data";
import { MASTERY_THRESHOLD, levelMeta, rankForXp } from "@/lib/progression";
import {
  ACCENT_BG,
  Pill,
  ProgressBar,
  ProgressSegments,
  SectionTitle,
} from "@/components/ui";
import {
  BITY_MOOD_BY_LEVEL,
  unGradinoSopra,
  type BityMood,
} from "@/components/Bity";
import { ExerciseIcon, FlameIcon, RipassoIcon, ShieldIcon } from "@/components/icons";
import { CardDomanda } from "@/components/CardDomanda";
import { LegaAnteprima } from "@/components/Lega";
import { ScegliObiettivo } from "@/components/ScegliObiettivo";
import { getLega, getStatoDomande } from "@/lib/ritorno";
import { oggiInItalia } from "@/lib/domande";
import { obiettivo as trovaObiettivo, type Obiettivo } from "@/lib/obiettivi";
import { LivelliBity } from "@/components/LivelliBity";
import { AnteprimaAmici } from "@/components/AnteprimaAmici";
import { ModuloIcon } from "@/components/icone-moduli";
import { nomeDiBattesimo } from "@/lib/labels";
import type { Exercise, LevelId, Module } from "@/lib/types";

export async function SchermataOggi() {
  // In parallelo: il giro di amici e' una sezione in fondo, e messa in fila
  // avrebbe aggiunto la sua andata e ritorno all'attesa di tutto il resto.
  const [data, giro, domande, lega] = await Promise.all([
    getProgressData(),
    getAnteprimaAmici(),
    getStatoDomande(),
    getLega(),
  ]);
  if (!data) redirect("/benvenuto");

  const { profile, best } = data;
  const xp = profile?.xp ?? 0;
  const streak = profile?.streak_count ?? 0;
  const salvataggi = profile?.salvataggi ?? 0;
  const goal = trovaObiettivo(profile?.obiettivo);
  const name = nomeDiBattesimo(
    profile?.display_name ?? data.email?.split("@")[0] ?? "designer",
  );
  const rank = rankForXp(xp);
  const bestPct = bestPctPerExercise(best);
  const doneCount = totalExercisesDone(best);
  const reachedLevel = highestLevelReached(best);
  const livelloInCorso = levelInProgress(best, MASTERY_THRESHOLD);
  const progressoInCorso = levelProgress(best, livelloInCorso, MASTERY_THRESHOLD);

  const primiPassi = doneCount < PRIMI_PASSI;
  const suggestions = buildSuggestions(bestPct, primiPassi, goal);
  const [primary, ...rest] = suggestions;

  return (
    <div className="animate-rise">
      {/* Il saluto e Bity sulla stessa riga, il resto sotto a tutta larghezza.
          La campanella non sta più qui: le notifiche si raggiungono dal
          profilo, dove stanno anche le loro impostazioni.
          Il margine negativo porta Bity a filo del margine destro: il suo
          riquadro è 56 ma la palla ne occupa il 70% centrato, quindi senza
          compenso resterebbe rientrata rispetto alle card sotto.
          I tre pixel di discesa sono un allineamento ottico: "items-center"
          incolonna i riquadri, ma l'inchiostro del nome non è centrato nel
          suo — sotto la linea di base ci sono le discendenti, sopra no — e
          senza compenso la palla risultava più alta della parola. Misurati
          sull'inchiostro vero, non sulla riga di testo. */}
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 text-[21px] font-extrabold tracking-tight md:text-[26px]">
            Ciao, {name}
          </h1>
          <LivelliBity
            mood={saluto(doneCount, streak, reachedLevel)}
            livello={reachedLevel}
            svolti={doneCount}
            className="-mr-2 translate-y-[3px]"
          />
        </div>

        <p className="mt-1 text-[13px] leading-snug text-ink-muted">
          {streak > 0
            ? "Non spezzare la serie oggi."
            : "Un esercizio oggi conta più di cinque la settimana prossima."}
        </p>
        {streak > 0 ? (
          <Link
            href="/profilo"
            className="tappable mt-2 inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold active:bg-black/5"
          >
            <FlameIcon className="h-[15px] w-[15px]" />
            <span aria-hidden="true">
              {streak} {streak === 1 ? "giorno" : "giorni"}
            </span>
            {salvataggi > 0 ? (
              <span aria-hidden="true" className="ml-1 inline-flex items-center gap-1 border-l border-black/10 pl-2">
                <ShieldIcon className="h-[15px] w-[15px]" />
                {salvataggi}
              </span>
            ) : null}
            <span className="sr-only">
              Serie di {streak} {streak === 1 ? "giorno" : "giorni"}
              {salvataggi > 0
                ? `, ${salvataggi} ${salvataggi === 1 ? "salvataggio" : "salvataggi"} per i giorni saltati`
                : ""}
              . Vai al profilo.
            </span>
          </Link>
        ) : null}
      </header>

      {/* Versione breve. La stessa card sul profilo portava, identiche, la
          descrizione del grado e i tre numeri in fondo: una schermata li
          ripeteva all'altra senza aggiungere niente.
          Qui resta quello che serve ad aprire l'app e decidere se allenarsi
          oggi — a che punto sei e quanto manca al passo dopo. Il resoconto sta
          nel profilo, che è la schermata dove si va apposta per guardarlo. */}
      <section className="mb-7">
        {/* items-start e non items-baseline.
            Allineando le linee di base, "320" — grande tre volte l'occhiello
            accanto — svettava sopra di esso e apriva a sinistra una fascia
            vuota alta quindici pixel: lo spazio che serviva a lui e che
            all'altra colonna non serviva. Partendo dall'alto le due colonne
            cominciano insieme e quella fascia sparisce.
            leading-none sul numero perché la sua riga smetta di essere più
            alta del glifo: senza, il numero resterebbe comunque un paio di
            pixel più in basso dell'occhiello. */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">
              Grado attuale
            </p>
            <p className="mt-1 text-[21px] font-extrabold">{rank.current.name}</p>
          </div>
          {/* Numero e unità sono due blocchi, non un blocco e un testo in
              linea: così si appoggiano allo stesso bordo destro invece che
              a due bordi calcolati in modi diversi. */}
          <div className="shrink-0 text-right">
            {/* Due pixel e mezzo di scarto misurati sull'inchiostro, non sulla
                riga: a interlinea nulla il numero comincia sopra il bordo del
                suo blocco, l'occhiello accanto no. Senza questo compenso il
                numero resta appena più alto, cioè il difetto di prima in
                piccolo. */}
            <span className="mt-[2.5px] block text-[26px] font-extrabold leading-none">
              {xp}
            </span>
            <span className="mt-1.5 block text-xs font-semibold leading-none text-ink-muted">
              XP
            </span>
          </div>
        </div>

        <div className="mt-4">
          <ProgressBar value={rank.progress} />
          <p className="mt-2 text-xs font-medium text-ink-muted">
            {rank.next
              ? `${rank.next.minXp - xp} XP a ${rank.next.name}`
              : "Hai raggiunto il grado più alto."}
          </p>
        </div>

      </section>

      {primary ? (
        <section className="mb-8">
          {/* "Riprendi" presuppone che ci sia qualcosa da riprendere: al primo
              accesso non c'è, e l'invito suonava come il riferimento a un
              passato che non esiste. */}
          <SectionTitle>
            {primiPassi
              ? `Primi passi · ${doneCount}/${PRIMI_PASSI}`
              : "Riprendi da qui"}
          </SectionTitle>
          {/* I primi cinque esercizi sono quelli che decidono se si torna:
              chi ne fa qualcuno nei primi giorni resta, chi si ferma al
              primo no. Per questo all'inizio si propongono i più brevi, e il
              conto è in vista invece che nascosto nel profilo. */}
          {primiPassi ? (
            <div className="mb-3">
              <ProgressSegments total={PRIMI_PASSI} done={doneCount} />
              <p className="mt-2 text-[13px] leading-snug text-ink-muted">
                {doneCount === 0
                  ? "Cinque esercizi brevi per partire. Il primo dura pochi minuti."
                  : `Ne mancano ${PRIMI_PASSI - doneCount}. Abbiamo messo davanti i più brevi.`}
              </p>
            </div>
          ) : null}
          <SuggestionCard suggestion={primary} featured />
        </section>
      ) : null}

      {/* La domanda del giorno sta subito sotto l'esercizio, non sopra: chi
          apre l'app per allenarsi trova prima l'allenamento vero, e chi ha
          solo un minuto la trova a un pollice di distanza. */}
      {domande ? (
        <section className="mb-8">
          <SectionTitle>Domanda del giorno</SectionTitle>
          <CardDomanda
            domanda={domande.oggi.domanda}
            esitoIniziale={domande.oggi.esito}
            fonte="giorno"
            eyebrow="30 secondi"
          />
        </section>
      ) : null}

      {(domande && domande.ripasso.length > 0) || (lega && lega.tipo !== "esclusa") ? (
        <section className="mb-8 space-y-3">
          <SectionTitle>Questa settimana</SectionTitle>
          {domande && domande.ripasso.length > 0 ? (
            <Link
              href="/ripasso"
              className="card-light tappable flex items-center gap-4 p-4 hover:-translate-y-0.5 active:bg-black/[0.02]"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-plum"
              >
                <RipassoIcon className="h-[22px] w-[22px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {domande.ripasso.length === 1
                    ? "1 domanda da rivedere"
                    : `${domande.ripasso.length} domande da rivedere`}
                </span>
                <span className="block truncate text-[13px] text-ink-muted">
                  Quelle sbagliate nei quiz · 2 minuti
                </span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-ink-muted">
                ›
              </span>
            </Link>
          ) : null}
          {lega ? <LegaAnteprima lega={lega} oggi={oggiInItalia()} /> : null}
        </section>
      ) : null}

      {rest.length > 0 ? (
        <section className="mb-8">
          <SectionTitle action={{ href: "/percorso", label: "Tutto il percorso" }}>
            {doneCount === 0 ? "Poi questi" : "Consigliati per te"}
          </SectionTitle>
          {/* L'obiettivo si chiede qui, accanto alla cosa che cambia: sono
              questi consigli a mettersi in un altro ordine. */}
          {goal ? (
            <p className="mb-3 text-[13px] text-ink-muted">
              In base al tuo obiettivo: <strong className="font-semibold text-ink">{goal.nome}</strong>
              {" · "}
              <Link href="/profilo#preferenze" className="font-semibold underline underline-offset-2">
                cambia
              </Link>
            </p>
          ) : (
            <div className="card-light mb-3 p-4">
              <p className="text-[14px] font-bold">Per cosa ti alleni?</p>
              <p className="mt-0.5 mb-3 text-[13px] leading-snug text-ink-muted">
                Mettiamo davanti i moduli che ti servono. Si cambia quando vuoi.
              </p>
              <ScegliObiettivo attuale={null} compatto />
            </div>
          )}
          <ul className="space-y-3">
            {rest.map((s) => (
              <li key={`${s.module.id}/${s.exercise.id}`}>
                <SuggestionCard suggestion={s} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Una barra sola, non cinque.
          Cinque significava che quattro dicevano "non ancora": in fondo alla
          schermata di cosa fare oggi c'era un inventario, e la riga che
          contava davvero — quella che si sta chiudendo — pesava un quinto di
          quello spazio. Qui resta lei sola, e le altre stanno nella pagina dei
          livelli, dove si va apposta a guardarle.
          Il livello mostrato non e' sempre quello che colora Bity: Bity dice
          fin dove sei arrivato e ci resta anche a livello finito, questa dice
          cosa hai davanti. */}
      <section>
        {/* Niente scorciatoia nel titolo: la card sotto porta gia' alla
            pagina del livello, ed e' quella la destinazione giusta ora che
            esiste. Un secondo collegamento allo stesso posto sarebbe
            esattamente il doppione appena tolto. */}
        <SectionTitle>Il tuo livello</SectionTitle>
        <Link
          href="/livelli"
          className="card-light tappable block p-5 hover:-translate-y-0.5 active:bg-black/[0.02]"
        >
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-bold">{levelMeta(livelloInCorso).name}</p>
            <span className="text-xs font-semibold text-ink-muted">
              {progressoInCorso.mastered}/{progressoInCorso.total}
            </span>
          </div>
          <p className="mt-1 mb-3 text-[13px] leading-snug text-ink-muted">
            {levelMeta(livelloInCorso).subtitle}
          </p>
          {/* Una tacca per modulo invece di una barra sola: quanti ne restano
              si conta guardando, senza rileggere il numero accanto. */}
          <ProgressSegments
            total={progressoInCorso.total}
            done={progressoInCorso.mastered}
          />
        </Link>
      </section>

      {/* In fondo, e sempre nello stesso posto.
          Prima viene il proprio percorso e poi quello degli altri: la Home
          serve a decidere se allenarsi oggi, e la classifica e' il contorno.
          Spostarla in cima quando arriva una cartolina l'avrebbe resa piu'
          visibile una volta e introvabile tutte le altre — una sezione che
          cambia posto e' una sezione che si cerca ogni volta.
          Sparisce se la lettura non riesce: e' un contorno, e non deve poter
          far cadere la schermata. */}
      {giro ? (
        <div className="mt-8">
          <AnteprimaAmici dati={giro} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * L'umore del saluto: livello e serie insieme.
 *
 * Il colore di Bity dice gia' fin dove sei arrivato, e cambia poche volte in
 * mesi. La faccia adesso dice la stessa cosa in un secondo canale — la scala
 * da neutro a trionfante — ma resta reattiva a quello che succede oggi, che e'
 * cio' per cui la si guarda tutti i giorni.
 */
function saluto(svolti: number, serie: number, livello: LevelId): BityMood {
  // I due casi limite valgono a qualunque livello, e vincono sul resto: a chi
  // non ha ancora cominciato non si dice quanto e' bravo, e a chi ha spezzato
  // la serie serve sapere che si e' fermato — non che tre settimane fa era
  // arrivato lontano.
  if (svolti === 0) return "curioso";
  if (serie === 0) return "assonnato";

  // Poi comanda il livello, e la serie lunga vale un gradino in piu': la
  // costanza e' l'unica cosa che qui puo' far sembrare qualcuno piu' padrone
  // di quanto il percorso da solo dica.
  const base = BITY_MOOD_BY_LEVEL[livello];
  return serie >= 7 ? unGradinoSopra(base) : base;
}

interface Suggestion {
  module: Module;
  exercise: Exercise;
  reason: string;
  bestPct: number | null;
}

/**
 * Ordine dei consigli: prima ciò che è stato iniziato e non finito, poi ciò che
 * è andato male e va ripreso, poi il prossimo passo nuovo del percorso.
 */
const PRIMI_PASSI = 5;

function buildSuggestions(
  bestPct: Map<string, number>,
  primiPassi: boolean,
  goal: Obiettivo | null,
): Suggestion[] {
  const untouched: Suggestion[] = [];
  const inProgress: Suggestion[] = [];
  const toRedo: Suggestion[] = [];

  for (const mod of MODULES) {
    const moduleTouched = mod.exercises.some((e) =>
      bestPct.has(`${mod.id}/${e.id}`),
    );
    for (const exercise of mod.exercises) {
      const pct = bestPct.get(`${mod.id}/${exercise.id}`) ?? null;
      if (pct === null) {
        const suggestion: Suggestion = {
          module: mod,
          exercise,
          reason: moduleTouched
            ? "Ti manca questo per chiudere il modulo"
            : "Prossimo passo del percorso",
          bestPct: null,
        };
        (moduleTouched ? inProgress : untouched).push(suggestion);
      } else if (pct < MASTERY_THRESHOLD) {
        toRedo.push({
          module: mod,
          exercise,
          reason: `Chiuso al ${pct}%: sotto la soglia di padronanza`,
          bestPct: pct,
        });
      }
    }
  }

  // Dentro ogni gruppo vengono prima i moduli dell'obiettivo, nel suo ordine;
  // il resto mantiene l'ordine del percorso (sort è stabile).
  const peso = (s: Suggestion) => {
    const i = goal ? goal.moduli.indexOf(s.module.id) : -1;
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const perObiettivo = (a: Suggestion, b: Suggestion) => peso(a) - peso(b);

  if (primiPassi) {
    // All'inizio conta finire, non scegliere bene: i più brevi prima, e fra
    // quelli di pari durata i moduli dell'obiettivo. Quelli già cominciati
    // restano davanti, perché chiudere un modulo è il traguardo più vicino.
    const brevi = (a: Suggestion, b: Suggestion) =>
      a.exercise.minutes - b.exercise.minutes || perObiettivo(a, b);
    return [...inProgress.sort(brevi), ...untouched.sort(brevi)].slice(0, 4);
  }
  return [
    ...inProgress.sort(perObiettivo),
    ...toRedo.sort(perObiettivo),
    ...untouched.sort(perObiettivo),
  ].slice(0, 4);
}

function SuggestionCard({
  suggestion,
  featured = false,
}: {
  suggestion: Suggestion;
  featured?: boolean;
}) {
  const { module: mod, exercise, reason } = suggestion;
  const href = `/allenamento/${mod.id}/${exercise.id}`;

  if (featured) {
    return (
      <Link
        href={href}
        className={`vetro-tinta block rounded-[28px] ${ACCENT_BG[mod.accent]} tappable p-5 hover:-translate-y-0.5 md:p-6`}
      >
        {/* In alto l'icona del modulo a sinistra e le etichette a destra, in
            fondo il pulsante. Le due estremita' della prima riga si tengono
            i quattro dati di inquadramento — che modulo, che tipo, che
            livello, quanto dura — e sotto resta una colonna sola per il
            testo, titolo compreso, che cosi' parte a tutta larghezza.
            Su fondo colorato l'icona sta in un riquadro bianco, perche' il
            tratto scuro sul pastello perderebbe stacco.
            Le pillole sono a corpo piccolo: sono didascalie di quello che
            viene dopo, e a corpo pieno pesavano quanto il titolo. */}
        <div className="flex items-center justify-between gap-3">
          <span
            aria-hidden="true"
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-white/70"
          >
            <ModuloIcon moduleId={mod.id} className="h-7 w-7" />
          </span>
          {/* justify-end anche andando a capo: le righe restano appoggiate
              allo stesso bordo destro invece di scalare. */}
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
            <Pill tone="dark" size="sm">
              {EXERCISE_TYPE_LABEL[exercise.type]}
            </Pill>
            <Pill size="sm" className="bg-white/60">
              {levelMeta(mod.level).name}
            </Pill>
            <Pill size="sm" className="bg-white/60">
              {exercise.minutes} min
            </Pill>
          </div>
        </div>
        <h3 className="mt-4 text-lg font-extrabold leading-tight md:text-[21px]">
          {exercise.title}
        </h3>
        <p className="mt-1 text-[13px] font-semibold text-ink/70">{mod.title}</p>
        {/* Descrizione e pulsante sulla stessa riga: il testo a sinistra, più
            piccolo, e il pulsante appoggiato in fondo a destra. Una riga in
            meno di card, senza togliere niente. */}
        <div className="mt-3 flex items-end gap-3">
          <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink/75">
            {exercise.description}
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-bold text-white">
            {reason.startsWith("Chiuso") ? "Riprova" : "Inizia"} ›
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="card-light tappable flex items-center gap-4 p-4 hover:-translate-y-0.5 active:bg-black/[0.02]"
    >
      <span
        aria-hidden="true"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ACCENT_BG[mod.accent]}`}
      >
        <ExerciseIcon type={exercise.type} className="h-[22px] w-[22px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{exercise.title}</span>
        {/* Qui il modulo si nomina invece di disegnarsi. L'icona nel riquadro
            resta quella del tipo di esercizio, perche' da questa card si e' a
            un tocco dal cominciare e conta sapere che lavoro sara'; il modulo
            e' contesto, e in parole si legge senza doverlo decifrare. Prima
            c'era la descrizione del tipo, che l'icona accanto gia' diceva. */}
        <span className="block truncate text-[13px] text-ink-muted">
          {mod.title} · {exercise.minutes} min
        </span>
        <span className="mt-1 block truncate text-[12px] font-semibold text-ink-muted">
          {reason}
        </span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-ink-muted">
        ›
      </span>
    </Link>
  );
}
