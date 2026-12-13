import type { ReactNode } from "react";

/**
 * Un'icona per modulo, illustrata.
 *
 * Prima erano disegni al tratto su un riquadro del colore del modulo. Il
 * colore portava un significato che a molti sfugge — quattro tinte per dodici
 * moduli, e tinte pastello che chi distingue male i colori non separa — e
 * il segno, nero e sottile, si leggeva poco sul pastello.
 *
 * Adesso il colore sta nel disegno, non nel fondo: ogni icona è una piccola
 * illustrazione con contorno scuro e due o tre campiture, appoggiata su un
 * riquadro neutro. Si distinguono per forma prima che per colore, e il colore
 * resta un aiuto, non l'unico indizio.
 *
 * Griglia 32×32, contorno di 1,6: alla misura delle card il tratto pesa come
 * quello delle icone della navigazione.
 */

const O = "#1b1e28";
const BLU = "#5b8def";
const AZZURRO = "#cfe1ff";
const GIALLO = "#ffc94d";
const CORALLO = "#f37a5e";
const VIOLA = "#9b87f5";
const VERDE = "#45c48e";
const CREMA = "#fff4d6";
const BIANCO = "#ffffff";

const tratto = {
  stroke: O,
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const DISEGNI: Record<string, ReactNode> = {
  /* La lente con la spunta: le euristiche come strumento diagnostico. */
  "euristiche-avanzate": (
    <>
      <path d="M20.4 20.4 27 27" {...tratto} strokeWidth={3.4} />
      <circle cx="13" cy="13" r="9" fill={AZZURRO} {...tratto} />
      <path d="M8.8 13.3l3 3 5.6-6" fill="none" {...tratto} stroke={VERDE} strokeWidth={2.6} />
      <path d="M26 3.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill={GIALLO} {...tratto} strokeWidth={1.2} />
    </>
  ),

  /* Un nodo che si dirama: la struttura prima delle schermate. */
  "architettura-informativa": (
    <>
      <path d="M16 9.5v5.5M7 21v-6h18v6" fill="none" {...tratto} />
      <rect x="11" y="3" width="10" height="6.5" rx="1.8" fill={BLU} {...tratto} />
      <rect x="2.5" y="21" width="9" height="6.5" rx="1.8" fill={GIALLO} {...tratto} />
      <rect x="20.5" y="21" width="9" height="6.5" rx="1.8" fill={CORALLO} {...tratto} />
    </>
  ),

  /* L'avviso: stati intermedi, errori, le parole che li spiegano. */
  "stati-e-microcopy": (
    <>
      <path d="M16 4.2 28.8 26.5H3.2z" fill={GIALLO} {...tratto} />
      <path d="M16 12v7" fill="none" {...tratto} strokeWidth={2.6} />
      <circle cx="16" cy="22.6" r="1.4" fill={O} />
    </>
  ),

  /* Quattro pezzi diversi che stanno insieme: i componenti del sistema. */
  "design-system": (
    <>
      <rect x="3.5" y="3.5" width="11" height="11" rx="2.5" fill={BLU} {...tratto} />
      <circle cx="22.5" cy="9" r="5.5" fill={CORALLO} {...tratto} />
      <rect x="3.5" y="17.5" width="11" height="11" rx="5.5" fill={GIALLO} {...tratto} />
      <path d="M22.5 17.5 28.5 28.5h-12z" fill={VIOLA} {...tratto} />
    </>
  ),

  /* Una persona e quello che dice: la ricerca con gli utenti. */
  "ricerca-utente": (
    <>
      <path d="M3 28c0-4.8 3.6-8.5 8-8.5s8 3.7 8 8.5z" fill={BLU} {...tratto} />
      <circle cx="11" cy="12" r="4.6" fill={CORALLO} {...tratto} />
      <path d="M19 3.5h7.5a3 3 0 0 1 3 3v3.5a3 3 0 0 1-3 3h-3.5l-3.2 2.6v-2.6a3 3 0 0 1-2.3-2.9V6.5a3 3 0 0 1 1.5-3" fill={CREMA} {...tratto} />
      <circle cx="21" cy="8.3" r="0.95" fill={O} />
      <circle cx="23.6" cy="8.3" r="0.95" fill={O} />
      <circle cx="26.2" cy="8.3" r="0.95" fill={O} />
    </>
  ),

  /* La figura dell'accesso universale. */
  accessibilita: (
    <>
      <circle cx="16" cy="16" r="12.5" fill={BLU} {...tratto} />
      <circle cx="16" cy="9.4" r="2.2" fill={BIANCO} />
      <path d="M9.5 13.4 16 14.8l6.5-1.4M16 14.8v4.6l-3.2 5.2M16 19.4l3.2 5.2" fill="none" stroke={BIANCO} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),

  /* Barre che crescono: metriche ed esperimenti. */
  "metriche-esperimenti": (
    <>
      <rect x="7" y="17" width="5" height="9" rx="1.2" fill={VIOLA} {...tratto} />
      <rect x="14" y="11.5" width="5" height="14.5" rx="1.2" fill={BLU} {...tratto} />
      <rect x="21" y="6" width="5" height="20" rx="1.2" fill={VERDE} {...tratto} />
      <path d="M3.5 3.5v24h25" fill="none" {...tratto} />
    </>
  ),

  /* Il bersaglio colpito: una strategia è una scelta di dove mirare. */
  "strategia-prodotto": (
    <>
      <circle cx="14" cy="18" r="11" fill={CORALLO} {...tratto} />
      <circle cx="14" cy="18" r="7" fill={BIANCO} {...tratto} />
      <circle cx="14" cy="18" r="3" fill={CORALLO} {...tratto} />
      <path d="M14 18 26.5 5.5" fill="none" {...tratto} strokeWidth={2} />
      <path d="M23.5 3.5v5h5l-2-3z" fill={GIALLO} {...tratto} />
    </>
  ),

  /* Due fumetti che si rispondono: critique e confronto. */
  "influenza-e-critique": (
    <>
      <path d="M6.5 4h11a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1-3.5 3.5H10l-4 3.2V15a3.5 3.5 0 0 1-3-3.5v-4A3.5 3.5 0 0 1 6.5 4z" fill={VIOLA} {...tratto} />
      <path d="M25.5 13h-11a3.5 3.5 0 0 0-3.5 3.5v4a3.5 3.5 0 0 0 3.5 3.5H22l4 3.2V24a3.5 3.5 0 0 0 3-3.5v-4a3.5 3.5 0 0 0-3.5-3.5z" fill={GIALLO} {...tratto} />
      <path d="M15.5 18h9M15.5 21h6" fill="none" {...tratto} />
    </>
  ),

  /* Tre persone: far crescere un'organizzazione di design. */
  "scalare-il-design": (
    <>
      <path d="M1.8 26c0-3.6 2.4-6.2 5.2-6.2s5.2 2.6 5.2 6.2z" fill={CORALLO} {...tratto} />
      <path d="M19.8 26c0-3.6 2.4-6.2 5.2-6.2s5.2 2.6 5.2 6.2z" fill={VERDE} {...tratto} />
      <circle cx="7" cy="14.5" r="3.2" fill={CREMA} {...tratto} />
      <circle cx="25" cy="14.5" r="3.2" fill={CREMA} {...tratto} />
      <path d="M8.5 28c0-5 3.4-8.6 7.5-8.6s7.5 3.6 7.5 8.6z" fill={BLU} {...tratto} />
      <circle cx="16" cy="11" r="4.3" fill={GIALLO} {...tratto} />
    </>
  ),

  /* Strati uno sull'altro: la piattaforma e chi ci costruisce sopra. */
  "piattaforma-e-migrazioni": (
    <>
      <path d="M16 18.5 29 24 16 29.5 3 24z" fill={AZZURRO} {...tratto} />
      <path d="M16 11 29 16.5 16 22 3 16.5z" fill={VIOLA} {...tratto} />
      <path d="M16 3.5 29 9 16 14.5 3 9z" fill={BLU} {...tratto} />
    </>
  ),

  /* Uno scudo con la scintilla: l'AI progettata con delle garanzie. */
  "etica-e-ai": (
    <>
      <path d="M16 3.2 27 7.3v7.9c0 6.3-4.5 10.9-11 13.4C9.5 26.1 5 21.5 5 15.2V7.3z" fill={VERDE} {...tratto} />
      <path d="M16 9.5l1.7 4.1 4.1 1.7-4.1 1.7-1.7 4.1-1.7-4.1-4.1-1.7 4.1-1.7z" fill={GIALLO} {...tratto} strokeWidth={1.3} />
    </>
  ),
};

const PREDEFINITO: ReactNode = (
  <>
    <circle cx="16" cy="16" r="11" fill={AZZURRO} {...tratto} />
    <path d="M16 11v6" fill="none" {...tratto} strokeWidth={2.4} />
    <circle cx="16" cy="21" r="1.3" fill={O} />
  </>
);

export function ModuloIcon({
  moduleId,
  className,
}: {
  moduleId: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      {DISEGNI[moduleId] ?? PREDEFINITO}
    </svg>
  );
}
