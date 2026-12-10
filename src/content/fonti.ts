import type { Fonte } from "@/lib/types";

/**
 * Da dove vengono le risposte.
 *
 * Una correzione che dice solo "questa è giusta" chiede di fidarsi. Con la
 * fonte accanto, chi non è d'accordo può andare a leggere lo studio o il
 * principio e farsi un'opinione sua: è più utile per imparare, e rende le
 * risposte più credibili. Lo hanno chiesto i beta tester, soprattutto per i
 * moduli su organizzazione e scalabilità del design, dove le risposte sono
 * più discutibili.
 *
 * Le fonti stanno qui e non dentro ogni modulo perché sono un'altra cosa dal
 * contenuto: si aggiornano quando un link cambia, e in un posto solo si
 * controllano tutte insieme. Le chiavi sono "esercizio/domanda" per le
 * domande dei quiz, e solo "esercizio" per le fonti di un esercizio intero
 * (critique, scenari, brief). Un controllo nei test verifica che ogni chiave
 * corrisponda a un esercizio vero e che ogni domanda di quiz ne abbia una.
 *
 * Un libro non ha indirizzo: titolo e autore bastano per trovarlo.
 */

const nng = (slug: string, titolo: string): Fonte => ({
  titolo: `Nielsen Norman Group, «${titolo}»`,
  url: `https://www.nngroup.com/articles/${slug}/`,
});

const legge = (slug: string, nome: string): Fonte => ({
  titolo: `Jon Yablonski, Laws of UX: ${nome}`,
  url: `https://lawsofux.com/${slug}/`,
});

const wcag = (slug: string, criterio: string): Fonte => ({
  titolo: `W3C, WCAG 2.2: Understanding ${criterio}`,
  url: `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`,
});

const libro = (titolo: string): Fonte => ({ titolo });

/** Un articolo di cui non siamo sicuri dell'indirizzo esatto: meglio un
 *  titolo da cercare che un link che finisce su una pagina inesistente. */
const daCercare = (titolo: string): Fonte => ({ titolo });

/* ---- Fonti usate in più punti ---- */

const KOHAVI = libro(
  "Ron Kohavi, Diane Tang, Ya Xu, Trustworthy Online Controlled Experiments (Cambridge University Press, 2020)",
);
const HALL = libro("Erika Hall, Just Enough Research (A Book Apart, 2ª ed. 2019)");
const TORRES = {
  titolo: "Teresa Torres, «Opportunity Solution Trees»",
  url: "https://www.producttalk.org/opportunity-solution-trees/",
};
const JTBD = {
  titolo: "Clayton Christensen e altri, «Know Your Customers' Jobs to Be Done» (Harvard Business Review, 2016)",
  url: "https://hbr.org/2016/09/know-your-customers-jobs-to-be-done",
};
const CAGAN = libro("Marty Cagan, Inspired (Wiley, 2ª ed. 2017)");
const DISCUSSING_DESIGN = libro(
  "Adam Connor, Aaron Irizarry, Discussing Design (O'Reilly, 2015)",
);
const MERHOLZ = libro(
  "Peter Merholz, Kristin Skinner, Org Design for Design Orgs (O'Reilly, 2016)",
);
const MARQUET = libro("L. David Marquet, Turn the Ship Around! (Portfolio, 2013)");
const ZHUO = libro("Julie Zhuo, The Making of a Manager (Portfolio, 2019)");
const STAFFENG = { titolo: "Will Larson, StaffEng: i ruoli tecnici oltre il senior", url: "https://staffeng.com/" };
const KHOLMATOVA = libro("Alla Kholmatova, Design Systems (Smashing Magazine, 2017)");
const IA_LIBRO = libro(
  "Louis Rosenfeld, Peter Morville, Jorge Arango, Information Architecture (O'Reilly, 4ª ed. 2015)",
);
const CAMBIAMENTO = daCercare(
  "Aaron Sedley, Hendrik Müller (Google), «Change Aversion: Why Users Hate What You Launched»",
);
const PAIR = { titolo: "Google PAIR, People + AI Guidebook", url: "https://pair.withgoogle.com/guidebook/" };
const HAX = {
  titolo: "Microsoft, Guidelines for Human-AI Interaction",
  url: "https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/",
};
const AI_ACT = {
  titolo: "Regolamento (UE) 2024/1689 sull'intelligenza artificiale (AI Act)",
  url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
};
const DECEPTIVE = { titolo: "Harry Brignull, Deceptive Patterns", url: "https://www.deceptive.design/" };
const EAA = {
  titolo: "Direttiva (UE) 2019/882, European Accessibility Act",
  url: "https://eur-lex.europa.eu/eli/dir/2019/882/oj",
};
const WCAG22 = { titolo: "W3C, Web Content Accessibility Guidelines (WCAG) 2.2", url: "https://www.w3.org/TR/WCAG22/" };
const HEART = libro(
  "Kerry Rodden, Hilary Hutchinson, Xin Fu (Google), «Measuring the User Experience on a Large Scale» (CHI 2010): il framework HEART",
);

const FONTI: Record<string, Fonte[]> = {
  /* ================= Intermedio: euristiche e leggi UX ================= */
  "euristiche-quiz/q1": [legge("fittss-law", "legge di Fitts"), nng("confirmation-dialog", "Confirmation Dialogs Can Prevent User Errors (If Not Overused)")],
  "euristiche-quiz/q2": [
    legge("millers-law", "legge di Miller"),
    daCercare("Nielsen Norman Group, «Short-Term Memory and Web Usability»"),
    nng("tree-testing", "Tree Testing: Fast, Iterative Evaluation of Menu Labels and Categories"),
  ],
  "euristiche-quiz/q3": [
    nng("peak-end-rule", "The Peak–End Rule: How Impressions Become Memories"),
    libro("Donald Redelmeier, Daniel Kahneman, «Patients' memories of painful medical treatments» (Pain, 1996)"),
  ],
  "euristiche-quiz/q4": [legge("teslers-law", "legge di Tesler")],
  "euristiche-quiz/q5": [
    nng("how-to-rate-the-severity-of-usability-problems", "Severity Ratings for Usability Problems"),
    { titolo: "Regolamento (UE) 2016/679 (GDPR), art. 17: diritto alla cancellazione", url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj" },
  ],
  "euristiche-critique-checkout": [
    nng("ten-usability-heuristics", "10 Usability Heuristics for User Interface Design"),
    { titolo: "Baymard Institute, Cart Abandonment Rate Statistics", url: "https://baymard.com/lists/cart-abandonment-rate" },
  ],
  "euristiche-scenario-convenzione": [legge("jakobs-law", "legge di Jakob")],

  /* ================= Intermedio: architettura informativa ================= */
  "ia-quiz/q1": [
    nng("tree-testing", "Tree Testing: Fast, Iterative Evaluation of Menu Labels and Categories"),
    nng("card-sorting-definition", "Card Sorting: Uncover Users' Mental Models"),
  ],
  "ia-quiz/q2": [
    nng("tree-testing", "Tree Testing: Fast, Iterative Evaluation of Menu Labels and Categories"),
    libro("Tom Tullis, Bill Albert, Measuring the User Experience (Morgan Kaufmann, 3ª ed. 2022)"),
  ],
  "ia-quiz/q3": [
    libro("Louis Rosenfeld, Search Analytics for Your Site (Rosenfeld Media, 2011)"),
    nng("ten-usability-heuristics", "10 Usability Heuristics: corrispondenza fra sistema e mondo reale"),
  ],
  "ia-quiz/q4": [nng("filters-vs-facets", "Filters vs. Facets: Definitions")],
  "ia-quiz/q5": [IA_LIBRO],
  "ia-critique-filtri": [nng("filters-vs-facets", "Filters vs. Facets: Definitions"), IA_LIBRO],
  "ia-brief-ristrutturazione": [IA_LIBRO, nng("card-sorting-definition", "Card Sorting: Uncover Users' Mental Models")],

  /* ================= Intermedio: stati, errori e microcopy ================= */
  "stati-quiz/q1": [
    nng("response-times-3-important-limits", "Response Times: The 3 Important Limits"),
    nng("skeleton-screens", "Skeleton Screens 101"),
  ],
  "stati-quiz/q2": [nng("error-message-guidelines", "Error-Message Guidelines")],
  "stati-quiz/q3": [daCercare("Nielsen Norman Group, «Designing Empty States in Complex Applications»")],
  "stati-quiz/q4": [
    nng("confirmation-dialog", "Confirmation Dialogs Can Prevent User Errors (If Not Overused)"),
    libro("Michael J. Metts, Andy Welfle, Writing Is Designing (Rosenfeld Media, 2020)"),
  ],
  "stati-quiz/q5": [nng("error-message-guidelines", "Error-Message Guidelines")],
  "stati-critique-notifiche": [nng("toggle-switch-guidelines", "Toggle-Switch Guidelines")],
  "stati-brief-errore": [
    nng("error-message-guidelines", "Error-Message Guidelines"),
    libro("Michael J. Metts, Andy Welfle, Writing Is Designing (Rosenfeld Media, 2020)"),
  ],

  /* ================= Avanzato: design system ================= */
  "ds-quiz/q1": [
    { titolo: "W3C Design Tokens Community Group, Design Tokens Format", url: "https://tr.designtokens.org/format/" },
  ],
  "ds-quiz/q2": [KHOLMATOVA],
  "ds-quiz/q3": [libro("Martin Fowler, Refactoring (Addison-Wesley, 2ª ed. 2018): la «regola del tre»"), KHOLMATOVA],
  "ds-quiz/q4": [KHOLMATOVA, nng("design-systems-101", "Design Systems 101")],
  "ds-quiz/q5": [{ titolo: "Semantic Versioning 2.0.0: deprecazioni e versioni maggiori", url: "https://semver.org/" }],
  "ds-critique-pricing": [
    { titolo: "Brad Frost, Atomic Design", url: "https://atomicdesign.bradfrost.com/" },
    nng("design-systems-101", "Design Systems 101"),
  ],
  "ds-scenario-adozione": [KHOLMATOVA, nng("design-systems-101", "Design Systems 101")],

  /* ================= Avanzato: ricerca ================= */
  "ricerca-quiz/q1": [
    nng("first-rule-of-usability-dont-listen-to-users", "First Rule of Usability? Don't Listen to Users"),
    libro("Rob Fitzpatrick, The Mom Test (2013)"),
  ],
  "ricerca-quiz/q2": [
    nng("thinking-aloud-the-1-usability-tool", "Thinking Aloud: The #1 Usability Tool"),
    libro("Steve Krug, Rocket Surgery Made Easy (New Riders, 2010)"),
  ],
  "ricerca-quiz/q3": [HALL],
  "ricerca-quiz/q4": [
    { titolo: "Evan Miller, «How Not To Run an A/B Test»", url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html" },
    KOHAVI,
  ],
  "ricerca-quiz/q5": [HALL, TORRES],
  "ricerca-scenario-risultati": [HALL, KOHAVI],
  "ricerca-brief-piano": [HALL, libro("Teresa Torres, Continuous Discovery Habits (Product Talk, 2021)")],

  /* ================= Avanzato: accessibilità ================= */
  "a11y-quiz/q1": [wcag("non-text-contrast", "1.4.11 Non-text Contrast")],
  "a11y-quiz/q2": [wcag("focus-not-obscured-minimum", "2.4.11 Focus Not Obscured (Minimum)")],
  "a11y-quiz/q3": [wcag("name-role-value", "4.1.2 Name, Role, Value")],
  "a11y-quiz/q4": [
    wcag("accessible-authentication-minimum", "3.3.8 Accessible Authentication (Minimum)"),
    wcag("dragging-movements", "2.5.7 Dragging Movements"),
  ],
  "a11y-quiz/q5": [
    {
      titolo: "GOV.UK, «What we found when we tested tools on the world's least-accessible webpage»",
      url: "https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/",
    },
    { titolo: "W3C, Selecting Web Accessibility Evaluation Tools", url: "https://www.w3.org/WAI/test-evaluate/tools/selecting/" },
  ],
  "a11y-critique-checkout": [WCAG22, EAA],
  "a11y-brief-piano": [
    { titolo: "W3C, WCAG-EM: metodo per valutare la conformità", url: "https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/" },
    EAA,
  ],

  /* ================= Senior: metriche ed esperimenti ================= */
  "metriche-quiz/q1": [KOHAVI],
  "metriche-quiz/q2": [{ titolo: "xkcd, «Significant»: il problema dei confronti multipli", url: "https://xkcd.com/882/" }, KOHAVI],
  "metriche-quiz/q3": [KOHAVI],
  "metriche-quiz/q4": [libro("Douglas Hubbard, How to Measure Anything (Wiley, 3ª ed. 2014)")],
  "metriche-quiz/q5": [HEART],
  "metriche-scenario-guardrail": [KOHAVI, HEART],
  "metriche-brief-piano": [HEART, KOHAVI],

  /* ================= Senior: strategia di prodotto ================= */
  "strategia-quiz/q1": [CAGAN],
  "strategia-quiz/q2": [TORRES],
  "strategia-quiz/q3": [JTBD, libro("Bob Moesta, Demand-Side Sales 101 (Lioncrest, 2020)")],
  "strategia-quiz/q4": [PAIR],
  "strategia-quiz/q5": [TORRES, CAGAN],
  "strategia-scenario-roadmap": [CAGAN, TORRES],
  "strategia-brief-riformulazione": [JTBD, TORRES],

  /* ================= Senior: influenza e critique ================= */
  "influenza-quiz/q1": [DISCUSSING_DESIGN],
  "influenza-quiz/q2": [libro("Barbara Minto, The Pyramid Principle (Pearson, 3ª ed. 2009)")],
  "influenza-quiz/q3": [DISCUSSING_DESIGN],
  "influenza-quiz/q4": [
    daCercare("Amazon, Leadership Principles: «Have Backbone; Disagree and Commit»"),
  ],
  "influenza-quiz/q5": [DISCUSSING_DESIGN],
  "influenza-scenario-riunione": [DISCUSSING_DESIGN, libro("Barbara Minto, The Pyramid Principle (Pearson, 3ª ed. 2009)")],
  "influenza-brief-critique": [DISCUSSING_DESIGN],

  /* ================= Lead: scalare un'organizzazione di design ================= */
  "scalare-quiz/q1": [MERHOLZ],
  "scalare-quiz/q2": [MARQUET, ZHUO],
  "scalare-quiz/q3": [MERHOLZ],
  "scalare-quiz/q4": [STAFFENG, libro("Kim Scott, Radical Candor (St. Martin's Press, 2017)")],
  "scalare-quiz/q5": [MARQUET, ZHUO],
  "scalare-scenario-riorg": [MERHOLZ, ZHUO],
  "scalare-brief-livelli": [STAFFENG, MERHOLZ],

  /* ================= Lead: piattaforma e migrazioni ================= */
  "piattaforma-quiz/q1": [JTBD],
  "piattaforma-quiz/q2": [{ titolo: "Will Larson, «Migrations: the sole scalable fix to tech debt»", url: "https://lethain.com/migrations/" }],
  "piattaforma-quiz/q3": [CAMBIAMENTO],
  "piattaforma-quiz/q4": [{ titolo: "Martin Fowler, «Technical Debt»", url: "https://martinfowler.com/bliki/TechnicalDebt.html" }],
  "piattaforma-quiz/q5": [
    { titolo: "Martin Fowler, «Strangler Fig Application»", url: "https://martinfowler.com/bliki/StranglerFigApplication.html" },
    { titolo: "Joel Spolsky, «Things You Should Never Do, Part I»", url: "https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/" },
  ],
  "piattaforma-scenario-migrazione": [
    { titolo: "Will Larson, «Migrations: the sole scalable fix to tech debt»", url: "https://lethain.com/migrations/" },
    CAMBIAMENTO,
  ],
  "piattaforma-brief-redesign": [CAMBIAMENTO, daCercare("Nielsen Norman Group, «Usability for Senior Citizens»")],

  /* ================= Expert: etica e AI ================= */
  "etica-quiz/q1": [
    { titolo: "Direttiva 2005/29/CE sulle pratiche commerciali sleali", url: "https://eur-lex.europa.eu/eli/dir/2005/29/oj" },
    DECEPTIVE,
  ],
  "etica-quiz/q2": [HAX, PAIR],
  "etica-quiz/q3": [
    { titolo: "Solon Barocas, Moritz Hardt, Arvind Narayanan, Fairness and Machine Learning", url: "https://fairmlbook.org/" },
    AI_ACT,
  ],
  "etica-quiz/q4": [
    DECEPTIVE,
    { titolo: "Regolamento (UE) 2022/2065 (Digital Services Act), art. 25", url: "https://eur-lex.europa.eu/eli/reg/2022/2065/oj" },
  ],
  "etica-quiz/q5": [
    { ...AI_ACT, titolo: "AI Act, art. 5: vieta di sfruttare le vulnerabilità delle persone" },
    libro("Batya Friedman, David Hendry, Value Sensitive Design (MIT Press, 2019)"),
  ],
  "etica-critique-assistant": [HAX, PAIR],
  "etica-brief-ai": [
    { ...AI_ACT, titolo: "AI Act, allegato III: i sistemi per l'accesso ai servizi pubblici essenziali sono ad alto rischio" },
    { titolo: "Solon Barocas, Moritz Hardt, Arvind Narayanan, Fairness and Machine Learning", url: "https://fairmlbook.org/" },
  ],
};

/** Le fonti di una domanda ("esercizio/domanda") o di un esercizio intero. */
export function fontiDi(chiave: string): Fonte[] | undefined {
  return FONTI[chiave];
}

/** Tutte le chiavi, per il controllo che non ce ne siano di orfane. */
export const CHIAVI_FONTI = Object.keys(FONTI);
