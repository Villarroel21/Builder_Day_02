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
