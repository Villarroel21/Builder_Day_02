begin;

create table private.almaceneros (
  usuario_id uuid primary key references auth.users(id),
  autorizado_en timestamptz not null default now()
);
alter table private.almaceneros enable row level security;
revoke all on private.almaceneros from public, anon, authenticated;

create function private.es_almacenero() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.almaceneros where usuario_id = auth.uid()
  );
$$;

revoke all on function private.es_almacenero() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.es_almacenero() to authenticated;

grant select on public.clientes, public.movimientos to authenticated;
create policy almaceneros_leen_clientes on public.clientes
  for select to authenticated using ((select private.es_almacenero()));
create policy almaceneros_leen_movimientos on public.movimientos
  for select to authenticated using ((select private.es_almacenero()));

create function public.crear_cliente(p_nombre text, p_codigo text)
returns table (cliente_id uuid, token text)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.es_almacenero() then
    raise exception using errcode = '42501', message = 'Operación reservada al almacenero';
  end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.clientes (nombre, codigo) values (p_nombre, p_codigo)
    returning id into cliente_id;
  insert into private.cuentas (cliente_id, token_hash)
    values (cliente_id, sha256(convert_to(token, 'UTF8')));
  return next;
end;
$$;

create function public.registrar_movimiento(
  p_cliente_id uuid, p_tipo text, p_monto integer, p_descripcion text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  movimiento_id uuid;
begin
  if not private.es_almacenero() then
    raise exception using errcode = '42501', message = 'Operación reservada al almacenero';
  end if;
  insert into public.movimientos (cliente_id, tipo, monto, descripcion)
    values (p_cliente_id, p_tipo, p_monto, p_descripcion)
    returning id into movimiento_id;
  return movimiento_id;
end;
$$;

create function public.consultar_cliente(p_token text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  cuenta private.cuentas%rowtype;
  respuesta jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '42501', message = 'Acceso inválido';
  end if;
  select * into cuenta from private.cuentas
    where token_hash = sha256(convert_to(p_token, 'UTF8'));
  if not found then
    raise exception using errcode = '42501', message = 'Acceso inválido';
  end if;
  select jsonb_build_object(
    'cliente_id', cuenta.cliente_id,
    'saldo', cuenta.saldo,
    'movimientos', coalesce(jsonb_agg(to_jsonb(m) order by m.creado_en, m.id), '[]'::jsonb)
  ) into respuesta
  from public.movimientos m where m.cliente_id = cuenta.cliente_id;
  return respuesta;
end;
$$;

revoke all on function public.crear_cliente(text, text),
  public.registrar_movimiento(uuid, text, integer, text), public.consultar_cliente(text)
  from public, anon, authenticated;
grant execute on function public.crear_cliente(text, text),
  public.registrar_movimiento(uuid, text, integer, text) to authenticated;
grant execute on function public.consultar_cliente(text) to anon, authenticated;

commit;
