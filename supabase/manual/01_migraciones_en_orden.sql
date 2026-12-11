begin;

create schema private;
revoke all on schema private from public, anon, authenticated;

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(btrim(nombre)) between 1 and 160),
  codigo text not null unique check (length(btrim(codigo)) between 1 and 80),
  creado_en timestamptz not null default now()
);

create table public.movimientos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id),
  tipo text not null check (tipo in ('fiado', 'abono')),
  monto integer not null check (monto > 0),
  descripcion text not null check (length(descripcion) <= 500),
  creado_en timestamptz not null default now()
);

create index movimientos_cliente_historial
  on public.movimientos (cliente_id, creado_en, id);

-- Una fila por cliente serializa los cargos y abonos concurrentes.
create table private.cuentas (
  cliente_id uuid primary key references public.clientes(id),
  saldo bigint not null default 0 check (saldo >= 0),
  token_hash bytea not null unique check (octet_length(token_hash) = 32)
);

alter table public.clientes enable row level security;
alter table public.movimientos enable row level security;
alter table private.cuentas enable row level security;
revoke all on public.clientes, public.movimientos, private.cuentas
  from public, anon, authenticated;

create function private.actualizar_saldo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update private.cuentas
    set saldo = saldo + case when new.tipo = 'fiado' then new.monto else -new.monto end
    where cliente_id = new.cliente_id
      and (new.tipo = 'fiado' or saldo >= new.monto);
  if not found then
    raise exception using errcode = '23514', message = 'Saldo insuficiente o cuenta inexistente';
  end if;
  return new;
end;
$$;

revoke all on function private.actualizar_saldo() from public, anon, authenticated;
create trigger movimientos_actualizar_saldo
  before insert on public.movimientos
  for each row execute function private.actualizar_saldo();

commit;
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
begin;

create policy fiado_almaceneros_reciben_avisos on realtime.messages
  for select to authenticated using (
    extension = 'broadcast'
    and realtime.topic() = 'fiado:movimientos'
    and (select private.es_almacenero())
  );

create function private.notificar_movimiento() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('id', new.id),
    'movimiento_registrado',
    'fiado:movimientos',
    true
  );
  return new;
end;
$$;

revoke all on function private.notificar_movimiento() from public, anon, authenticated;
create trigger movimientos_notificar
  after insert on public.movimientos
  for each row execute function private.notificar_movimiento();

commit;
-- V0.2: funciones para los portales. Aditiva: conserva tablas, funciones y políticas previas.
begin;

-- Idempotencia: cada envío del formulario lleva un UUID; un reintento devuelve el mismo movimiento.
alter table public.movimientos add column operacion_id uuid unique;

-- Código personal: credencial corta del cliente (XXXX-XXXX-XXXX, alfabeto sin caracteres ambiguos).
create function private.generar_codigo() returns text
language plpgsql volatile set search_path = ''
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(12);
  resultado text := '';
begin
  for i in 0..11 loop
    resultado := resultado || substr(alfabeto, (get_byte(bytes, i) % 31) + 1, 1);
    if i in (3, 7) then resultado := resultado || '-'; end if;
  end loop;
  return resultado;
end;
$$;
revoke all on function private.generar_codigo() from public, anon, authenticated;

create function private.normalizar_codigo(p_codigo text) returns text
language sql immutable set search_path = ''
as $$
  select case when length(limpio) = 12
    then substr(limpio, 1, 4) || '-' || substr(limpio, 5, 4) || '-' || substr(limpio, 9, 4)
    else null end
  from (select regexp_replace(upper(coalesce(p_codigo, '')), '[^A-Z0-9]', '', 'g') as limpio) t;
$$;
revoke all on function private.normalizar_codigo(text) from public, anon, authenticated;

-- Tópico privado del cliente: derivado del código, imposible de adivinar sin conocerlo.
create function private.topico_cliente(p_codigo text) returns text
language sql immutable set search_path = ''
as $$
  select 'cuenta:' || encode(extensions.digest(convert_to(p_codigo, 'UTF8'), 'sha256'), 'hex');
$$;
revoke all on function private.topico_cliente(text) from public, anon, authenticated;

-- Alta de cliente: solo el nombre es obligatorio; el código se genera en el servidor.
create function public.crear_cliente_simple(p_nombre text)
returns table (cliente_id uuid, codigo text)
language plpgsql security definer set search_path = ''
as $$
declare
  token text;
  v_codigo text;
begin
  if not private.es_almacenero() then
    raise exception using errcode = '42501', message = 'Operación reservada al almacenero';
  end if;
  if p_nombre is null or length(btrim(p_nombre)) = 0 then
    raise exception using errcode = '23514', message = 'El nombre es obligatorio';
  end if;
  loop
    v_codigo := private.generar_codigo();
    exit when not exists (select 1 from public.clientes c where c.codigo = v_codigo);
  end loop;
  codigo := v_codigo;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.clientes (nombre, codigo) values (btrim(p_nombre), v_codigo)
    returning id into cliente_id;
  insert into private.cuentas (cliente_id, token_hash)
    values (cliente_id, sha256(convert_to(token, 'UTF8')));
  return next;
end;
$$;

-- Registro idempotente de fiados y abonos. Reutiliza el trigger de saldo (bloqueo de fila y sobreabono).
create function public.registrar_operacion(
  p_operacion_id uuid, p_cliente_id uuid, p_tipo text, p_monto integer, p_descripcion text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  movimiento_id uuid;
begin
  if not private.es_almacenero() then
    raise exception using errcode = '42501', message = 'Operación reservada al almacenero';
  end if;
  if p_operacion_id is null then
    raise exception using errcode = '23514', message = 'Falta el identificador de operación';
  end if;
  select id into movimiento_id from public.movimientos where operacion_id = p_operacion_id;
  if found then
    return movimiento_id;
  end if;
  insert into public.movimientos (cliente_id, tipo, monto, descripcion, operacion_id)
    values (p_cliente_id, p_tipo, p_monto, coalesce(btrim(p_descripcion), ''), p_operacion_id)
    returning id into movimiento_id;
  return movimiento_id;
exception when unique_violation then
  select id into movimiento_id from public.movimientos where operacion_id = p_operacion_id;
  if movimiento_id is null then raise; end if;
  return movimiento_id;
end;
$$;

-- Resumen de cuentas para el almacenero (saldo materializado + totales del historial).
create function public.resumen_clientes()
returns table (
  id uuid, nombre text, codigo text, creado_en timestamptz,
  saldo bigint, total_fiado bigint, total_abonado bigint, ultimo_movimiento timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.es_almacenero() then
    raise exception using errcode = '42501', message = 'Operación reservada al almacenero';
  end if;
  return query
    select c.id, c.nombre, c.codigo, c.creado_en, cu.saldo,
      coalesce(sum(m.monto) filter (where m.tipo = 'fiado'), 0)::bigint,
      coalesce(sum(m.monto) filter (where m.tipo = 'abono'), 0)::bigint,
      max(m.creado_en)
    from public.clientes c
    join private.cuentas cu on cu.cliente_id = c.id
    left join public.movimientos m on m.cliente_id = c.id
    group by c.id, cu.saldo
    order by c.nombre;
end;
$$;

-- Consulta del cliente por código personal: solo su cuenta, sin escritura.
create function public.consultar_por_codigo(p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  codigo_normal text := private.normalizar_codigo(p_codigo);
  cli public.clientes%rowtype;
  respuesta jsonb;
begin
  if codigo_normal is null then
    raise exception using errcode = '42501', message = 'Código inválido';
  end if;
  select * into cli from public.clientes where codigo = codigo_normal;
  if not found then
    raise exception using errcode = '42501', message = 'Código inválido';
  end if;
  select jsonb_build_object(
    'nombre', cli.nombre,
    'codigo', cli.codigo,
    'topico', private.topico_cliente(cli.codigo),
    'saldo', (select saldo from private.cuentas where cliente_id = cli.id),
    'movimientos', coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'tipo', m.tipo, 'monto', m.monto,
        'descripcion', m.descripcion, 'creado_en', m.creado_en
      ) order by m.creado_en desc, m.id), '[]'::jsonb)
  ) into respuesta
  from public.movimientos m where m.cliente_id = cli.id;
  return respuesta;
end;
$$;

revoke all on function public.crear_cliente_simple(text),
  public.registrar_operacion(uuid, uuid, text, integer, text),
  public.resumen_clientes(), public.consultar_por_codigo(text)
  from public, anon, authenticated;
grant execute on function public.crear_cliente_simple(text),
  public.registrar_operacion(uuid, uuid, text, integer, text),
  public.resumen_clientes() to authenticated;
grant execute on function public.consultar_por_codigo(text) to anon, authenticated;

-- Realtime del cliente: aviso sin datos financieros en su tópico privado.
-- Solo quien conoce el código puede calcular el tópico; el cliente vuelve a consultar por RPC.
create policy fiado_clientes_reciben_avisos on realtime.messages
  for select to anon, authenticated using (
    extension = 'broadcast'
    and realtime.topic() like 'cuenta:%'
    and length(realtime.topic()) = 71
  );

create or replace function private.notificar_movimiento() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  codigo_cliente text;
begin
  perform realtime.send(
    jsonb_build_object('id', new.id),
    'movimiento_registrado',
    'fiado:movimientos',
    true
  );
  select codigo into codigo_cliente from public.clientes where id = new.cliente_id;
  if private.normalizar_codigo(codigo_cliente) = codigo_cliente then
    perform realtime.send(
      jsonb_build_object('actualizado', true),
      'cuenta_actualizada',
      private.topico_cliente(codigo_cliente),
      true
    );
  end if;
  return new;
end;
$$;

commit;
