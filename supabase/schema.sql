-- ============================================================================
-- Santa's Christmas Run • AARBEE Structures — Supabase Backend Schema & RPCs
-- Paste and run this script once in Supabase Dashboard -> SQL Editor.
-- ============================================================================

create table if not exists public.players (
  player_id text primary key,
  nickname text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  session_id text primary key,
  player_id text not null references public.players(player_id) on delete cascade,
  nickname text not null,
  attempt_number integer not null default 1,
  difficulty text not null default 'normal',
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'FAILED', 'COMPLETED')),
  act_reached integer not null default 1,
  boss_defeated boolean not null default false,
  total_time_ms integer,
  xp integer not null default 0,
  gifts_collected integer not null default 0,
  blueprints_collected integer not null default 0,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index if not exists idx_game_sessions_player on public.game_sessions (player_id, started_at desc);

create table if not exists public.leaderboard (
  player_id text primary key references public.players(player_id) on delete cascade,
  session_id text not null,
  nickname text not null,
  difficulty text not null default 'normal',
  first_win_attempts integer not null default 1,
  total_attempts integer not null default 1,
  total_wins integer not null default 1,
  best_time_ms integer not null,
  best_xp integer not null default 0,
  gifts_collected integer not null default 0,
  blueprints_collected integer not null default 0,
  boss_defeated boolean not null default true,
  completed_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_min_runs on public.leaderboard (first_win_attempts asc, best_time_ms asc, best_xp desc);
create index if not exists idx_leaderboard_fastest on public.leaderboard (best_time_ms asc, first_win_attempts asc, best_xp desc);

-- Lock down direct table access; all writes & reads go through SECURITY DEFINER RPCs
alter table public.players enable row level security;
alter table public.game_sessions enable row level security;
alter table public.leaderboard enable row level security;

revoke all on public.players from anon, authenticated;
revoke all on public.game_sessions from anon, authenticated;
revoke all on public.leaderboard from anon, authenticated;

-- ----------------------------------------------------------------------------
-- RPC 1: Start a Run Session (closes any stale ACTIVE session & counts attempts)
-- ----------------------------------------------------------------------------
create or replace function public.start_run_session(
  p_player_id text,
  p_nickname text,
  p_difficulty text default 'normal'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid text := left(trim(coalesce(p_player_id, '')), 40);
  v_nick text := left(regexp_replace(trim(coalesce(p_nickname, 'Hero')), '[\r\n\t<>]', ' ', 'g'), 28);
  v_diff text := case when p_difficulty in ('easy', 'normal', 'hardcore', 'legend') then p_difficulty else 'normal' end;
  v_attempt integer;
  v_sid text;
begin
  if v_pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id is required');
  end if;
  if v_nick = '' then
    v_nick := 'Hero';
  end if;

  insert into public.players (player_id, nickname, created_at, last_seen_at)
  values (v_pid, v_nick, now(), now())
  on conflict (player_id) do update
    set nickname = excluded.nickname,
        last_seen_at = now();

  -- Close any abandoned ACTIVE session from a page refresh/restart as FAILED
  update public.game_sessions
     set status = 'FAILED',
         ended_at = now()
   where player_id = v_pid
     and status = 'ACTIVE';

  select count(*) + 1
    into v_attempt
    from public.game_sessions
   where player_id = v_pid;

  v_sid := 'SES-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.game_sessions (
    session_id, player_id, nickname, attempt_number, difficulty, status, act_reached
  ) values (
    v_sid, v_pid, v_nick, v_attempt, v_diff, 'ACTIVE', 1
  );

  return jsonb_build_object(
    'ok', true,
    'session_id', v_sid,
    'attempt_number', v_attempt
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC 2: Mark a Run Session as FAILED (Game Over / Mid-run Restart)
-- ----------------------------------------------------------------------------
create or replace function public.fail_run_session(
  p_session_id text,
  p_player_id text,
  p_act_reached integer default 1,
  p_xp integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.game_sessions
     set status = 'FAILED',
         act_reached = greatest(1, least(4, coalesce(p_act_reached, 1))),
         xp = greatest(0, coalesce(p_xp, 0)),
         ended_at = now()
   where session_id = p_session_id
     and player_id = p_player_id
     and status = 'ACTIVE';

  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC 3: Submit a Verified Full Game Completion (All 4 Acts + Steel Guardian)
-- ----------------------------------------------------------------------------
create or replace function public.submit_completed_run(
  p_session_id text,
  p_player_id text,
  p_nickname text,
  p_total_time_ms integer,
  p_xp integer,
  p_difficulty text default 'normal',
  p_gifts_collected integer default 0,
  p_blueprints_collected integer default 0,
  p_boss_defeated boolean default true,
  p_acts_completed integer default 4
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid text := left(trim(coalesce(p_player_id, '')), 40);
  v_nick text := left(regexp_replace(trim(coalesce(p_nickname, 'Hero')), '[\r\n\t<>]', ' ', 'g'), 28);
  v_diff text := case when p_difficulty in ('easy', 'normal', 'hardcore', 'legend') then p_difficulty else 'normal' end;
  v_time integer := coalesce(p_total_time_ms, 0);
  v_xp integer := greatest(0, coalesce(p_xp, 0));
  v_gifts integer := greatest(0, coalesce(p_gifts_collected, 0));
  v_bps integer := greatest(0, coalesce(p_blueprints_collected, 0));
  v_ses_status text;
  v_total_attempts integer;
  v_first_win_attempts integer;
  v_rank integer;
  v_total_players integer;
  v_is_new_best boolean := false;
  v_prev_time integer;
begin
  if v_pid = '' then
    return jsonb_build_object('ok', false, 'error', 'player_id is required');
  end if;
  if not coalesce(p_boss_defeated, false) or coalesce(p_acts_completed, 0) < 4 then
    return jsonb_build_object('ok', false, 'error', 'Full completion (all 4 acts + Steel Guardian) is required.');
  end if;
  if v_time < 35000 or v_time > 3600000 then
    return jsonb_build_object('ok', false, 'error', 'Completion time failed server bounds.');
  end if;
  if v_xp > 10000000 then
    return jsonb_build_object('ok', false, 'error', 'Score failed server bounds.');
  end if;
  if v_nick = '' then
    v_nick := 'Hero';
  end if;

  select status
    into v_ses_status
    from public.game_sessions
   where session_id = p_session_id
     and player_id = v_pid;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Game session not found.');
  end if;

  if v_ses_status <> 'COMPLETED' then
    update public.game_sessions
       set status = 'COMPLETED',
           nickname = v_nick,
           difficulty = v_diff,
           act_reached = 4,
           boss_defeated = true,
           total_time_ms = v_time,
           xp = v_xp,
           gifts_collected = v_gifts,
           blueprints_collected = v_bps,
           ended_at = now()
     where session_id = p_session_id
       and player_id = v_pid;
  end if;

  select count(*)
    into v_total_attempts
    from public.game_sessions
   where player_id = v_pid;

  select best_time_ms, first_win_attempts
    into v_prev_time, v_first_win_attempts
    from public.leaderboard
   where player_id = v_pid;

  if not found then
    v_is_new_best := true;
    v_first_win_attempts := v_total_attempts;
    insert into public.leaderboard (
      player_id, session_id, nickname, difficulty,
      first_win_attempts, total_attempts, total_wins,
      best_time_ms, best_xp, gifts_collected, blueprints_collected, boss_defeated, completed_at
    ) values (
      v_pid, p_session_id, v_nick, v_diff,
      v_first_win_attempts, v_total_attempts, 1,
      v_time, v_xp, v_gifts, v_bps, true, now()
    );
  else
    v_is_new_best := v_time < v_prev_time;
    update public.leaderboard
       set nickname = v_nick,
           total_attempts = v_total_attempts,
           total_wins = total_wins + case when v_ses_status <> 'COMPLETED' then 1 else 0 end,
           session_id = case when v_time < best_time_ms then p_session_id else session_id end,
           difficulty = case when v_time < best_time_ms then v_diff else difficulty end,
           best_time_ms = least(best_time_ms, v_time),
           best_xp = greatest(best_xp, v_xp),
           gifts_collected = greatest(gifts_collected, v_gifts),
           blueprints_collected = greatest(blueprints_collected, v_bps),
           completed_at = case when v_time < best_time_ms then now() else completed_at end
     where player_id = v_pid;
  end if;

  with ranked as (
    select player_id,
           row_number() over (
             order by first_win_attempts asc, best_time_ms asc, best_xp desc, completed_at asc
           ) as rnk
      from public.leaderboard
  )
  select rnk, (select count(*) from public.leaderboard)
    into v_rank, v_total_players
    from ranked
   where player_id = v_pid;

  return jsonb_build_object(
    'ok', true,
    'rank', v_rank,
    'total_players', v_total_players,
    'attempts_to_complete', v_first_win_attempts,
    'total_attempts', v_total_attempts,
    'is_new_best', v_is_new_best
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC 4: Fetch Ranked Hidden Leaderboard ('min_runs' or 'fastest')
-- ----------------------------------------------------------------------------
create or replace function public.get_leaderboard(
  p_limit integer default 20,
  p_sort text default 'min_runs'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := greatest(1, least(100, coalesce(p_limit, 20)));
  v_sort text := case when p_sort = 'fastest' then 'fastest' else 'min_runs' end;
  v_total integer;
  v_entries jsonb;
begin
  select count(*) into v_total from public.leaderboard;

  if v_sort = 'fastest' then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      into v_entries
      from (
        select
          row_number() over (order by best_time_ms asc, first_win_attempts asc, best_xp desc, completed_at asc) as rank,
          player_id as "playerId",
          nickname,
          difficulty,
          first_win_attempts as "attemptsToComplete",
          total_attempts as "totalAttempts",
          total_wins as "totalWins",
          best_time_ms as "totalTimeMs",
          best_xp as xp,
          gifts_collected as "giftsCollected",
          blueprints_collected as "blueprintsCollected",
          completed_at as "completedAt"
        from public.leaderboard
        order by best_time_ms asc, first_win_attempts asc, best_xp desc, completed_at asc
        limit v_limit
      ) t;
  else
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      into v_entries
      from (
        select
          row_number() over (order by first_win_attempts asc, best_time_ms asc, best_xp desc, completed_at asc) as rank,
          player_id as "playerId",
          nickname,
          difficulty,
          first_win_attempts as "attemptsToComplete",
          total_attempts as "totalAttempts",
          total_wins as "totalWins",
          best_time_ms as "totalTimeMs",
          best_xp as xp,
          gifts_collected as "giftsCollected",
          blueprints_collected as "blueprintsCollected",
          completed_at as "completedAt"
        from public.leaderboard
        order by first_win_attempts asc, best_time_ms asc, best_xp desc, completed_at asc
        limit v_limit
      ) t;
  end if;

  return jsonb_build_object(
    'ok', true,
    'sort', v_sort,
    'totalEntries', v_total,
    'entries', v_entries
  );
end;
$$;

grant execute on function public.start_run_session(text, text, text) to anon, authenticated;
grant execute on function public.fail_run_session(text, text, integer, integer) to anon, authenticated;
grant execute on function public.submit_completed_run(text, text, text, integer, integer, text, integer, integer, boolean, integer) to anon, authenticated;
grant execute on function public.get_leaderboard(integer, text) to anon, authenticated;
