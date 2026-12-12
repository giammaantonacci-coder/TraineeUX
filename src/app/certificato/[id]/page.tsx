import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getModule } from "@/content";
import { certificatoPubblico } from "@/lib/ritorno";
import { MASTERY_THRESHOLD, levelMeta } from "@/lib/progression";
import { Bity } from "@/components/Bity";
import { CheckIcon } from "@/components/icons";

/**
 * La pagina pubblica di un certificato: quella che si apre da LinkedIn.
 *
 * La legge chi non conosce l'app — un recruiter, un collega — quindi dice in
 * chiaro cosa significa averlo: quale modulo, con quale soglia, e cosa sa fare
 * chi lo ha superato. Il nome e la data vengono dal database; il resto dal
 * contenuto del modulo, così la pagina non promette niente che l'esercizio
 * non abbia chiesto.
 */

const leggi = cache(certificatoPubblico);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const c = await leggi(id);
  const mod = c ? getModule(c.moduleId) : undefined;
  if (!c || !mod) return { title: "Certificato non trovato" };
  const titolo = `${c.nome} ha superato «${mod.title}»`;
  const descrizione = `Certificato TraineeUX, livello ${levelMeta(mod.level).name}: almeno il ${MASTERY_THRESHOLD}% in ogni esercizio del modulo.`;
  return {
    title: titolo,
    description: descrizione,
    openGraph: { title: titolo, description: descrizione, type: "website" },
    robots: { index: false },
  };
}

export default async function CertificatoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const c = await leggi(id);
  const mod = c ? getModule(c.moduleId) : undefined;
  if (!c || !mod) notFound();

  const data = new Date(c.rilasciatoAt).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Rome",
  });

  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-4 py-8 md:px-6 md:py-14">
      <div className="mb-8 flex items-center gap-2.5">
        <Bity size={40} label="Bity, la mascotte di TraineeUX" />
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">TraineeUX</p>
      </div>

      <section className="text-center">
        <Bity mood="trionfante" level={mod.level} size={112} className="mx-auto" />
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">
          Certificato di modulo
        </p>
        <h1 className="mt-3 text-[24px] font-extrabold leading-tight md:text-[32px]">{c.nome}</h1>
        <p className="mt-2 text-[14px] text-ink-muted">ha superato il modulo</p>
        <p className="mt-2 text-lg font-extrabold leading-snug md:text-[21px]">{mod.title}</p>
        <p className="mt-1 text-[13px] text-ink-muted">Livello {levelMeta(mod.level).name}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-black/[0.07] pt-5 text-[13px] text-ink-muted">
          <span>Rilasciato il {data}</span>
          <span>Codice {id}</span>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[17px] font-bold tracking-tight">Cosa certifica</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
          Chi lo riceve ha svolto tutti gli esercizi del modulo — quiz, critique di schermate
          reali, scenari decisionali e brief scritti — con almeno il {MASTERY_THRESHOLD}% in
          ognuno. In pratica, sa:
        </p>
        <ul className="mt-4 space-y-3">
          {mod.capabilities.map((cap, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint"
              >
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <p className="text-[14px] leading-relaxed">{cap.claim}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-light mt-8 p-5">
        <p className="font-bold">Che cos&apos;è TraineeUX</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          Un allenamento quotidiano per product designer, dal livello intermedio a quello
          expert: esercizi brevi corretti sul momento, con le fonti di ogni risposta.
        </p>
        <Link
          href="/benvenuto"
          className="tappable mt-4 inline-flex rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white"
        >
          Allenati anche tu
        </Link>
      </section>
    </div>
  );
}
