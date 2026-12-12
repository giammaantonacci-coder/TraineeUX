/**
 * I video che spiegano le risposte, per chi preferisce guardare a leggere.
 *
 * Sono tutti del canale di Nielsen Norman Group: brevi (due-sei minuti),
 * tenuti da ricercatori, e citati dalle stesse fonti scritte accanto. Ogni
 * video è stato controllato uno per uno — titolo e canale da YouTube, durata
 * dalla pagina di NN/g — e collegato solo dove spiega proprio il punto della
 * domanda. Dove un video così non c'è, non se ne mette uno che parla d'altro.
 *
 * L'anteprima sta in public/video/<id>.jpg, scaricata una volta: il browser
 * di chi legge non contatta YouTube finché non tocca il video, come promette
 * l'informativa. Il video si apre fuori dall'app.
 *
 * Le chiavi seguono le fonti: "esercizio/domanda" per i quiz, "esercizio"
 * per un esercizio intero. Il controllo dei contenuti verifica che ogni
 * chiave esista e che ogni anteprima sia nel repository.
 */

export interface Video {
  /** l'identificativo YouTube, undici caratteri */
  id: string;
  titolo: string;
  /** durata arrotondata, come la dichiara NN/g */
  minuti?: number;
}

const v = (id: string, titolo: string, minuti?: number): Video => ({ id, titolo, minuti });

const FITTS = v("M-9FbUJk6tI", "Fitts's Law", 2);
const PREVENZIONE = v("imS9s1DUY-I", "Usability Heuristic 5: Error Prevention", 3);
const SETTE = v("BNCAMHTmNuQ", "The Magical Number 7 and UX", 4);
const PICCO_FINE = v("AxsiQhl4t_I", "Peak–End Rule: Use to Your Advantage", 3);
const TESLER = v("mOaAFBlfTdg", "Tesler's Law: Shift Complexity to Simplify UX", 3);
const GRAVITA = v("iyWWe_tZeEY", "Prioritize UX Findings by Severity", 3);
const VALUTAZIONE = v("6Bw0n6Jvwxk", "Heuristic Evaluation of User Interfaces", 3);
const JAKOB = v("wzb4mK9DiHM", "Jakob's Law of Internet User Experience", 2);
const TREE_TEST = v("P0WDO76300Q", "Tree Testing to Evaluate Information Architecture Categories", 3);
const CARD_SORT = v("B0IT9gJWpnw", "Card Sorting: Why & When", 3);
const CARD_SORT_TIPI = v("0tNPT6X9Lhc", "Open vs. Closed Card Sorting", 3);
const MONDO_REALE = v("0TAt9Pln51g", "Usability Heuristic 2: Match Between the System and the Real World", 3);
const TEMPI = v("rDOVYO5aMSg", "The 3 Response Time Limits in Interaction Design", 4);
const MESSAGGI_ERRORE = v("vx_YTT3PL8Y", "Error Messages: 4 Guidelines for Effective Communication");
const STATI_VUOTI = v("MUh3xyvEWDE", "Empty States in Application Design: 3 Guidelines", 3);
const RECUPERO_ERRORI = v("cCun-ReLTFI", "Usability Heuristic 9: Help Users Recognize, Diagnose and Recover from Errors", 2);
const INTERRUTTORI = v("EoEeRWHJ8xs", "Checkboxes vs. Switches in Forms", 3);
const RUBRICA_ERRORI = v("ulA4Mbm6cJs", "Check Error-Message Quality with a Scoring Rubric", 4);
const DESIGN_SYSTEM = v("3TpiNrZlzt4", "Design Systems and Their Benefits", 3);
const DS_STYLE_GUIDE = v("5BgKwkpJQdE", "Design Systems vs. Style Guides", 2);
const NON_ASCOLTARE = v("OARVjXqBI2A", "Don't Listen to the Customers", 3);
const THINK_ALOUD = v("tXJqAYDbRzI", "Help Users Think Aloud", 4);
const SIGNIFICATIVITA = v("u_gMHVmuzWM", "Statistical Significance in UX", 3);
const NON_SIGNIFICATIVO = v("QkY8bM5bAOA", "Handling Insignificance in UX Data", 5);
const INTERVISTE = v("yBYd5USasXg", "Five User Interview Mistakes to Avoid", 6);
const ACCESSIBILITA_VISIVA = v("-AaoUq9Pg1I", "Visual Treatments that Improve Accessibility", 3);
const TASTIERA = v("zhdHP9beK1U", "Test Keyboard Accessibility On Your Website", 5);
const ENGAGEMENT = v("GqrAZ5vy28M", "Engagement Metrics in UX", 4);
const AB_DIRUPO = v("TYrWpZdcujU", "Don't A/B Test Yourself Off a Cliff", 4);
const OBIETTIVI_KPI = v("e6C_N1uwa58", "UX Goals vs. OKRs vs. KPIs", 2);
const JTBD = v("IanZkc-i2J4", "Jobs-to-Be-Done vs. Personas", 3);
const ROADMAP = v("ighgmKLkRGw", "UX Roadmaps 101", 4);
const FEEDBACK_INUTILE = v("DX4-5YT1XBs", "Responding to Unhelpful Design Feedback", 2);
const FEEDBACK_UTILE = v("YFCistZV8wY", "How to Get Helpful Feedback on UX Work", 4);
const ODIANO_CAMBIARE = v("Y4xx6P9-4-Y", "Users Hate Change", 3);
const MIGLIORARE_SENZA_PERDERE = v("yg4mogouekc", "Making Design Improvements vs. Upsetting Established Users", 3);
const DARK_PATTERN = v("82kdzHBzJVQ", "What Makes a Dark UI Pattern?", 3);
const NON_INGANNARE = v("2aZ8f-tRVIU", "Don't Trick Users: 2 Ways to Avoid Deceptive Design Patterns", 4);
const AI_LITERACY = v("73dqaOS5Bio", "AI Literacy", 5);

const VIDEO: Record<string, Video[]> = {
  /* Intermedio: euristiche e leggi UX */
  "euristiche-quiz/q1": [FITTS, PREVENZIONE],
  "euristiche-quiz/q2": [SETTE],
  "euristiche-quiz/q3": [PICCO_FINE],
  "euristiche-quiz/q4": [TESLER],
  "euristiche-quiz/q5": [GRAVITA],
  "euristiche-critique-checkout": [VALUTAZIONE],
  "euristiche-scenario-convenzione": [JAKOB],

  /* Intermedio: architettura informativa */
  "ia-quiz/q1": [TREE_TEST, CARD_SORT],
  "ia-quiz/q2": [TREE_TEST],
  "ia-quiz/q3": [MONDO_REALE],
  "ia-brief-ristrutturazione": [CARD_SORT_TIPI, TREE_TEST],

  /* Intermedio: stati, errori e microcopy */
  "stati-quiz/q1": [TEMPI],
  "stati-quiz/q2": [MESSAGGI_ERRORE],
  "stati-quiz/q3": [STATI_VUOTI],
  "stati-quiz/q4": [PREVENZIONE],
  "stati-quiz/q5": [RECUPERO_ERRORI],
  "stati-critique-notifiche": [INTERRUTTORI],
  "stati-brief-errore": [RUBRICA_ERRORI, MESSAGGI_ERRORE],

  /* Avanzato: design system */
  "ds-quiz/q4": [DESIGN_SYSTEM],
  "ds-critique-pricing": [DS_STYLE_GUIDE],
  "ds-scenario-adozione": [DESIGN_SYSTEM],

  /* Avanzato: ricerca */
  "ricerca-quiz/q1": [NON_ASCOLTARE],
  "ricerca-quiz/q2": [THINK_ALOUD],
  "ricerca-quiz/q4": [SIGNIFICATIVITA],
  "ricerca-scenario-risultati": [NON_SIGNIFICATIVO],
  "ricerca-brief-piano": [INTERVISTE],

  /* Avanzato: accessibilità */
  "a11y-quiz/q1": [ACCESSIBILITA_VISIVA],
  "a11y-quiz/q2": [TASTIERA],
  "a11y-quiz/q5": [TASTIERA],
  "a11y-critique-checkout": [ACCESSIBILITA_VISIVA],

  /* Senior: metriche ed esperimenti */
  "metriche-quiz/q2": [SIGNIFICATIVITA],
  "metriche-quiz/q5": [ENGAGEMENT],
  "metriche-scenario-guardrail": [AB_DIRUPO],
  "metriche-brief-piano": [OBIETTIVI_KPI],

  /* Senior: strategia di prodotto */
  "strategia-quiz/q3": [JTBD],
  "strategia-scenario-roadmap": [ROADMAP],
  "strategia-brief-riformulazione": [JTBD],

  /* Senior: influenza e critique */
  "influenza-quiz/q3": [FEEDBACK_INUTILE],
  "influenza-quiz/q5": [FEEDBACK_UTILE],
  "influenza-brief-critique": [FEEDBACK_UTILE],

  /* Lead: piattaforma e migrazioni */
  "piattaforma-quiz/q3": [ODIANO_CAMBIARE, MIGLIORARE_SENZA_PERDERE],
  "piattaforma-brief-redesign": [ODIANO_CAMBIARE],

  /* Expert: etica e AI */
  "etica-quiz/q1": [DARK_PATTERN],
  "etica-quiz/q2": [AI_LITERACY],
  "etica-quiz/q4": [NON_INGANNARE],
  "etica-critique-assistant": [AI_LITERACY],
};

/** I video di una domanda ("esercizio/domanda") o di un esercizio intero. */
export function videoDi(chiave: string): Video[] | undefined {
  return VIDEO[chiave];
}

/** Tutte le chiavi, per il controllo che non ce ne siano di orfane. */
export const CHIAVI_VIDEO = Object.keys(VIDEO);

/** Tutti i video, senza doppioni: il controllo cerca un'anteprima per ognuno. */
export const TUTTI_I_VIDEO = [...new Map(Object.values(VIDEO).flat().map((x) => [x.id, x])).values()];

export function urlVideo(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}
