-- Slice 0 foundation: evidence model (R43), events (14A), jobs, RLS on every table.
-- Rules: RLS on every public table (CI checks); clients never write evaluations or read others' events;
-- public visibility only through an active consent_grant.

-- ─── Types ──────────────────────────────────────────────────────────────────
create type public.visibility as enum ('private', 'client_only', 'sanitized_public', 'public');
create type public.criterion_result as enum ('pass', 'fail', 'not_tested', 'needs_review');
create type public.evaluator_type as enum ('rules', 'ai', 'human', 'client');
create type public.user_role as enum ('member', 'builder', 'client', 'steward', 'admin');

-- Every event name in spec 14A. src/lib/events.ts mirrors this list; a unit test keeps them equal.
create type public.event_name as enum (
  'signup', 'profile_completed', 'evidence_created', 'evidence_verified', 'post_published',
  'check_run', 'check_retested_improved', 'brief_drafted', 'brief_posted', 'invite_sent',
  'invite_accepted', 'invite_declined', 'interview', 'hire', 'change_order', 'delivered',
  'delivery_accepted', 'dispute_opened', 'dispute_resolved', 'payment_recorded', 'review_submitted',
  'client_returned', 'critique_requested', 'critique_given', 'critique_marked_helpful', 'report_filed',
  'appeal_filed', 'appeal_resolved', 'ai_call'
);

-- IANA zone check, used by every "deadline + zone" pair.
create function public.is_valid_time_zone(tz text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = tz);
$$;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── profile (1:1 with auth.users) ──────────────────────────────────────────
create table public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  role public.user_role not null default 'member',
  is_adult boolean not null default false,          -- DEC-008: 18+ self-declared at sign-up
  adult_confirmed_at timestamptz,
  time_zone text not null default 'UTC' check (public.is_valid_time_zone(time_zone)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profile_updated_at before update on public.profile
  for each row execute function public.set_updated_at();

-- Once confirmed, 18+ stays confirmed and keeps its timestamp.
create function public.profile_adult_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.is_adult and not new.is_adult then
    new.is_adult := true;
  end if;
  if new.is_adult and new.adult_confirmed_at is null then
    new.adult_confirmed_at := now();
  end if;
  return new;
end;
$$;

create trigger profile_adult_guard before insert or update on public.profile
  for each row execute function public.profile_adult_guard();

-- ─── skill (reference data) ─────────────────────────────────────────────────
create table public.skill (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

-- ─── artifact and versions ──────────────────────────────────────────────────
create table public.artifact (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profile (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'other' check (char_length(kind) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index artifact_owner_idx on public.artifact (owner_id);
create trigger artifact_updated_at before update on public.artifact
  for each row execute function public.set_updated_at();

create table public.artifact_version (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifact (id) on delete cascade,
  version_no integer not null,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),  -- sha-256 hex
  source text not null check (source in ('url', 'repo', 'upload', 'text')),
  source_ref text check (char_length(source_ref) <= 2000),
  created_at timestamptz not null default now(),
  unique (artifact_id, version_no)
);

create table public.contribution (
  id uuid primary key default gen_random_uuid(),
  artifact_version_id uuid not null references public.artifact_version (id) on delete cascade,
  contributor_id uuid references public.profile (id) on delete set null,
  contributor_label text check (char_length(contributor_label) <= 120),  -- for people not on Aether
  role text not null check (char_length(role) between 1 and 80),
  description text check (char_length(description) <= 2000),
  created_at timestamptz not null default now(),
  check (contributor_id is not null or contributor_label is not null)
);

create table public.evidence_claim (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifact (id) on delete cascade,
  skill_id uuid references public.skill (id) on delete set null,
  capability text not null check (char_length(capability) between 1 and 300),
  created_at timestamptz not null default now()
);

-- ─── evaluation (written by the system only) ────────────────────────────────
create table public.evaluation (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifact (id) on delete cascade,
  artifact_version_id uuid not null references public.artifact_version (id) on delete cascade,
  method text not null,
  rubric_version text not null,
  evaluator_type public.evaluator_type not null,
  evaluator_id uuid references public.profile (id) on delete set null,
  limitations text,
  is_historical boolean not null default false,
  created_at timestamptz not null default now()
);
create index evaluation_artifact_idx on public.evaluation (artifact_id) where not is_historical;

create table public.evaluation_result (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluation (id) on delete cascade,
  criterion text not null,
  result public.criterion_result not null,
  note text,
  unique (evaluation_id, criterion)
);

-- ─── consent_grant (the only door to non-owner visibility) ──────────────────
create table public.consent_grant (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifact (id) on delete cascade,
  visibility public.visibility not null,
  audience_id uuid references public.profile (id) on delete cascade,  -- required for client_only
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  check ((visibility = 'client_only') = (audience_id is not null))
);
create index consent_active_idx on public.consent_grant (artifact_id) where revoked_at is null;

-- Revocation is one-way: to share again, create a new grant (keeps an honest history).
create function public.consent_revoke_once() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
    raise exception 'consent already revoked; create a new grant instead';
  end if;
  return new;
end;
$$;

create trigger consent_revoke_once before update on public.consent_grant
  for each row execute function public.consent_revoke_once();

-- ─── event (insert-only for clients) ────────────────────────────────────────
create table public.event (
  id bigint generated always as identity primary key,
  name public.event_name not null,
  actor_id uuid references public.profile (id) on delete set null,
  subject_type text,
  subject_id uuid,
  properties jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  -- ai_call carries its cost as integer minor units plus an ISO 4217 code (X10).
  check (
    name <> 'ai_call'
    -- coalesce: a missing key yields NULL, and a NULL check would pass.
    or coalesce(jsonb_typeof(properties -> 'cost_minor') = 'number'
        and (properties ->> 'cost_minor') ~ '^[0-9]+$'
        and (properties ->> 'currency') ~ '^[A-Z]{3}$', false)
  )
);
create index event_name_time_idx on public.event (name, occurred_at);

-- ─── job (Postgres job queue; the Cron Trigger stub drains it) ──────────────
create table public.job (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  run_after timestamptz not null default now(),
  attempts integer not null default 0,
  locked_at timestamptz,
  done_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

-- ─── Access helpers (security definer so policies don't recurse) ────────────
create function public.is_artifact_owner(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifact a where a.id = aid and a.owner_id = (select auth.uid())
  );
$$;

-- Owner, or an active grant: public for anyone, client_only for its audience.
-- sanitized_public never opens raw rows; sanitized projections come with public posts (slice 2).
create function public.can_view_artifact(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_artifact_owner(aid)
    or exists (
      select 1 from public.consent_grant g
      where g.artifact_id = aid
        and g.revoked_at is null
        and (g.visibility = 'public'
             or (g.visibility = 'client_only' and g.audience_id = (select auth.uid())))
    );
$$;

create function public.version_artifact(vid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select artifact_id from public.artifact_version where id = vid;
$$;

-- ─── Triggers ───────────────────────────────────────────────────────────────
-- New auth user -> profile. is_adult comes from the sign-up checkbox (user metadata).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profile (id, display_name, is_adult)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name',
                  new.raw_user_meta_data ->> 'name'), 80),
    coalesce((new.raw_user_meta_data ->> 'is_adult')::boolean, false)
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- signup event fires from the database, so it can't be skipped by any client path.
create function public.track_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.event (name, actor_id, subject_type, subject_id)
  values ('signup', new.id, 'profile', new.id);
  return new;
end;
$$;

create trigger profile_signup_event after insert on public.profile
  for each row execute function public.track_signup();

-- Number versions 1, 2, 3... per artifact.
create function public.number_artifact_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.artifact where id = new.artifact_id for update;
  select coalesce(max(version_no), 0) + 1 into new.version_no
  from public.artifact_version where artifact_id = new.artifact_id;
  return new;
end;
$$;

create trigger artifact_version_number before insert on public.artifact_version
  for each row execute function public.number_artifact_version();

-- A new version makes every earlier evaluation of that artifact historical.
create function public.mark_evaluations_historical() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.evaluation
     set is_historical = true
   where artifact_id = new.artifact_id
     and artifact_version_id <> new.id
     and not is_historical;
  return new;
end;
$$;

create trigger artifact_version_historical after insert on public.artifact_version
  for each row execute function public.mark_evaluations_historical();

-- An evaluation's artifact_id must match its version's artifact.
create function public.evaluation_consistency() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.version_artifact(new.artifact_version_id) is distinct from new.artifact_id then
    raise exception 'evaluation.artifact_id does not match its version';
  end if;
  return new;
end;
$$;

create trigger evaluation_consistency before insert or update on public.evaluation
  for each row execute function public.evaluation_consistency();

-- ─── Row-level security: every table ────────────────────────────────────────
alter table public.profile enable row level security;
alter table public.skill enable row level security;
alter table public.artifact enable row level security;
alter table public.artifact_version enable row level security;
alter table public.contribution enable row level security;
alter table public.evidence_claim enable row level security;
alter table public.evaluation enable row level security;
alter table public.evaluation_result enable row level security;
alter table public.consent_grant enable row level security;
alter table public.event enable row level security;
alter table public.job enable row level security;

-- profile: own row only. Role and timestamps aren't client-writable (column grants below).
create policy profile_select_own on public.profile for select to authenticated
  using (id = (select auth.uid()));
create policy profile_update_own on public.profile for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on public.profile from anon, authenticated;
grant update (display_name, time_zone, is_adult) on public.profile to authenticated;

-- skill: anyone reads; only the service role writes.
create policy skill_read_all on public.skill for select to anon, authenticated using (true);
revoke insert, update, delete on public.skill from anon, authenticated;

-- artifact
-- Owner check inline first: during INSERT ... RETURNING the helper can't see the new row yet.
create policy artifact_select on public.artifact for select to anon, authenticated
  using (owner_id = (select auth.uid()) or public.can_view_artifact(id));
create policy artifact_insert on public.artifact for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy artifact_update on public.artifact for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy artifact_delete on public.artifact for delete to authenticated
  using (owner_id = (select auth.uid()));

-- artifact_version: immutable once written (no update policy).
create policy version_select on public.artifact_version for select to anon, authenticated
  using (public.can_view_artifact(artifact_id));
create policy version_insert on public.artifact_version for insert to authenticated
  with check (public.is_artifact_owner(artifact_id));
create policy version_delete on public.artifact_version for delete to authenticated
  using (public.is_artifact_owner(artifact_id));
revoke update on public.artifact_version from anon, authenticated;

-- contribution
create policy contribution_select on public.contribution for select to anon, authenticated
  using (public.can_view_artifact(public.version_artifact(artifact_version_id)));
create policy contribution_insert on public.contribution for insert to authenticated
  with check (public.is_artifact_owner(public.version_artifact(artifact_version_id)));
create policy contribution_update on public.contribution for update to authenticated
  using (public.is_artifact_owner(public.version_artifact(artifact_version_id)))
  with check (public.is_artifact_owner(public.version_artifact(artifact_version_id)));
create policy contribution_delete on public.contribution for delete to authenticated
  using (public.is_artifact_owner(public.version_artifact(artifact_version_id)));

-- evidence_claim
create policy claim_select on public.evidence_claim for select to anon, authenticated
  using (public.can_view_artifact(artifact_id));
create policy claim_insert on public.evidence_claim for insert to authenticated
  with check (public.is_artifact_owner(artifact_id));
create policy claim_update on public.evidence_claim for update to authenticated
  using (public.is_artifact_owner(artifact_id)) with check (public.is_artifact_owner(artifact_id));
create policy claim_delete on public.evidence_claim for delete to authenticated
  using (public.is_artifact_owner(artifact_id));

-- evaluation and results: readable with the artifact; written only by the service role.
create policy evaluation_select on public.evaluation for select to anon, authenticated
  using (public.can_view_artifact(artifact_id));
revoke insert, update, delete on public.evaluation from anon, authenticated;

create policy evaluation_result_select on public.evaluation_result for select to anon, authenticated
  using (exists (
    select 1 from public.evaluation e
    where e.id = evaluation_id and public.can_view_artifact(e.artifact_id)
  ));
revoke insert, update, delete on public.evaluation_result from anon, authenticated;

-- consent_grant: the owner manages; the named audience can see its own grant. Revoke, never delete.
create policy consent_select on public.consent_grant for select to authenticated
  using (public.is_artifact_owner(artifact_id) or audience_id = (select auth.uid()));
create policy consent_insert on public.consent_grant for insert to authenticated
  with check (public.is_artifact_owner(artifact_id) and revoked_at is null);
create policy consent_update on public.consent_grant for update to authenticated
  using (public.is_artifact_owner(artifact_id)) with check (public.is_artifact_owner(artifact_id));
revoke delete on public.consent_grant from anon, authenticated;
revoke update on public.consent_grant from anon, authenticated;
grant update (revoked_at) on public.consent_grant to authenticated;

-- event: signed-in users insert their own; nobody reads through the API.
create policy event_insert_own on public.event for insert to authenticated
  with check (actor_id = (select auth.uid()));
revoke select, update, delete on public.event from anon, authenticated;
revoke insert on public.event from anon;

-- job: service role only (RLS on, no policies, no grants).
revoke all on public.job from anon, authenticated;

-- Helpers are callable by API roles; internal trigger functions are not.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.track_signup() from public, anon, authenticated;
revoke execute on function public.number_artifact_version() from public, anon, authenticated;
revoke execute on function public.mark_evaluations_historical() from public, anon, authenticated;
