"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { submitExercise, type SubmitResult } from "@/app/actions";
import type { ExerciseAnswer, PublicExercise } from "@/lib/grading";
import type { Capability, LevelId } from "@/lib/types";
import { MASTERY_THRESHOLD } from "@/lib/progression";
import { badgeById } from "@/content/badges";
import { EXERCISE_TYPE_LABEL, verdict } from "@/lib/labels";
import { ACCENT_BG, Pill, Prose, ScoreRing, renderInline } from "@/components/ui";
import { Bity, moodForScore } from "@/components/Bity";
import { CheckIcon, CircleIcon, FlameIcon, TrophyIcon } from "@/components/icons";
import { PremioIcon } from "@/components/icone-premi";
import { Mock } from "@/components/mocks";
import { Approfondisci, ElencoFonti, ElencoVideo, OpzioniCorrette } from "@/components/correzione";
import { Cornice, Domanda, Lettore, Opzione, impagina, type PaginaTeoria } from "@/components/Lettore";

type Phase = "intro" | "run" | "done";

/** Una schermata del lettore. */
type Passo =
  | ({ k: "teoria" } & PaginaTeoria)
  | { k: "situazione" }
  | { k: "domanda"; i: number }
  | { k: "critique" }
  | { k: "scelta"; i: number }
  | { k: "scrivi" }
  | { k: "valuta" };

export function ExerciseRunner({
  moduleId,
  moduleTitle,
  moduleAccent,
  levelId,
  levelName,
  maxXp,
  capabilities,
  exercise,
  teoria,
}: {
  moduleId: string;
  moduleTitle: string;
  moduleAccent: string;
  levelId: LevelId;
  levelName: string;
  maxXp: number;
  capabilities: Capability[];
  exercise: PublicExercise;
  /** le lezioni del modulo: la teoria che si legge prima delle domande */
  teoria: { title: string; body: string[]; source?: string }[];
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef<number>(0);
  const resultRef = useRef<HTMLDivElement>(null);

  // Risposte, una forma per tipo
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [selfScores, setSelfScores] = useState<Record<string, number>>({});

  // Il lettore: la sequenza di schermate e quella in cui si è. La teoria del
  // modulo apre la sequenza finché non la si è letta una volta su questo
  // dispositivo; dopo si va dritti alle domande, e resta a un tocco dal menu.
  const chiaveTeoria = `traineeux:teoria:${moduleId}`;
  const [passi, setPassi] = useState<Passo[]>(() => costruisci(false));
  const [passo, setPasso] = useState(0);

  function costruisci(conTeoria: boolean): Passo[] {
    const t: Passo[] = conTeoria ? impagina(teoria).map((x) => ({ k: "teoria" as const, ...x })) : [];
    switch (exercise.type) {
      case "quiz":
        return [...t, ...exercise.questions.map((_, i) => ({ k: "domanda" as const, i }))];
      case "critique":
        return [...t, { k: "situazione" }, { k: "critique" }];
      case "scenario":
        return [...t, { k: "situazione" }, ...exercise.steps.map((_, i) => ({ k: "scelta" as const, i }))];
      case "brief":
        return [...t, { k: "situazione" }, { k: "scrivi" }, { k: "valuta" }];
    }
  }

  function rivediTeoria() {
    const nuovi = costruisci(true);
    setPassi(nuovi);
    setPasso(0);
  }

  // Superata l'ultima pagina di teoria, la si segna come letta.
  useEffect(() => {
    if (phase !== "run") return;
    if (passi.some((x) => x.k === "teoria") && passi[passo]?.k !== "teoria") {
      try {
        window.localStorage.setItem(chiaveTeoria, "1");
      } catch {
        /* storage bloccato: la teoria tornerà la prossima volta, pazienza */
      }
    }
  }, [phase, passi, passo, chiaveTeoria]);

  // Prevenzione degli errori, non messaggistica: un brief e' venti minuti di
  // scrittura, e un tocco sbagliato non deve buttarli. La bozza sopravvive a
  // navigazione e ricarica, e viene cancellata solo dopo la consegna.
  const draftKey = `traineeux:bozza:${moduleId}/${exercise.id}`;

  useEffect(() => {
    if (exercise.type !== "brief") return;
    try {
      const saved = window.sessionStorage.getItem(draftKey);
      if (saved) setText(saved);
    } catch {
      /* sessionStorage non disponibile: si procede senza bozza */
    }
  }, [draftKey, exercise.type]);

  useEffect(() => {
    if (exercise.type !== "brief") return;
    try {
      if (text.trim()) window.sessionStorage.setItem(draftKey, text);
    } catch {
      /* quota piena o storage bloccato: la bozza non e' critica */
    }
  }, [text, draftKey, exercise.type]);

  useEffect(() => {
    if (phase === "done" && resultRef.current) {
      // Il punteggio è in cima al risultato: senza riportare lo scroll a zero
      // si atterra a metà pagina e non si vede mai come è andata.
      window.scrollTo({ top: 0 });
      resultRef.current.focus({ preventScroll: true });
    }
  }, [phase]);

  const complete = useMemo(() => {
    switch (exercise.type) {
      case "quiz":
        return exercise.questions.every((q) => choices[q.id]);
      case "critique":
        return true; // anche "nessun difetto" è una risposta
      case "scenario":
        return exercise.steps.every((s) => choices[s.id]);
      case "brief":
        return exercise.rubric.every((r) => selfScores[r.id] !== undefined);
    }
  }, [exercise, choices, selfScores]);

  function begin() {
    startedAt.current = Date.now();
    let letta = false;
    try {
      letta = window.localStorage.getItem(chiaveTeoria) === "1";
    } catch {
      /* senza storage si mostra la teoria: meglio una volta in più */
    }
    setPassi(costruisci(!letta));
    setPasso(0);
    setPhase("run");
  }

  function send() {
    let answer: ExerciseAnswer;
    switch (exercise.type) {
      case "quiz":
        answer = { type: "quiz", choices };
        break;
      case "critique":
        answer = { type: "critique", selected };
        break;
      case "scenario":
        answer = { type: "scenario", choices };
        break;
      case "brief":
        answer = { type: "brief", text, selfScores };
        break;
    }

    const duration = Math.round((Date.now() - startedAt.current) / 1000);
    setError(null);
    startTransition(async () => {
      const res = await submitExercise(moduleId, exercise.id, answer, duration);
      if (!res.ok) {
        setError(res.error ?? "Qualcosa è andato storto. Riprova.");
        return;
      }
      try {
        window.sessionStorage.removeItem(draftKey);
      } catch {
        /* niente da pulire */
      }
      setResult(res);
      setPhase("done");
    });
  }

  function retry() {
    setResult(null);
    setChoices({});
    setSelected([]);
    setText("");
    setSelfScores({});
    setPhase("intro");
    window.scrollTo({ top: 0 });
  }

  /* ------------------------------ INTRO ------------------------------ */
  if (phase === "intro") {
    return (
      <div>
        <header className={`vetro-tinta rounded-[28px] ${ACCENT_BG[moduleAccent]} p-6 md:p-8`}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="dark">{EXERCISE_TYPE_LABEL[exercise.type]}</Pill>
            <Pill className="bg-white/60">{levelName}</Pill>
            <Pill className="bg-white/60">{exercise.minutes} min</Pill>
            <Pill className="bg-white/60">fino a {maxXp} XP</Pill>
          </div>
          <h1 className="mt-4 text-[23px] font-extrabold leading-tight tracking-tight md:text-[26px]">
            {exercise.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink/80">
            {exercise.description}
          </p>
        </header>

        <div className="card-light mt-4 p-5">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-muted">
            Come funziona
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed">
            {INSTRUCTIONS[exercise.type]}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
            Le soluzioni non sono in pagina: la correzione arriva quando
            consegni. Non si può sbirciare, ed è voluto.
          </p>
          <button
            type="button"
            onClick={begin}
            className="tappable mt-5 w-full rounded-full bg-ink px-6 py-3.5 text-[13px] font-bold text-white sm:w-auto"
          >
            Inizia l&apos;esercizio
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------ RESULT ------------------------------ */
  if (phase === "done" && result?.grade) {
    const grade = result.grade;
    const v = verdict(grade.scorePct);
    const mastered = grade.scorePct >= MASTERY_THRESHOLD;
    const newBadges = (result.newBadgeIds ?? [])
      .map((id) => badgeById(id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));

    return (
      <div ref={resultRef} tabIndex={-1} className="outline-none">
        <div className="pt-2 text-center">
          {/* La consegna è il momento in cui Bity ha più diritto di stare
              grande: la schermata è arrivata a destinazione e non c'è nulla in
              gara con lei. Nessun nome accessibile, perché l'espressione ripete
              il verdetto e il punteggio scritti qui sotto. */}
          <Bity
            mood={moodForScore(grade.scorePct)}
            level={levelId}
            size={128}
            pop
            className="mx-auto"
         />
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">
            {v.title}
          </p>
          <div className="mt-3 flex items-center justify-center gap-4">
            <p className="text-[21px] font-extrabold">
              {grade.score} / {grade.maxScore} punti
            </p>
            <ScoreRing value={grade.scorePct} size={64} />
          </div>
          <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-ink-muted">
            {v.body}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-black/[0.07] pt-5">
            <Pill tone="mint">+{result.xpAwarded} XP</Pill>
            <Pill className="">{result.totalXp} XP totali</Pill>
            <Pill className="inline-flex items-center gap-1.5 ">
              <FlameIcon className="h-[15px] w-[15px]" />
              serie di {result.streak}
            </Pill>
          </div>
          {result.salvataggiUsati ? (
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-ink-muted">
              {result.salvataggiUsati === 1
                ? "Ieri non ti sei allenato: un salvataggio ha tenuto in piedi la serie."
                : `Hai saltato ${result.salvataggiUsati} giorni: i salvataggi hanno tenuto in piedi la serie.`}
            </p>
          ) : null}
        </div>

        {/* L'esercizio è finito, ma se con questa consegna si è chiuso anche
            il modulo la notizia grossa è quella, e va data qui — non lasciata
            trovare per caso tornando indietro. Solo quando si chiude davvero:
            rifare un esercizio in un modulo già finito non è un traguardo. */}
        {result.moduleJustCompleted ? (
          <Link
            href={`/percorso/${moduleId}/completato`}
            className="tappable mt-4 flex items-center gap-3 rounded-[28px] bg-mint p-5 hover:-translate-y-0.5"
          >
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/50"
            >
              <TrophyIcon className="h-[22px] w-[22px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Hai completato {moduleTitle}</span>
              <span className="block text-[13px] leading-snug text-ink-muted">
                Tutti gli esercizi del modulo sono fatti. Vedi cosa ti sei portato a
                casa.
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 font-bold">
              ›
            </span>
          </Link>
        ) : null}

        {newBadges.length > 0 ? (
          <section className="mt-4">
            <h2 className="mb-2 text-[17px] font-bold tracking-tight">Nuovi premi</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {newBadges.map((b) => (
                <li key={b.id} className="card-light flex items-center gap-3 p-4">
                  <PremioIcon id={b.id} />
                  <span>
                    <span className="block font-bold">{b.name}</span>
                    <span className="block text-[13px] text-ink-muted">
                      {b.description}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-6">
          <h2 className="mb-1 text-[17px] font-bold tracking-tight">
            Con queste nozioni, cosa potresti fare
          </h2>
          <p className="mb-3 text-[13px] text-ink-muted">
            {mastered
              ? "Hai passato la soglia di padronanza: queste capacità ora sono attive nel profilo."
              : `Sei al ${grade.scorePct}%. Sopra il ${MASTERY_THRESHOLD}% queste capacità si attivano nel profilo: ecco cosa ti stai giocando.`}
          </p>
          <ul className="space-y-3">
            {capabilities.map((c, i) => (
              <li key={i} className="card-light p-5">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      mastered ? "bg-mint text-ink" : "bg-black/5 text-ink-muted"
                    }`}
                  >
                    {mastered ? (
                      <CheckIcon className="h-3.5 w-3.5" />
                    ) : (
                      <CircleIcon className="h-3 w-3" />
                    )}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold leading-relaxed">{c.claim}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                      <span className="font-semibold text-ink">Perché conta: </span>
                      {c.signal}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="mb-3 text-[17px] font-bold tracking-tight">
            Correzione, riga per riga
          </h2>
          <ul className="space-y-3">
            {grade.lines.map((line) => (
              <li
                key={line.id}
                className={`card-light border-l-4 p-5 ${
                  line.correct
                    ? "border-l-mint-deep"
                    : line.points > 0
                      ? "border-l-butter"
                      : "border-l-blush-deep"
                }`}
              >
                <div className="mb-2 flex items-start justify-between gap-3">
                  <p className="text-[14px] font-bold leading-snug">{line.heading}</p>
                  <span className="shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-xs font-bold">
                    {line.points}/{line.maxPoints}
                  </span>
                </div>
                {line.opzioni ? (
                  <OpzioniCorrette opzioni={line.opzioni} />
                ) : (
                  <>
                    {line.given ? (
                      <p className="text-[13px] leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">La tua risposta: </span>
                        {line.given}
                      </p>
                    ) : null}
                    {line.expected ? (
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">
                          {grade.type === "scenario" ? "Scelta migliore: " : "Corretto: "}
                        </span>
                        {line.expected}
                      </p>
                    ) : null}
                  </>
                )}
                <p className="mt-3 border-t border-black/5 pt-3 text-[13px] leading-relaxed">
                  {line.explanation}
                </p>
                {line.fonti?.length || line.video?.length ? (
                  <Approfondisci fonti={line.fonti} video={line.video} />
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        {grade.reveal ? (
          <section className="mt-6">
            <h2 className="mb-1 text-[17px] font-bold tracking-tight">La risposta esperta</h2>
            <p className="mb-3 text-[13px] text-ink-muted">
              Non è &ldquo;la&rdquo; risposta giusta: è una risposta forte. Confrontala con la
              tua e guarda cosa non avevi considerato.
            </p>
            <div className="card-light p-5 md:p-6">
              <Prose paragraphs={grade.reveal} />
            </div>
            {text.trim() ? (
              <details className="card-light mt-3 p-5">
                <summary className="cursor-pointer font-bold">La tua risposta</summary>
                <p className="mt-3 whitespace-pre-wrap border-t border-black/5 pt-3 text-[14px] leading-relaxed">
                  {text}
                </p>
              </details>
            ) : null}
          </section>
        ) : null}

        {grade.fonti?.length || grade.video?.length ? (
          <section className="mt-6">
            <h2 className="mb-1 text-[17px] font-bold tracking-tight">Per approfondire</h2>
            <p className="mb-3 text-[13px] text-ink-muted">
              Da qui vengono le risposte di questo esercizio. Se su qualcosa non
              sei d&apos;accordo, parti da qui.
            </p>
            <div className="card-light space-y-4 p-5">
              {grade.video?.length ? <ElencoVideo video={grade.video} /> : null}
              {grade.fonti?.length ? <ElencoFonti fonti={grade.fonti} /> : null}
            </div>
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          {/* A modulo appena chiuso il posto pieno lo prende la chiusura:
              "rifai" resta disponibile ma smette di essere la cosa da fare. */}
          {result.moduleJustCompleted ? (
            <Link
              href={`/percorso/${moduleId}/completato`}
              className="tappable rounded-full bg-ink px-6 py-3.5 text-[13px] font-bold text-white"
            >
              Vedi il modulo completato
            </Link>
          ) : null}
          <button
            type="button"
            onClick={retry}
            className={`tappable rounded-full px-6 py-3.5 text-[13px] font-bold ${
              result.moduleJustCompleted
                ? "border border-black/10 bg-white"
                : "bg-ink text-white"
            }`}
          >
            Rifai l&apos;esercizio
          </button>
          <Link
            href={`/percorso/${moduleId}`}
            className="tappable rounded-full border border-black/10 bg-white px-6 py-3.5 text-[13px] font-bold"
          >
            Torna a {moduleTitle}
          </Link>
          <Link
            href="/"
            className="rounded-full px-6 py-3.5 text-[13px] font-bold text-ink-muted hover:text-ink"
          >
            Cosa fare adesso
          </Link>
        </div>
      </div>
    );
  }

  /* ------------------------------ RUN ------------------------------ */
  const p = passi[passo] ?? passi[0];
  const ultimo = passo === passi.length - 1;
  const puoiAndare = (() => {
    switch (p.k) {
      case "domanda":
        return exercise.type === "quiz" && Boolean(choices[exercise.questions[p.i].id]);
      case "scelta":
        return exercise.type === "scenario" && Boolean(choices[exercise.steps[p.i].id]);
      case "scrivi":
        return text.trim().length >= 20;
      case "valuta":
        return complete;
      default:
        return true;
    }
  })();

  function avanti() {
    if (ultimo) send();
    else setPasso((n) => n + 1);
  }

  function esci() {
    const qualcosa =
      Object.keys(choices).length > 0 || selected.length > 0 || text.trim().length > 0;
    if (qualcosa && !window.confirm("Uscire dall'esercizio? Le risposte date finora si perdono.")) {
      return;
    }
    setPhase("intro");
  }

  return (
    <Lettore
      passo={passo}
      avanzamento={((passo + 1) / passi.length) * 100}
      onEsci={esci}
      menu={[
        ...(passi.some((x) => x.k === "teoria")
          ? [{ etichetta: "Rivedi la teoria", onClick: () => setPasso(0) }]
          : [{ etichetta: "Leggi la teoria", onClick: () => rivediTeoria() }]),
        { etichetta: "Esci dall'esercizio", onClick: esci },
      ]}
      pulsante={{
        etichetta: pending ? "Correggo…" : ultimo ? "Consegna" : "Continua",
        onClick: avanti,
        disabilitato: !puoiAndare,
        occupato: pending,
      }}
    >
      {p.k === "teoria" ? (
        <article>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            Teoria{p.di > 1 ? ` · ${p.n} di ${p.di}` : ""}
          </p>
          <h2 className="mt-2 text-[21px] font-extrabold leading-tight tracking-tight">{p.titolo}</h2>
          <div className="mt-4 text-[15px]">
            <Prose paragraphs={p.paragrafi} />
          </div>
          {p.fonte ? (
            <p className="mt-5 text-[12px] font-medium text-ink-muted">Fonte: {p.fonte}</p>
          ) : null}
          {passo === 0 ? (
            <button
              type="button"
              onClick={() => setPasso(passi.findIndex((x) => x.k !== "teoria"))}
              className="tappable mt-6 rounded-full px-1 py-1 text-[13px] font-semibold text-ink-muted underline underline-offset-2"
            >
              Salta la teoria
            </button>
          ) : null}
        </article>
      ) : null}

      {p.k === "situazione" ? (
        <article>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {exercise.type === "critique"
              ? `Lente: ${exercise.lens}`
              : exercise.type === "brief"
                ? `Il brief · ${exercise.minutes} minuti`
                : "La situazione"}
          </p>
          <p className="mt-3 text-[16px] leading-relaxed">
            {exercise.type === "critique"
              ? exercise.context
              : exercise.type === "scenario"
                ? exercise.setup
                : exercise.type === "brief"
                  ? exercise.brief
                  : null}
          </p>
          {exercise.type === "brief" ? (
            <div className="mt-6 space-y-5">
              <div>
                <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-muted">Vincoli</h3>
                <ul className="mt-2 space-y-1.5">
                  {exercise.constraints.map((c) => (
                    <li key={c} className="flex gap-2 text-[14px] leading-relaxed">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blush-deep" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-muted">Cosa consegnare</h3>
                <ul className="mt-2 space-y-1.5">
                  {exercise.deliverables.map((d) => (
                    <li key={d} className="flex gap-2 text-[14px] leading-relaxed">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-deep" />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
          {exercise.type === "scenario" ? (
            <p className="mt-5 text-[13px] leading-relaxed text-ink-muted">
              Le conseguenze le vedi solo alla fine. Decidi come decideresti davvero, non come
              pensi voglia l&apos;esercizio.
            </p>
          ) : null}
        </article>
      ) : null}

      {p.k === "domanda" && exercise.type === "quiz"
        ? (() => {
            const q = exercise.questions[p.i];
            return (
              <div>
                {/* Quando la domanda chiede di guardare uno schermo, lo
                    schermo sta in cima in una cornice, come nelle domande
                    a immagine di Uxcel. */}
                {q.mockId ? (
                  <div className="mb-5">
                    <Cornice>
                      <Mock id={q.mockId} />
                    </Cornice>
                  </div>
                ) : null}
                <Domanda>{q.prompt}</Domanda>
                <div role="radiogroup" aria-label={q.prompt} className="mt-5 space-y-3">
                  {q.options.map((o) => (
                    <Opzione
                      key={o.id}
                      etichetta={o.label}
                      scelta={choices[q.id] === o.id}
                      onClick={() => setChoices((c) => ({ ...c, [q.id]: o.id }))}
                    />
                  ))}
                </div>
              </div>
            );
          })()
        : null}

      {p.k === "critique" && exercise.type === "critique" ? (
        <div>
          <div className="mb-5">
            <Cornice>
              <Mock id={exercise.mockId} />
            </Cornice>
          </div>
          <Domanda>Quali di queste sono difetti reali?</Domanda>
          <p className="mt-1.5 text-[13px] leading-snug text-ink-muted">
            Seleziona solo i problemi veri: ogni trappola segnalata costa come un difetto mancato.
          </p>
          <div className="mt-5 space-y-3">
            {exercise.issues.map((issue) => (
              <Opzione
                key={issue.id}
                multipla
                etichetta={issue.label}
                scelta={selected.includes(issue.id)}
                onClick={() =>
                  setSelected((s) =>
                    s.includes(issue.id) ? s.filter((x) => x !== issue.id) : [...s, issue.id],
                  )
                }
              />
            ))}
          </div>
        </div>
      ) : null}

      {p.k === "scelta" && exercise.type === "scenario"
        ? (() => {
            const step = exercise.steps[p.i];
            return (
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                  Decisione {p.i + 1} di {exercise.steps.length}
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{step.situation}</p>
                <div className="mt-4">
                  <Domanda>{step.question}</Domanda>
                </div>
                <div role="radiogroup" aria-label={step.question} className="mt-5 space-y-3">
                  {step.options.map((o) => (
                    <Opzione
                      key={o.id}
                      etichetta={o.label}
                      scelta={choices[step.id] === o.id}
                      onClick={() => setChoices((c) => ({ ...c, [step.id]: o.id }))}
                    />
                  ))}
                </div>
              </div>
            );
          })()
        : null}

      {p.k === "scrivi" && exercise.type === "brief" ? (
        <div>
          <Domanda>La tua risposta</Domanda>
          <p className="mt-1.5 text-[13px] leading-snug text-ink-muted">
            Scrivi come a un collega: punti, non prosa. La legge solo chi la scrive; la rubrica
            arriva dopo.
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            placeholder="1. …"
            aria-label="La tua risposta al brief"
            className="mt-4 w-full rounded-2xl border-[1.5px] border-black/[0.09] bg-white p-4 text-[15px] leading-relaxed focus:border-ink focus:outline-none"
          />
          {text.trim().length < 20 ? (
            <p className="mt-2 text-[12px] text-ink-muted">
              Scrivi almeno qualche riga prima di passare all&apos;autovalutazione.
            </p>
          ) : null}
        </div>
      ) : null}

      {p.k === "valuta" && exercise.type === "brief" ? (
        <div>
          <Domanda>Datti un voto</Domanda>
          <p className="mt-1.5 text-[13px] leading-snug text-ink-muted">
            Rileggi quello che hai scritto, criterio per criterio. Sii severo: valutarti largo
            rende inutile l&apos;esercizio.
          </p>
          <ul className="mt-5 space-y-3">
            {exercise.rubric.map((r) => (
              <li key={r.id} className="rounded-2xl border-[1.5px] border-black/[0.09] bg-white p-4">
                <p className="text-[15px] font-bold">{r.criterion}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-muted">{r.description}</p>
                <p className="mt-2 text-[13px] leading-snug">{renderInline(r.excellent)}</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { v: 0, label: "0 · no" },
                    { v: 1, label: "1 · in parte" },
                    { v: 2, label: "2 · pieno" },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      aria-pressed={selfScores[r.id] === opt.v}
                      onClick={() => setSelfScores((s) => ({ ...s, [r.id]: opt.v }))}
                      className={`tappable rounded-xl py-2.5 text-[13px] font-semibold ${
                        selfScores[r.id] === opt.v ? "bg-ink text-white" : "bg-black/5 text-ink-muted"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-5 rounded-2xl bg-blush/30 px-4 py-3 text-[13px] font-medium">
          {error}
        </p>
      ) : null}
    </Lettore>
  );
}

const INSTRUCTIONS: Record<PublicExercise["type"], string> = {
  quiz:
    "Cinque domande, una risposta giusta per ognuna. Le altre sono plausibili: sono gli errori che si sentono nelle riunioni. Alla consegna arriva la spiegazione di ciascuna.",
  critique:
    "Guardi uno schermo vero con una lente precisa e scegli quali osservazioni sono difetti reali. Alcune sono trappole: segnalarle costa come mancare un difetto vero.",
  scenario:
    "Una situazione di lavoro e qualche decisione. Ogni scelta ha una conseguenza, che vedi alla fine con il debrief. Nessuna opzione è assurda: sono tutte scelte che qualcuno fa davvero.",
  brief:
    "Un problema aperto da risolvere per iscritto, nel tempo indicato. Poi ti dai un voto con una rubrica, e confronti la tua risposta con quella di un esperto.",
};
