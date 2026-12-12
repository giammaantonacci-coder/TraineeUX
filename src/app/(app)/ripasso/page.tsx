import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getStatoDomande } from "@/lib/ritorno";
import { pubblica } from "@/lib/domande";
import { PageHeader } from "@/components/ui";
import { SessioneRipasso } from "@/components/SessioneRipasso";

export const metadata: Metadata = { title: "Ripasso" };

/** Cinque alla volta: un ripasso che si finisce in due minuti si fa. */
const PER_SESSIONE = 5;

/**
 * Le domande sbagliate, riproposte a distanza di almeno un giorno.
 *
 * Rifare l'esercizio intero è un'altra cosa: lì si ricordano le risposte di
 * un'ora prima. Qui torna solo la domanda su cui si è inciampato, quando la
 * risposta non è più fresca, e così si vede se è stata capita.
 */
export default async function RipassoPage() {
  const stato = await getStatoDomande();
  if (!stato) redirect("/benvenuto");

  const domande = stato.ripasso.slice(0, PER_SESSIONE).map(pubblica);

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Ripasso"
        title="Le domande da rivedere"
        subtitle="Quelle che hai sbagliato almeno un giorno fa. Una giusta esce dalla lista; una sbagliata torna più avanti."
        bity={{ mood: "pensieroso" }}
      />
      {domande.length > 0 ? (
        <SessioneRipasso domande={domande} />
      ) : (
        <div className="card-light p-6 text-center">
          <p className="text-[17px] font-extrabold">Niente da rivedere</p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] leading-relaxed text-ink-muted">
            Le domande sbagliate nei quiz arrivano qui il giorno dopo. Per ora sei in pari.
          </p>
          <Link
            href="/"
            className="tappable mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white"
          >
            Torna alla Home
          </Link>
        </div>
      )}
    </div>
  );
}
