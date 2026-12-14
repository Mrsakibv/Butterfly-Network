-- Run once in Supabase Dashboard -> SQL Editor.
-- Adds permission-checked admin access to every user's AFK / Butterfly Coin wallet.

create or replace function public.admin_list_afk_wallets()
returns table (
  user_id uuid,
  username text,
  full_name text,
  balance bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if not exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and (
        profiles.role in ('owner', 'admin')
        or exists (
          select 1
          from public.custom_roles
          where custom_roles.name = profiles.role
            and 'afk' = any(custom_roles.permissions)
        )
      )
  ) then
    raise exception 'AFK coin management permission required.'
      using errcode = '42501';
  end if;

  return query
  select
    profiles.id,
    profiles.username::text,
    profiles.full_name::text,
    coalesce(wallets.balance, 0)::bigint
  from public.profiles
  left join public.afk_user_wallets as wallets
    on wallets.user_id = profiles.id
  order by lower(coalesce(profiles.username, profiles.full_name, profiles.id::text));
end;
$function$;

create or replace function public.admin_adjust_afk_coins(
  p_user_id uuid,
  p_action text,
  p_amount bigint default null
)
returns table (
  previous_balance bigint,
  new_balance bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_old_balance bigint;
  v_new_balance bigint;
  v_delta bigint;
begin
  if v_actor_id is null or not exists (
    select 1
    from public.profiles
    where profiles.id = v_actor_id
      and (
        profiles.role in ('owner', 'admin')
        or exists (
          select 1
          from public.custom_roles
          where custom_roles.name = profiles.role
            and 'afk' = any(custom_roles.permissions)
        )
      )
  ) then
    raise exception 'AFK coin management permission required.'
      using errcode = '42501';
  end if;

  if p_user_id is null then
    raise exception 'A user is required.';
  end if;

  if p_action is null or p_action not in ('add', 'subtract', 'reset') then
    raise exception 'Action must be add, subtract, or reset.';
  end if;

  if p_action in ('add', 'subtract')
     and (p_amount is null or p_amount < 1 or p_amount > 1000000000)
  then
    raise exception 'Amount must be between 1 and 1,000,000,000.';
  end if;

  insert into public.afk_user_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select wallets.balance
  into v_old_balance
  from public.afk_user_wallets as wallets
  where wallets.user_id = p_user_id
  for update;

  if p_action = 'add' then
    if v_old_balance > 9007199254740991 - p_amount then
      raise exception 'The resulting balance is too large.';
    end if;
    v_delta := p_amount;
  elsif p_action = 'subtract' then
    if p_amount > v_old_balance then
      raise exception 'Cannot remove more coins than the user has.';
    end if;
    v_delta := -p_amount;
  else
    v_delta := -v_old_balance;
  end if;

  v_new_balance := v_old_balance + v_delta;

  update public.afk_user_wallets
  set balance = v_new_balance,
      updated_at = now()
  where user_id = p_user_id;

  insert into public.afk_coin_transactions (
    user_id,
    amount,
    balance_after,
    transaction_type,
    description,
    reference_id,
    metadata
  )
  values (
    p_user_id,
    v_delta,
    v_new_balance,
    'admin_adjustment',
    case p_action
      when 'add' then 'Admin added Butterfly Coins'
      when 'subtract' then 'Admin removed Butterfly Coins'
      else 'Admin reset Butterfly Coins'
    end,
    v_actor_id::text,
    jsonb_build_object(
      'action', p_action,
      'requested_amount', p_amount,
      'actor_id', v_actor_id
    )
  );

  return query select v_old_balance, v_new_balance;
end;
$function$;

revoke all on function public.admin_list_afk_wallets() from public, anon;
revoke all on function public.admin_adjust_afk_coins(uuid, text, bigint) from public, anon;
grant execute on function public.admin_list_afk_wallets() to authenticated;
grant execute on function public.admin_adjust_afk_coins(uuid, text, bigint) to authenticated;
