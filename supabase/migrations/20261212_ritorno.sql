-- Funzioni per far tornare le persone: domanda del giorno, ripasso, leghe
-- settimanali, salvataggio della serie, certificati, obiettivo personale.
-- E una stretta di sicurezza: con le leghe fra sconosciuti e i certificati,
-- XP e progressi non possono più essere scritti direttamente dal browser.

/* ------------------------------------------------------------------ */
/* Profilo                                                             */
/* ------------------------------------------------------------------ */

alter table public.profiles
  -- Giorni saltati che la serie può assorbire. Se ne guadagna uno ogni sette
  -- giorni di fila, fino a due. Si parte con uno, così si scopre che esiste.
  add column if not exists salvataggi smallint not null default 1
    check (salvataggi between 0 and 2),
  -- Cosa vuole ottenere: riordina i consigli della Home.
  add column if not exists obiettivo text
    check (obiettivo in ('basi', 'senior', 'lead', 'colloquio', 'etica')),
  -- Partecipa alle leghe settimanali. Chi esce non compare nelle classifiche
  -- degli altri.
  add column if not exists in_lega boolean not null default true;

/* ------------------------------------------------------------------ */
/* Le risposte singole: domanda del giorno e ripasso                   */
/* ------------------------------------------------------------------ */

create table if not exists public.risposte_domande (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- "esercizio/domanda", come le chiavi delle fonti
  chiave text not null check (char_length(chiave) <= 100),
  giusta boolean not null,
  fonte text not null check (fonte in ('giorno', 'ripasso')),
  -- il giorno italiano della risposta
  giorno date not null,
  xp smallint not null default 0 check (xp between 0 and 20),
  created_at timestamptz not null default now()
);

create unique index if not exists risposte_domande_una_al_giorno
  on public.risposte_domande (user_id, giorno) where fonte = 'giorno';
create index if not exists risposte_domande_utente
  on public.risposte_domande (user_id, created_at desc);

alter table public.risposte_domande enable row level security;
drop policy if exists "risposte proprie in lettura" on public.risposte_domande;
create policy "risposte proprie in lettura" on public.risposte_domande
  for select using ((select auth.uid()) = user_id);

/* ------------------------------------------------------------------ */
/* Leghe                                                               */
/* ------------------------------------------------------------------ */

-- Una riga per persona per settimana. Si entra alla prima attività della
-- settimana; la divisione dipende da come è andata la settimana prima.
create table if not exists public.leghe (
  settimana date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  divisione smallint not null check (divisione between 0 and 4),
  gruppo integer not null,
  primary key (settimana, user_id)
);
create index if not exists leghe_gruppo on public.leghe (settimana, divisione, gruppo);
-- Nessuna policy: si legge solo attraverso lega_corrente().
alter table public.leghe enable row level security;

/* ------------------------------------------------------------------ */
/* Certificati                                                         */
/* ------------------------------------------------------------------ */

create table if not exists public.certificati (
  id text primary key default substr(md5(gen_random_uuid()::text), 1, 12),
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id text not null,
  -- il nome al momento del rilascio: un certificato non cambia dopo
  nome text not null,
  rilasciato_at timestamptz not null default now(),
  unique (user_id, module_id)
);
alter table public.certificati enable row level security;
drop policy if exists "certificati propri in lettura" on public.certificati;
create policy "certificati propri in lettura" on public.certificati
  for select using ((select auth.uid()) = user_id);

/* ------------------------------------------------------------------ */
/* Funzioni interne                                                    */
/* ------------------------------------------------------------------ */

-- XP guadagnati in un intervallo di giorni italiani, esercizi più risposte.
create or replace function public.xp_tra(p_user uuid, p_da date, p_a date)
returns integer
language sql stable security definer
set search_path = public
as $$
  select (
    coalesce((select sum(a.xp_awarded) from attempts a
              where a.user_id = p_user
                and a.created_at >= (p_da::timestamp at time zone 'Europe/Rome')
                and a.created_at <  (p_a::timestamp at time zone 'Europe/Rome')), 0)
  + coalesce((select sum(r.xp) from risposte_domande r
              where r.user_id = p_user
                and r.created_at >= (p_da::timestamp at time zone 'Europe/Rome')
                and r.created_at <  (p_a::timestamp at time zone 'Europe/Rome')), 0)
  )::int;
$$;

-- Nome mostrato agli sconosciuti delle leghe: nome e iniziale del cognome.
create or replace function public.nome_pubblico(p_nome text)
returns text
language sql immutable
set search_path = public
as $$
  select case
    when p_nome is null or btrim(p_nome) = '' then 'Designer'
    else split_part(btrim(p_nome), ' ', 1)
         || coalesce(' ' || nullif(upper(left(split_part(btrim(p_nome), ' ', 2), 1)), '') || '.', '')
  end;
$$;

-- Iscrive alla lega della settimana, se non è già dentro.
create or replace function public.entra_in_lega(p_user uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_sett date := date_trunc('week', now() at time zone 'Europe/Rome')::date;
  v_prec leghe%rowtype;
  v_div int := 0;
  v_pos int;
  v_tot int;
  v_xp int;
  v_gruppo int;
begin
  if exists (select 1 from leghe where settimana = v_sett and user_id = p_user) then
    return;
  end if;
  if not coalesce((select in_lega from profiles where id = p_user), true) then
    return;
  end if;

  select * into v_prec from leghe
   where user_id = p_user and settimana < v_sett
   order by settimana desc limit 1;

  if found then
    v_div := v_prec.divisione;
    -- Si sale o si scende solo se la settimana prima c'era: chi torna dopo
    -- una pausa riparte dalla divisione in cui era.
    if v_prec.settimana = v_sett - 7 then
      with g as (
        select l.user_id, xp_tra(l.user_id, l.settimana, l.settimana + 7) as xp
          from leghe l
         where l.settimana = v_prec.settimana
           and l.divisione = v_prec.divisione
           and l.gruppo = v_prec.gruppo
      ), r as (
        select user_id, xp, rank() over (order by xp desc) as pos, count(*) over () as tot from g
      )
      select pos, tot, xp into v_pos, v_tot, v_xp from r where user_id = p_user;

      if v_tot >= 3 and v_pos <= 3 and v_xp > 0 then
        v_div := least(v_div + 1, 4);
      elsif v_tot >= 6 and v_pos > v_tot - 3 then
        v_div := greatest(v_div - 1, 0);
      end if;
    end if;
  end if;

  -- Gruppi da venti al massimo.
  select l.gruppo into v_gruppo
    from leghe l
   where l.settimana = v_sett and l.divisione = v_div
   group by l.gruppo
  having count(*) < 20
   order by l.gruppo
   limit 1;
  if v_gruppo is null then
    select coalesce(max(gruppo), 0) + 1 into v_gruppo
      from leghe where settimana = v_sett and divisione = v_div;
  end if;

  insert into leghe (settimana, user_id, divisione, gruppo)
  values (v_sett, p_user, v_div, v_gruppo)
  on conflict do nothing;
end;
$$;

-- Ogni attività (esercizio, domanda del giorno, ripasso) passa di qui:
-- XP, serie con i salvataggi, lega.
create or replace function public.segna_attivita(p_user uuid, p_xp integer)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_oggi date := (now() at time zone 'Europe/Rome')::date;
  v_prof profiles%rowtype;
  v_serie int;
  v_salv int;
  v_buco int;
  v_usati int := 0;
begin
  insert into profiles (id) values (p_user) on conflict (id) do nothing;
  select * into v_prof from profiles where id = p_user for update;

  v_serie := coalesce(v_prof.streak_count, 0);
  v_salv := coalesce(v_prof.salvataggi, 0);

  if v_prof.last_active_date is null then
    v_serie := 1;
  elsif v_prof.last_active_date >= v_oggi then
    v_serie := greatest(v_serie, 1);
  else
    v_buco := v_oggi - v_prof.last_active_date - 1;  -- giorni saltati
    if v_buco = 0 then
      v_serie := v_serie + 1;
    elsif v_buco <= v_salv then
      -- I salvataggi coprono i giorni saltati: la serie continua.
      v_usati := v_buco;
      v_salv := v_salv - v_buco;
      v_serie := v_serie + 1;
    else
      v_serie := 1;
    end if;
    if v_serie % 7 = 0 then
      v_salv := least(v_salv + 1, 2);
    end if;
  end if;

  update profiles
     set xp = xp + greatest(p_xp, 0),
         streak_count = v_serie,
         longest_streak = greatest(coalesce(longest_streak, 0), v_serie),
         last_active_date = greatest(coalesce(last_active_date, v_oggi), v_oggi),
         salvataggi = v_salv
   where id = p_user
   returning * into v_prof;

  perform entra_in_lega(p_user);

  return jsonb_build_object(
    'total_xp', v_prof.xp,
    'streak', v_prof.streak_count,
    'longest_streak', v_prof.longest_streak,
    'salvataggi', v_prof.salvataggi,
    'salvataggi_usati', v_usati
  );
end;
$$;

revoke execute on function public.xp_tra(uuid, date, date) from public, anon, authenticated;
revoke execute on function public.entra_in_lega(uuid) from public, anon, authenticated;
revoke execute on function public.segna_attivita(uuid, integer) from public, anon, authenticated;

/* ------------------------------------------------------------------ */
/* Consegna di un esercizio                                            */
/* ------------------------------------------------------------------ */

-- Stessa firma di prima, così l'app in produzione continua a funzionare.
-- Ora gira con i permessi del proprietario: tentativi e progressi non si
-- scrivono più dal browser, e gli XP hanno un tetto (il massimo possibile è
-- un brief a livello expert: 110 × 2,3 = 253).
create or replace function public.record_attempt(
  p_module_id text,
  p_exercise_id text,
  p_exercise_type text,
  p_score integer,
  p_max_score integer,
  p_xp integer,
  p_module_exercise_count integer,
  p_duration_seconds integer default null,
  p_answer jsonb default null
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pct integer;
  v_xp integer := least(greatest(coalesce(p_xp, 0), 0), 253);
  v_distinct integer;
  v_completed_at timestamptz;
  v_prima_completato timestamptz;
  v_attivita jsonb;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;
  if p_exercise_type not in ('quiz', 'critique', 'scenario', 'brief')
     or p_max_score is null or p_max_score <= 0 or p_max_score > 100
     or p_score is null or p_score < 0 or p_score > p_max_score then
    raise exception 'tentativo non valido';
  end if;

  v_pct := round((p_score::numeric / p_max_score::numeric) * 100)::int;

  -- Rifare lo stesso esercizio resta possibile quante volte si vuole, ma
  -- dalla quarta volta nello stesso giorno non frutta XP: in una lega fra
  -- sconosciuti, ripetere a memoria un quiz già risolto sarebbe la scorciatoia.
  if (select count(*) from attempts
       where user_id = v_user and module_id = p_module_id and exercise_id = p_exercise_id
         and created_at >= ((now() at time zone 'Europe/Rome')::date::timestamp at time zone 'Europe/Rome')) >= 3 then
    v_xp := 0;
  end if;

  select completed_at into v_prima_completato
    from module_progress where user_id = v_user and module_id = p_module_id;

  insert into attempts (user_id, module_id, exercise_id, exercise_type, score, max_score, xp_awarded, duration_seconds, answer)
  values (v_user, p_module_id, p_exercise_id, p_exercise_type, p_score, p_max_score, v_xp, p_duration_seconds, p_answer);

  select count(distinct exercise_id) into v_distinct
    from attempts where user_id = v_user and module_id = p_module_id;

  v_attivita := segna_attivita(v_user, v_xp);

  v_completed_at := case
    when p_module_exercise_count > 0 and v_distinct >= p_module_exercise_count then now()
    else null end;

  insert into module_progress (user_id, module_id, exercises_completed, best_score_pct, last_score_pct, completed_at, updated_at)
  values (v_user, p_module_id, v_distinct, v_pct, v_pct, v_completed_at, now())
  on conflict (user_id, module_id) do update
    set exercises_completed = excluded.exercises_completed,
        best_score_pct = greatest(module_progress.best_score_pct, excluded.best_score_pct),
        last_score_pct = excluded.last_score_pct,
        completed_at = coalesce(module_progress.completed_at, excluded.completed_at),
        updated_at = now();

  return v_attivita || jsonb_build_object(
    'score_pct', v_pct,
    'xp_awarded', v_xp,
    'module_exercises_completed', v_distinct,
    'module_completed', (v_prima_completato is not null or v_completed_at is not null),
    'module_just_completed', (v_prima_completato is null and v_completed_at is not null)
  );
end;
$$;

/* ------------------------------------------------------------------ */
/* Domanda del giorno e ripasso                                        */
/* ------------------------------------------------------------------ */

-- La correzione la fa il server dell'app, che conosce le soluzioni; qui si
-- registra, con tetti sugli XP: 10 per risposta, e il ripasso non dà più di
-- 30 XP al giorno.
create or replace function public.registra_risposta(
  p_chiave text,
  p_giusta boolean,
  p_fonte text,
  p_xp integer
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_oggi date := (now() at time zone 'Europe/Rome')::date;
  v_xp int := least(greatest(coalesce(p_xp, 0), 0), 10);
  v_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;
  if p_fonte not in ('giorno', 'ripasso') then
    raise exception 'fonte non valida';
  end if;

  if p_fonte = 'ripasso' and coalesce((
       select sum(xp) from risposte_domande
        where user_id = v_user and fonte = 'ripasso' and giorno = v_oggi), 0) >= 30 then
    v_xp := 0;
  end if;

  insert into risposte_domande (user_id, chiave, giusta, fonte, giorno, xp)
  values (v_user, p_chiave, p_giusta, p_fonte, v_oggi, v_xp)
  on conflict (user_id, giorno) where fonte = 'giorno' do nothing
  returning id into v_id;

  if v_id is null then
    return jsonb_build_object('gia_risposto', true);
  end if;

  return segna_attivita(v_user, v_xp) || jsonb_build_object('xp_awarded', v_xp);
end;
$$;

/* ------------------------------------------------------------------ */
/* Lega della settimana, per chi guarda                                */
/* ------------------------------------------------------------------ */

create or replace function public.lega_corrente()
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_sett date := date_trunc('week', now() at time zone 'Europe/Rome')::date;
  v_io leghe%rowtype;
  v_ultima smallint;
begin
  if v_user is null then
    return null;
  end if;
  if not coalesce((select in_lega from profiles where id = v_user), true) then
    return jsonb_build_object('esclusa', true);
  end if;

  select * into v_io from leghe where settimana = v_sett and user_id = v_user;
  if not found then
    select divisione into v_ultima from leghe where user_id = v_user order by settimana desc limit 1;
    return jsonb_build_object('iscritta', false, 'divisione', coalesce(v_ultima, 0), 'settimana', v_sett);
  end if;

  return jsonb_build_object(
    'iscritta', true,
    'settimana', v_sett,
    'divisione', v_io.divisione,
    'righe', coalesce((
      select jsonb_agg(r order by r.posizione, r.nome)
        from (
          select nome_pubblico(p.display_name) as nome,
                 l.user_id = v_user as sono_io,
                 xp_tra(l.user_id, v_sett, v_sett + 7) as xp,
                 rank() over (order by xp_tra(l.user_id, v_sett, v_sett + 7) desc) as posizione
            from leghe l
            join profiles p on p.id = l.user_id
           where l.settimana = v_sett
             and l.divisione = v_io.divisione
             and l.gruppo = v_io.gruppo
             and coalesce(p.in_lega, true)
        ) r
    ), '[]'::jsonb)
  );
end;
$$;

/* ------------------------------------------------------------------ */
/* Certificati                                                         */
/* ------------------------------------------------------------------ */

-- Si rilascia solo a padronanza: ogni esercizio del modulo fatto almeno una
-- volta col 70% o più. Il numero di esercizi lo passa l'app, ma non meno di
-- tre, che è quanti ne ha ogni modulo.
create or replace function public.rilascia_certificato(p_module_id text, p_esercizi integer)
returns text
language plpgsql security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_ok int;
  v_id text;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;

  select id into v_id from certificati where user_id = v_user and module_id = p_module_id;
  if v_id is not null then
    return v_id;
  end if;

  select count(*) into v_ok from (
    select exercise_id from attempts
     where user_id = v_user and module_id = p_module_id
     group by exercise_id
    having max(score::numeric / nullif(max_score, 0)) >= 0.7
  ) t;

  if v_ok < greatest(coalesce(p_esercizi, 0), 3) then
    return null;
  end if;

  insert into certificati (user_id, module_id, nome)
  values (v_user, p_module_id,
          coalesce(nullif(btrim((select display_name from profiles where id = v_user)), ''), 'Designer'))
  returning id into v_id;
  return v_id;
end;
$$;

-- Lettura pubblica di un certificato, per chi riceve il link: solo nome,
-- modulo e data.
create or replace function public.certificato_pubblico(p_id text)
returns table (nome text, module_id text, rilasciato_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select c.nome, c.module_id, c.rilasciato_at from certificati c where c.id = p_id;
$$;

/* ------------------------------------------------------------------ */
/* Classifica degli amici: contano anche le risposte                   */
/* ------------------------------------------------------------------ */

create or replace function public.amici_panoramica()
returns table (utente uuid, sono_io boolean, nome text, xp integer, xp_settimana integer, serie integer, moduli jsonb)
language sql stable security definer
set search_path = public
as $$
  with io as (
    select auth.uid() as id
  ),
  cerchia as (
    select id, true as sono_io from io where id is not null
    union all
    select f.friend_id, false from friendships f where f.user_id = (select id from io)
  ),
  inizio as (
    select date_trunc('week', now() at time zone 'Europe/Rome')::date as d
  )
  select
    c.id,
    c.sono_io,
    p.display_name,
    p.xp,
    xp_tra(c.id, (select d from inizio), (select d from inizio) + 7),
    p.streak_count,
    coalesce((
      select jsonb_agg(jsonb_build_object('m', mp.module_id, 'p', mp.best_score_pct))
      from module_progress mp where mp.user_id = c.id
    ), '[]'::jsonb)
  from cerchia c
  join profiles p on p.id = c.id;
$$;

/* ------------------------------------------------------------------ */
/* Permessi                                                            */
/* ------------------------------------------------------------------ */

revoke execute on function public.record_attempt(text, text, text, integer, integer, integer, integer, integer, jsonb) from public, anon;
grant execute on function public.record_attempt(text, text, text, integer, integer, integer, integer, integer, jsonb) to authenticated;
revoke execute on function public.registra_risposta(text, boolean, text, integer) from public, anon;
grant execute on function public.registra_risposta(text, boolean, text, integer) to authenticated;
revoke execute on function public.lega_corrente() from public, anon;
grant execute on function public.lega_corrente() to authenticated;
revoke execute on function public.rilascia_certificato(text, integer) from public, anon;
grant execute on function public.rilascia_certificato(text, integer) to authenticated;
-- Il certificato si apre anche senza account: è fatto per essere condiviso.
grant execute on function public.certificato_pubblico(text) to anon, authenticated;

-- Le scritture dirette dal browser si chiudono: passano tutte dalle funzioni
-- qui sopra. Del profilo resta modificabile solo ciò che è una preferenza.
revoke insert, update on public.profiles from anon, authenticated;
grant update (obiettivo, in_lega) on public.profiles to authenticated;
revoke insert, update, delete on public.attempts from anon, authenticated;
revoke insert, update, delete on public.module_progress from anon, authenticated;
revoke insert, update, delete on public.risposte_domande from anon, authenticated;
revoke all on public.leghe from anon, authenticated;
revoke insert, update, delete on public.certificati from anon, authenticated;
