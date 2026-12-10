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
