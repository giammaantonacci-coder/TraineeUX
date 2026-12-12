import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { COOKIE_INVITO, FORMA_CODICE } from "../invito";

/**
 * Il manifest e il service worker sono elencati anche qui, oltre che esclusi
 * dal matcher.
 *
 * Il manifest è la risorsa da cui iOS ricava display e scope dell'app
 * installata: un suo redirect rimanda l'app in Safari senza che nulla
 * nell'interfaccia lo faccia sospettare, ed è già successo.
 *
 * sw.js è lo stesso tipo di risorsa e per un po' è passato di qui protetto. Ha
 * funzionato lo stesso perché il browser lo scarica con i cookie e chi lo
 * registra ha una sessione — ma il controllo di aggiornamento che il browser
 * fa per conto suo, a sessione scaduta, avrebbe ricevuto la pagina di
 * benvenuto al posto del codice. Un service worker che non si aggiorna smette
 * di consegnare le notifiche senza segnalare niente, che è esattamente il
 * guasto da cui veniamo.
 *
 * Privacy e termini sono qui per un motivo diverso: vanno letti prima di
 * iscriversi, quindi da chi un account non ce l'ha ancora, e sia gli store sia
 * la schermata di consenso di Google li vogliono raggiungibili da un indirizzo
 * pubblico.
 *
 * /immagine e' di nuovo il primo caso, ed e' costato un rilascio: le miniature
 * delle news passano da li', ma a scaricarle non e' il browser di chi legge —
 * e' l'ottimizzatore di Vercel, che chiama il nostro server per conto suo e
 * senza cookie. Protetta, quella chiamata riceveva la pagina di benvenuto al
 * posto dei byte dell'immagine, e in pagina compariva il quadratino
 * dell'immagine rotta. Aprirla non espone niente: la rotta accetta solo un
 * elenco chiuso di domini e restituisce solo immagini.
 */
const PUBLIC_PATHS = [
  "/login",
  "/auth",
  "/benvenuto",
  "/privacy",
  "/termini",
  "/immagine",
  "/certificato",
  "/manifest.webmanifest",
  "/sw.js",
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims verifica il token localmente quando il progetto usa chiavi
  // asimmetriche, togliendo una chiamata di rete al server di autenticazione
  // da OGNI navigazione. Con le chiavi simmetriche ricade su una verifica
  // remota, quindi non è mai peggio di getUser.
  let user: { id: string } | null = null;
  // Distinguere "non ha una sessione" da "non sono riuscito a chiederlo" è
  // quello che evita di buttare fuori chi è dentro. Prima erano lo stesso
  // caso, quindi un singolo errore di rete verso Supabase mandava un utente
  // autenticato sulla pagina di accesso a metà navigazione.
  let verificaRiuscita = true;
  try {
    const { data } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (sub) user = { id: sub };
  } catch {
    verificaRiuscita = false;
  }

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Con la verifica fallita si lascia passare invece di rimbalzare: non è un
  // varco, perché la pagina rifà il controllo per conto suo e i dati restano
  // protetti dalle policy dentro Postgres, che il token lo valuta da sé.
  // Qui si decide solo dove mandare qualcuno, e sbagliare verso l'uscita
  // costa più che sbagliare verso l'interno.
  if (!user && !verificaRiuscita && !isPublic) {
    return supabaseResponse;
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/benvenuto";
    url.search = "";
    const risposta = NextResponse.redirect(url);

    // Un invito arriva quasi sempre a qualcuno che l'app non ce l'ha ancora:
    // e' il caso normale, non quello raro. Il codice sopravvive qui, in un
    // cookie, perche' il viaggio da qui al giro di amici passa per la pagina
    // di benvenuto, l'iscrizione, la conferma e il ritorno in home — e a ogni
    // tappa l'indirizzo di partenza si perde. Senza, chi si iscrive per unirsi
    // a un amico si ritrova dentro da solo, senza sapere che gli mancava un
    // passaggio.
    const invito = pathname.startsWith("/amici")
      ? request.nextUrl.searchParams.get("codice")
      : null;
    if (invito && FORMA_CODICE.test(invito)) {
      risposta.cookies.set(COOKIE_INVITO, invito.toUpperCase(), {
        maxAge: 60 * 60 * 24 * 7,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    }
    return risposta;
  }

  if (user && (pathname === "/benvenuto" || pathname === "/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
