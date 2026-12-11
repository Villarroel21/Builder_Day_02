-- Cuenta demo del almacenero y seis clientes ficticios. Idempotente.
-- La contraseña demo se genera aquí y se devuelve al final (no se guarda en el repositorio).
do $$
declare
  v_email text := 'almacen.demo@example.com';
  v_pass text := 'Demo-' || encode(extensions.gen_random_bytes(6), 'hex');
  v_id uuid;
  c record;
  v_cli uuid;
begin
  create temporary table if not exists fiado_demo_salida (email text, password text) on commit preserve rows;
  delete from fiado_demo_salida;
  select id into v_id from auth.users where email = v_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
      extensions.crypt(v_pass, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"nombre":"Almacén demo"}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(v_pass, extensions.gen_salt('bf')) where id = v_id;
  end if;
  insert into private.almaceneros (usuario_id) values (v_id) on conflict do nothing;
  insert into fiado_demo_salida values (v_email, v_pass);

  for c in select * from (values
    ('Don Juan', 'JUAN-DEMO-2500', '[["fiado",2500,"Pan, leche y huevos"],["abono",1000,"Abono en efectivo"]]'),
    ('Sra. Marta', 'MART-DEMO-4200', '[["fiado",2700,"Aceite, arroz y fideos"],["fiado",1500,"Té y azúcar"]]'),
    ('Pedro', 'PEDR-DEMO-0800', '[["fiado",800,"Marraqueta y palta"]]'),
    ('María', 'MARI-DEMO-3000', '[["fiado",3000,"Detergente y cloro"],["abono",3000,"Pago total"]]'),
    ('Don Carlos', 'CARL-DEMO-1500', '[["fiado",9000,"Gas licuado"],["fiado",6000,"Bebidas y pan"],["abono",5000,"Abono quincena"]]'),
    ('Camila', 'CAMI-DEMO-6500', '[["fiado",5500,"Pañales y leche"],["fiado",3000,"Frutas y verduras"],["abono",2000,"Abono transferencia"]]')
  ) as t(nombre, codigo, movs) loop
    continue when exists (select 1 from public.clientes where codigo = c.codigo);
    insert into public.clientes (nombre, codigo) values (c.nombre, c.codigo) returning id into v_cli;
    insert into private.cuentas (cliente_id, token_hash)
      values (v_cli, sha256(convert_to(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'UTF8')));
    insert into public.movimientos (cliente_id, tipo, monto, descripcion)
      select v_cli, m->>0, (m->>1)::int, m->>2 from jsonb_array_elements(c.movs::jsonb) with ordinality as x(m, n) order by n;
  end loop;
end $$;

select d.email, d.password,
  (select jsonb_object_agg(cl.nombre, cu.saldo) from public.clientes cl join private.cuentas cu on cu.cliente_id = cl.id) as saldos
from fiado_demo_salida d;
