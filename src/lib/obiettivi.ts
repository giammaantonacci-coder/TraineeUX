/**
 * Gli obiettivi che si possono scegliere, e i moduli che ognuno mette davanti.
 *
 * Non cambiano il percorso, che resta tutto aperto: cambiano l'ordine dei
 * consigli in Home. Chi si allena per un colloquio fra tre settimane non deve
 * passare dalla piattaforma di design prima di arrivare alla critique.
 *
 * Sta fuori dai file "server-only" perché la stessa lista serve alla scelta
 * nel browser e al controllo nell'azione del server.
 */

export type ObiettivoId = "basi" | "senior" | "lead" | "colloquio" | "etica";

export interface Obiettivo {
  id: ObiettivoId;
  nome: string;
  descrizione: string;
  /** in ordine di priorità */
  moduli: string[];
}

export const OBIETTIVI: Obiettivo[] = [
  {
    id: "basi",
    nome: "Rafforzare le basi",
    descrizione: "Euristiche, navigazione, stati e microcopy: il mestiere di tutti i giorni.",
    moduli: [
      "euristiche-avanzate",
      "stati-e-microcopy",
      "architettura-informativa",
      "accessibilita",
      "design-system",
      "ricerca-utente",
    ],
  },
  {
    id: "senior",
    nome: "Diventare senior",
    descrizione: "Metriche, strategia e il modo di portare gli altri dalla tua parte.",
    moduli: [
      "metriche-esperimenti",
      "strategia-prodotto",
      "influenza-e-critique",
      "ricerca-utente",
      "design-system",
    ],
  },
  {
    id: "lead",
    nome: "Guidare un team",
    descrizione: "Far crescere un gruppo di designer e decidere su piattaforme che durano anni.",
    moduli: [
      "scalare-il-design",
      "piattaforma-e-migrazioni",
      "influenza-e-critique",
      "strategia-prodotto",
    ],
  },
  {
    id: "colloquio",
    nome: "Prepararmi a un colloquio",
    descrizione: "Le domande e le critique che tornano più spesso nei colloqui di product design.",
    moduli: [
      "euristiche-avanzate",
      "influenza-e-critique",
      "metriche-esperimenti",
      "ricerca-utente",
      "stati-e-microcopy",
      "strategia-prodotto",
    ],
  },
  {
    id: "etica",
    nome: "Accessibilità ed etica",
    descrizione: "Interfacce che reggono un audit e che non manipolano chi le usa.",
    moduli: ["accessibilita", "etica-e-ai", "stati-e-microcopy"],
  },
];

export function obiettivo(id: string | null | undefined): Obiettivo | null {
  return OBIETTIVI.find((o) => o.id === id) ?? null;
}
