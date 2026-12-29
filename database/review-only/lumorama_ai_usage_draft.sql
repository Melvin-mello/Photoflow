-- LUMORAMA AI USAGE LEDGER
-- REVIEW-ONLY DRAFT.
-- Do not apply without separate migration approval and
-- isolated PostgreSQL integration and concurrency tests.

begin;

create schema lumorama_ai_private;

revoke all on schema lumorama_ai_private
from public, anon, authenticated;

create table lumorama_ai_private.policy (
  singleton boolean primary key default true
    check (singleton),
  enabled boolean not null default false,
  daily_requests bigint check (daily_requests >= 0),
  daily_tokens bigint check (daily_tokens >= 0),
  daily_generations bigint check (daily_generations >= 0),
  daily_analyses bigint check (daily_analyses >= 0),
  daily_user_spend bigint check (daily_user_spend >= 0),
  daily_global_spend bigint check (daily_global_spend >= 0),
  updated_at timestamptz not null default now()
);

insert into lumorama_ai_private.policy (
  singleton, enabled
) values (
  true, false
);

create table lumorama_ai_private.ledger (
  user_id uuid not null,
  request_id uuid not null,
  usage_day date not null,
  provider text not null
    check (provider in ('openai','gemini')),
  model text not null
    check (
      model ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$'
    ),
  state text not null
    check (state in ('reserved','settled','overrun')),
  reserved_tokens bigint not null
    check (reserved_tokens >= 0),
  reserved_generations bigint not null
    check (reserved_generations >= 0),
  reserved_analyses bigint not null
    check (reserved_analyses >= 0),
  reserved_spend bigint not null
    check (reserved_spend > 0),
  actual_tokens bigint
    check (actual_tokens >= 0),
  actual_generations bigint
    check (actual_generations >= 0),
  actual_analyses bigint
    check (actual_analyses >= 0),
  actual_spend bigint
    check (actual_spend >= 0),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  primary key (user_id,request_id),
  check (
    (state='reserved'
      and actual_tokens is null
      and actual_generations is null
      and actual_analyses is null
      and actual_spend is null
      and settled_at is null)
    or
    (state in ('settled','overrun')
      and actual_tokens is not null
      and actual_generations is not null
      and actual_analyses is not null
      and actual_spend is not null
      and settled_at is not null)
  )
);

create index lumorama_ai_ledger_day_user
on lumorama_ai_private.ledger (usage_day,user_id);

alter table lumorama_ai_private.policy
enable row level security;

alter table lumorama_ai_private.ledger
enable row level security;

revoke all on all tables in schema lumorama_ai_private
from public, anon, authenticated, service_role;

create function public.lumorama_ai_reserve(
  p_user uuid,
  p_request uuid,
  p_provider text,
  p_model text,
  p_tokens bigint,
  p_generations bigint,
  p_analyses bigint,
  p_spend bigint
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  cfg lumorama_ai_private.policy%rowtype;
  today date;
  used_requests numeric;
  used_tokens numeric;
  used_generations numeric;
  used_analyses numeric;
  used_spend numeric;
  global_spend numeric;
begin
  if p_user is null
     or p_request is null
     or p_provider is null
     or p_provider not in ('openai','gemini')
     or p_model is null
     or p_model !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$'
     or p_tokens is null or p_tokens < 0
     or p_generations is null or p_generations < 0
     or p_analyses is null or p_analyses < 0
     or p_spend is null or p_spend <= 0
     or (p_tokens = 0 and p_generations = 0 and p_analyses = 0)
  then
    return 'DISABLED';
  end if;

  -- One shared transaction lock intentionally serializes
  -- reservations and settlements for the initial deployment.

  select * into cfg
  from lumorama_ai_private.policy
  where singleton = true
  for update;

  if not found
     or not cfg.enabled
     or cfg.daily_requests is null
     or cfg.daily_tokens is null
     or cfg.daily_generations is null
     or cfg.daily_analyses is null
     or cfg.daily_user_spend is null
     or cfg.daily_global_spend is null
  then
    return 'DISABLED';
  end if;

  today := (clock_timestamp() at time zone 'UTC')::date;

  if exists (
    select 1
    from lumorama_ai_private.ledger
    where user_id = p_user and request_id = p_request
  ) then
    return 'DUPLICATE';
  end if;

  select
    count(*),
    coalesce(sum(coalesce(actual_tokens,reserved_tokens)),0),
    coalesce(sum(coalesce(actual_generations,reserved_generations)),0),
    coalesce(sum(coalesce(actual_analyses,reserved_analyses)),0),
    coalesce(sum(coalesce(actual_spend,reserved_spend)),0)
  into
    used_requests,
    used_tokens,
    used_generations,
    used_analyses,
    used_spend
  from lumorama_ai_private.ledger
  where user_id = p_user and usage_day = today;

  select
    coalesce(sum(coalesce(actual_spend,reserved_spend)),0)
  into global_spend
  from lumorama_ai_private.ledger
  where usage_day = today;

  if used_requests + 1 > cfg.daily_requests
     or used_tokens + p_tokens > cfg.daily_tokens
     or used_generations + p_generations > cfg.daily_generations
     or used_analyses + p_analyses > cfg.daily_analyses
     or used_spend + p_spend > cfg.daily_user_spend
     or global_spend + p_spend > cfg.daily_global_spend
  then
    return 'LIMIT_REACHED';
  end if;

  insert into lumorama_ai_private.ledger (
    user_id,
    request_id,
    usage_day,
    provider,
    model,
    state,
    reserved_tokens,
    reserved_generations,
    reserved_analyses,
    reserved_spend
  ) values (
    p_user,
    p_request,
    today,
    p_provider,
    p_model,
    'reserved',
    p_tokens,
    p_generations,
    p_analyses,
    p_spend
  );

  return 'RESERVED';
end;
$function$;

create function public.lumorama_ai_settle(
  p_user uuid,
  p_request uuid,
  p_tokens bigint,
  p_generations bigint,
  p_analyses bigint,
  p_spend bigint
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  item lumorama_ai_private.ledger%rowtype;
  exceeded boolean;
begin
  if p_user is null
     or p_request is null
     or p_tokens is null or p_tokens < 0
     or p_generations is null or p_generations < 0
     or p_analyses is null or p_analyses < 0
     or p_spend is null or p_spend < 0
  then
    return 'INVALID';
  end if;

  perform 1
  from lumorama_ai_private.policy
  where singleton = true
  for update;

  if not found then
    return 'INVALID';
  end if;

  select * into item
  from lumorama_ai_private.ledger
  where user_id = p_user and request_id = p_request
  for update;

  if not found then
    return 'NOT_FOUND';
  end if;

  if item.state <> 'reserved' then
    if item.actual_tokens = p_tokens
       and item.actual_generations = p_generations
       and item.actual_analyses = p_analyses
       and item.actual_spend = p_spend
    then
      return case
        when item.state = 'overrun' then 'OVERRUN'
        else 'SETTLED'
      end;
    end if;

    return 'CONFLICT';
  end if;

  exceeded :=
    p_tokens > item.reserved_tokens
    or p_generations > item.reserved_generations
    or p_analyses > item.reserved_analyses
    or p_spend > item.reserved_spend;

  update lumorama_ai_private.ledger
  set
    state = case
      when exceeded then 'overrun'
      else 'settled'
    end,
    actual_tokens = p_tokens,
    actual_generations = p_generations,
    actual_analyses = p_analyses,
    actual_spend = p_spend,
    settled_at = clock_timestamp()
  where user_id = p_user and request_id = p_request;

  if exceeded then
    update lumorama_ai_private.policy
    set enabled = false,
        updated_at = clock_timestamp()
    where singleton = true;

    return 'OVERRUN';
  end if;

  return 'SETTLED';
end;
$function$;

revoke all on function public.lumorama_ai_reserve(
  uuid,uuid,text,text,bigint,bigint,bigint,bigint
) from public, anon, authenticated;

revoke all on function public.lumorama_ai_settle(
  uuid,uuid,bigint,bigint,bigint,bigint
) from public, anon, authenticated;

grant execute on function public.lumorama_ai_reserve(
  uuid,uuid,text,text,bigint,bigint,bigint,bigint
) to service_role;

grant execute on function public.lumorama_ai_settle(
  uuid,uuid,bigint,bigint,bigint,bigint
) to service_role;

commit;
