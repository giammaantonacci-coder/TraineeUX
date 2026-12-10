"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { submitExercise, type SubmitResult } from "@/app/actions";
import type { ExerciseAnswer, PublicExercise } from "@/lib/grading";
import type { Capability, Fonte, LevelId } from "@/lib/types";
import { MASTERY_THRESHOLD } from "@/lib/progression";
import { badgeById } from "@/content/badges";
import { EXERCISE_TYPE_LABEL, verdict } from "@/lib/labels";
import { ACCENT_BG, Pill, ProgressBar, Prose, ScoreRing, renderInline } from "@/components/ui";
import { Bity, moodForScore } from "@/components/Bity";
import { CheckIcon, CircleIcon, FlameIcon, TrophyIcon } from "@/components/icons";
import { PremioIcon } from "@/components/icone-premi";
import { Mock } from "@/components/mocks";

type Phase = "intro" | "run" | "done";

export function ExerciseRunner({
  moduleId,
  moduleTitle,
  moduleAccent,
  levelId,
  levelName,
  maxXp,
  capabilities,
  exercise,
}: {
  moduleId: string;
  moduleTitle: string;
  moduleAccent: string;
  levelId: LevelId;
  levelName: string;
  maxXp: number;
  capabilities: Capability[];
  exercise: PublicExercise;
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
  const [briefStage, setBriefStage] = useState<"write" | "assess">("write");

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
    setBriefStage("write");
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
          <h1 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight md:text-3xl">
            {exercise.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/80">
            {exercise.description}
          </p>
        </header>

        <div className="card-light mt-4 p-5">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-ink-muted">
            Come funziona
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed">
            {INSTRUCTIONS[exercise.type]}
          </p>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
            Le soluzioni non sono in pagina: la correzione arriva quando
            consegni. Non si può sbirciare, ed è voluto.
          </p>
          <button
            type="button"
            onClick={begin}
            className="tappable mt-5 w-full rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-white sm:w-auto"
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
        <div className="card-dark p-6 text-center md:p-8">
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
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-white/50">
            {v.title}
          </p>
          <div className="mt-3 flex items-center justify-center gap-4">
            <p className="text-2xl font-extrabold">
              {grade.score} / {grade.maxScore} punti
            </p>
            <ScoreRing value={grade.scorePct} size={64} onDark />
          </div>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
            {v.body}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-5">
            <Pill tone="mint">+{result.xpAwarded} XP</Pill>
            <Pill className="bg-white/10 text-white">{result.totalXp} XP totali</Pill>
            <Pill className="inline-flex items-center gap-1.5 bg-white/10 text-white">
              <FlameIcon className="h-[15px] w-[15px]" />
              serie di {result.streak}
            </Pill>
          </div>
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
              <span className="block text-[14px] leading-snug text-ink-muted">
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
            <h2 className="mb-2 text-lg font-bold tracking-tight">Nuovi premi</h2>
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
          <h2 className="mb-1 text-lg font-bold tracking-tight">
            Con queste nozioni, cosa potresti fare
          </h2>
          <p className="mb-3 text-sm text-ink-muted">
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
                    <p className="text-[15px] font-semibold leading-relaxed">{c.claim}</p>
                    <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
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
          <h2 className="mb-3 text-lg font-bold tracking-tight">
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
                  <p className="text-[15px] font-bold leading-snug">{line.heading}</p>
                  <span className="shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-xs font-bold">
                    {line.points}/{line.maxPoints}
                  </span>
                </div>
                {line.opzioni ? (
                  <OpzioniCorrette opzioni={line.opzioni} />
                ) : (
                  <>
                    {line.given ? (
                      <p className="text-[14px] leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">La tua risposta: </span>
                        {line.given}
                      </p>
                    ) : null}
                    {line.expected ? (
                      <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">
                          {grade.type === "scenario" ? "Scelta migliore: " : "Corretto: "}
                        </span>
                        {line.expected}
                      </p>
                    ) : null}
                  </>
                )}
                <p className="mt-3 border-t border-black/5 pt-3 text-[14px] leading-relaxed">
                  {line.explanation}
                </p>
                {line.fonti?.length ? <Approfondisci fonti={line.fonti} /> : null}
              </li>
            ))}
          </ul>
        </section>

        {grade.reveal ? (
          <section className="mt-6">
            <h2 className="mb-1 text-lg font-bold tracking-tight">La risposta esperta</h2>
            <p className="mb-3 text-sm text-ink-muted">
              Non è &ldquo;la&rdquo; risposta giusta: è una risposta forte. Confrontala con la
              tua e guarda cosa non avevi considerato.
            </p>
            <div className="card-light p-5 md:p-6">
              <Prose paragraphs={grade.reveal} />
            </div>
            {text.trim() ? (
              <details className="card-light mt-3 p-5">
                <summary className="cursor-pointer font-bold">La tua risposta</summary>
                <p className="mt-3 whitespace-pre-wrap border-t border-black/5 pt-3 text-[15px] leading-relaxed">
                  {text}
                </p>
              </details>
            ) : null}
          </section>
        ) : null}

        {grade.fonti?.length ? (
          <section className="mt-6">
            <h2 className="mb-1 text-lg font-bold tracking-tight">Per approfondire</h2>
            <p className="mb-3 text-sm text-ink-muted">
              Da qui vengono le risposte di questo esercizio. Se su qualcosa non
              sei d&apos;accordo, parti da queste letture.
            </p>
            <div className="card-light p-5">
              <ElencoFonti fonti={grade.fonti} />
            </div>
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          {/* A modulo appena chiuso il posto pieno lo prende la chiusura:
              "rifai" resta disponibile ma smette di essere la cosa da fare. */}
          {result.moduleJustCompleted ? (
            <Link
              href={`/percorso/${moduleId}/completato`}
              className="tappable rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-white"
            >
              Vedi il modulo completato
            </Link>
          ) : null}
          <button
            type="button"
            onClick={retry}
            className={`tappable rounded-full px-6 py-3.5 text-sm font-bold ${
              result.moduleJustCompleted
                ? "border border-black/10 bg-white"
                : "bg-ink text-white"
            }`}
          >
            Rifai l&apos;esercizio
          </button>
          <Link
            href={`/percorso/${moduleId}`}
            className="tappable rounded-full border border-black/10 bg-white px-6 py-3.5 text-sm font-bold"
          >
            Torna a {moduleTitle}
          </Link>
          <Link
            href="/"
            className="rounded-full px-6 py-3.5 text-sm font-bold text-ink-muted hover:text-ink"
          >
            Cosa fare adesso
          </Link>
        </div>
      </div>
    );
  }

  /* ------------------------------ RUN ------------------------------ */
  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">
          {exercise.title}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {moduleTitle} · {EXERCISE_TYPE_LABEL[exercise.type]}
        </p>
      </div>

      {exercise.type === "quiz" ? (
        <ol className="space-y-4">
          {exercise.questions.map((q, i) => (
            <li key={q.id} className="card-light p-5">
              <fieldset>
                <legend className="mb-3 text-[15px] font-bold leading-snug">
                  <span className="mr-2 text-ink-muted">{i + 1}.</span>
                  {q.prompt}
                </legend>
                {/* Quando la domanda chiede di immaginare uno schermo, lo
                    schermo c'è: descritto a parole, il difetto si doveva
                    ricostruire prima ancora di poterlo giudicare. */}
                {q.mockId ? (
                  <div className="mb-4">
                    <Mock id={q.mockId} />
                  </div>
                ) : null}
                <div className="space-y-2">
                  {q.options.map((o) => (
                    <Choice
                      key={o.id}
                      name={q.id}
                      value={o.id}
                      label={o.label}
                      checked={choices[q.id] === o.id}
                      onChange={() => setChoices((c) => ({ ...c, [q.id]: o.id }))}
                    />
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
      ) : null}

      {exercise.type === "critique" ? (
        <div className="space-y-5">
          <div className="card-light p-5">
            <p className="text-sm font-bold uppercase tracking-[0.12em] text-ink-muted">
              Lente: {exercise.lens}
            </p>
            <p className="mt-2 text-[15px] leading-relaxed">{exercise.context}</p>
          </div>

          <Mock id={exercise.mockId} />

          <div className="card-light p-5">
            <fieldset>
              <legend className="mb-1 text-[15px] font-bold">
                Quali di queste sono difetti reali?
              </legend>
              <p className="mb-4 text-[14px] text-ink-muted">
                Seleziona solo ciò che è davvero un problema. Ogni trappola che
                segnali costa un punto, come un difetto mancato.
              </p>
              <div className="space-y-2">
                {exercise.issues.map((issue) => (
                  <Choice
                    key={issue.id}
                    type="checkbox"
                    name={issue.id}
                    value={issue.id}
                    label={issue.label}
                    checked={selected.includes(issue.id)}
                    onChange={() =>
                      setSelected((s) =>
                        s.includes(issue.id)
                          ? s.filter((x) => x !== issue.id)
                          : [...s, issue.id],
                      )
                    }
                  />
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      ) : null}

      {exercise.type === "scenario" ? (
        <div className="space-y-4">
          <div className="card-dark p-5 md:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/50">
              La situazione
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/85">
              {exercise.setup}
            </p>
          </div>
          <p className="text-[14px] text-ink-muted">
            Le conseguenze le vedi solo alla consegna. Decidi come decideresti
            davvero, non come pensi voglia l&apos;esercizio.
          </p>
          <ol className="space-y-4">
            {exercise.steps.map((step, i) => (
              <li key={step.id} className="card-light p-5">
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Decisione {i + 1} di {exercise.steps.length}
                </p>
                <p className="mb-3 text-[15px] leading-relaxed">{step.situation}</p>
                <fieldset>
                  <legend className="mb-3 text-[15px] font-bold leading-snug">
                    {step.question}
                  </legend>
                  <div className="space-y-2">
                    {step.options.map((o) => (
                      <Choice
                        key={o.id}
                        name={step.id}
                        value={o.id}
                        label={o.label}
                        checked={choices[step.id] === o.id}
                        onChange={() => setChoices((c) => ({ ...c, [step.id]: o.id }))}
                      />
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {exercise.type === "brief" ? (
        <div className="space-y-4">
          <div className="card-dark p-5 md:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/50">
              Il brief · {exercise.minutes} minuti
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/85">
              {exercise.brief}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="card-light p-5">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-[0.12em] text-ink-muted">
                Vincoli
              </h2>
              <ul className="space-y-1.5">
                {exercise.constraints.map((c) => (
                  <li key={c} className="flex gap-2 text-[14px] leading-relaxed">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blush-deep" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-light p-5">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-[0.12em] text-ink-muted">
                Cosa consegnare
              </h2>
              <ul className="space-y-1.5">
                {exercise.deliverables.map((d) => (
                  <li key={d} className="flex gap-2 text-[14px] leading-relaxed">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-deep" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {briefStage === "write" ? (
            <div className="card-light p-5">
              <label htmlFor="brief-text" className="mb-2 block text-[15px] font-bold">
                La tua risposta
              </label>
              <p className="mb-3 text-[14px] text-ink-muted">
                Scrivi come scriveresti a un collega: punti, non prosa. Non la
                legge nessuno tranne te. L&apos;autovalutazione arriva dopo, con la
                rubrica davanti.
              </p>
              <textarea
                id="brief-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={14}
                placeholder="1. …"
                className="w-full rounded-2xl border border-black/10 bg-white p-4 text-[15px] leading-relaxed focus:border-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setBriefStage("assess");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                disabled={text.trim().length < 20}
                className="tappable mt-4 rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-white disabled:opacity-40"
              >
                Ho finito, passa alla rubrica
              </button>
              {text.trim().length < 20 ? (
                <p className="mt-2 text-[13px] text-ink-muted">
                  Scrivi qualcosa prima di passare all&apos;autovalutazione.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="card-light p-5">
              <h2 className="text-[15px] font-bold">Autovalutazione</h2>
              <p className="mt-1 mb-4 text-[14px] leading-relaxed text-ink-muted">
                Rileggi quello che hai scritto e datti un voto per ogni criterio.
                Sii severo: valutarti largo è l&apos;unico modo di rendere inutile
                l&apos;esercizio.
              </p>
              <ul className="space-y-4">
                {exercise.rubric.map((r) => (
                  <li key={r.id} className="border-t border-black/5 pt-4 first:border-0 first:pt-0">
                    <p className="text-[15px] font-bold">{r.criterion}</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                      {r.description}
                    </p>
                    <p className="mt-2 text-[14px] leading-relaxed">
                      {renderInline(r.excellent)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        { v: 0, label: "0 — non l'ho fatto" },
                        { v: 1, label: "1 — parzialmente" },
                        { v: 2, label: "2 — pienamente" },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          aria-pressed={selfScores[r.id] === opt.v}
                          onClick={() =>
                            setSelfScores((s) => ({ ...s, [r.id]: opt.v }))
                          }
                          className={`tappable rounded-full px-4 py-2.5 text-[13px] font-semibold ${
                            selfScores[r.id] === opt.v
                              ? "bg-ink text-white"
                              : "bg-black/5 text-ink-muted hover:bg-black/10"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setBriefStage("write")}
                className="mt-4 text-sm font-semibold text-ink-muted underline"
              >
                Torna al testo
              </button>
            </div>
          )}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-5 rounded-2xl bg-blush/30 px-4 py-3 text-sm font-medium">
          {error}
        </p>
      ) : null}

      {/* Riserva lo spazio che la barra occupava quando stava nel flusso: da
          fissa non ne occupa più, e senza questo coprirebbe l'ultima risposta. */}
      {!(exercise.type === "brief" && briefStage === "write") ? (
        <div aria-hidden="true" className="h-24 md:h-20" />
      ) : null}

      {/* Fissa e non sticky: su iOS lo scorrimento a inerzia ridisegna un
          elemento sticky nel punto sbagliato, e la barra restava piantata a
          metà schermo. Fissa non dipende dallo scorrimento.
          L'incolonnamento con il contenuto va rifatto a mano, perché un
          elemento fisso è ancorato alla finestra e non alla colonna. */}
      {!(exercise.type === "brief" && briefStage === "write") ? (
        <div className="fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-30 px-4 md:bottom-6 md:px-6">
          {/* max-w-5xl e il rientro da desktop replicano la colonna del
              contenuto: 224px di barra laterale più 32px di stacco. */}
          <div className="vetro-sfocato mx-auto flex max-w-5xl bg-white/[0.97] items-center gap-3 rounded-full p-2 pl-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(15,17,23,0.08),0_18px_36px_-20px_rgba(15,17,23,0.65)] md:ml-[calc(50%-32rem+16rem)]">
            <div className="min-w-0 flex-1">
              {/* Il conteggio cambia a ogni risposta: senza regione live, chi
                  usa uno screen reader non sa di aver completato. */}
              <p
                aria-live="polite"
                className="truncate text-[13px] font-semibold"
              >
                {statusLabel(exercise, choices, selected, selfScores)}
              </p>
              {exercise.type !== "critique" ? (
                <ProgressBar
                  className="mt-1.5"
                  value={progressOf(exercise, choices, selfScores)}
                />
              ) : null}
            </div>
            <button
              type="button"
              onClick={send}
              disabled={!complete || pending}
              aria-busy={pending}
              className="tappable shrink-0 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
            >
              {pending ? "Correggo…" : "Consegna"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Stato compatto per la barra di consegna: una riga, e dice qualcosa di vero. */
function statusLabel(
  exercise: PublicExercise,
  choices: Record<string, string>,
  selected: string[],
  selfScores: Record<string, number>,
): string {
  switch (exercise.type) {
    case "quiz": {
      const done = exercise.questions.filter((q) => choices[q.id]).length;
      return `${done} di ${exercise.questions.length} risposte`;
    }
    case "scenario": {
      const done = exercise.steps.filter((s) => choices[s.id]).length;
      return `${done} di ${exercise.steps.length} decisioni`;
    }
    case "brief": {
      const done = exercise.rubric.filter((r) => selfScores[r.id] !== undefined).length;
      return `${done} di ${exercise.rubric.length} criteri valutati`;
    }
    case "critique":
      return selected.length === 0
        ? "Nessun difetto segnalato"
        : `${selected.length} ${selected.length === 1 ? "difetto segnalato" : "difetti segnalati"}`;
  }
}

function progressOf(
  exercise: PublicExercise,
  choices: Record<string, string>,
  selfScores: Record<string, number>,
): number {
  switch (exercise.type) {
    case "quiz": {
      const done = exercise.questions.filter((q) => choices[q.id]).length;
      return (done / exercise.questions.length) * 100;
    }
    case "scenario": {
      const done = exercise.steps.filter((s) => choices[s.id]).length;
      return (done / exercise.steps.length) * 100;
    }
    case "brief": {
      const done = exercise.rubric.filter((r) => selfScores[r.id] !== undefined).length;
      return (done / exercise.rubric.length) * 100;
    }
    case "critique":
      return 100;
  }
}

function Choice({
  type = "radio",
  name,
  value,
  label,
  checked,
  onChange,
}: {
  type?: "radio" | "checkbox";
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`tappable flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-[15px] leading-relaxed ${
        checked ? "border-ink bg-ink/5" : "border-black/10 hover:border-black/25"
      }`}
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 h-4 w-4 shrink-0 accent-[#0f1117]"
      />
      <span>{label}</span>
    </label>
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

/**
 * Le opzioni di una domanda, a correzione: tutte, in ordine e con la lettera.
 *
 * La spiegazione ragiona per lettere — "la (a) ripete l'errore", "la (c)
 * sbaglia su Hick" — ma durante il quiz le opzioni arrivano mescolate e senza
 * lettere. Qui tornano nell'ordine in cui sono scritte, così ogni lettera
 * della spiegazione ha davanti la sua risposta. La giusta e la propria sono
 * segnate anche a parole, non solo col colore.
 */
function OpzioniCorrette({
  opzioni,
}: {
  opzioni: { lettera: string; label: string; scelta: boolean; giusta: boolean }[];
}) {
  return (
    <ol className="space-y-1.5">
      {opzioni.map((o) => (
        <li
          key={o.lettera}
          className={`flex gap-2.5 rounded-2xl px-3 py-2 text-[14px] leading-snug ${
            o.giusta ? "bg-mint/45" : o.scelta ? "bg-blush/35" : "text-ink-muted"
          }`}
        >
          <span className="w-4 shrink-0 font-bold text-ink">{o.lettera}</span>
          <span className="min-w-0 flex-1">
            <span className={o.giusta || o.scelta ? "text-ink" : undefined}>{o.label}</span>
            {o.giusta || o.scelta ? (
              <span className="mt-0.5 block text-[12px] font-bold text-ink/70">
                {o.giusta && o.scelta
                  ? "La tua risposta: giusta"
                  : o.giusta
                    ? "Risposta giusta"
                    : "La tua risposta"}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Le fonti di una riga di correzione, in coda alla spiegazione. */
function Approfondisci({ fonti }: { fonti: Fonte[] }) {
  return (
    <div className="mt-3 rounded-2xl bg-surface-muted px-3.5 py-3">
      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-muted">
        Per approfondire
      </p>
      <div className="mt-1.5">
        <ElencoFonti fonti={fonti} />
      </div>
    </div>
  );
}

/**
 * Un elenco di fonti. Con l'indirizzo è un link che apre in un'altra scheda —
 * chi sta leggendo una correzione non deve perderla per guardare la fonte;
 * senza, è un libro: titolo e autore bastano per trovarlo.
 */
function ElencoFonti({ fonti }: { fonti: Fonte[] }) {
  return (
    <ul className="space-y-1.5 text-[14px] leading-snug">
      {fonti.map((f) => (
        <li key={f.titolo}>
          {f.url ? (
            <a
              href={f.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline decoration-black/25 underline-offset-2 hover:decoration-ink"
            >
              {f.titolo}
              <span aria-hidden="true"> ↗</span>
              <span className="sr-only"> (si apre in una nuova scheda)</span>
            </a>
          ) : (
            <span>{f.titolo}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
