// Aplica las migraciones en orden, crea la cuenta demo del almacenero y carga los clientes ficticios.
// Uso: node --env-file=.env.local scripts/aplicar-supabase.mjs
// Requiere SUPABASE_DB_URL (Session Pooler) y FIADO_DEMO_EMAIL / FIADO_DEMO_PASSWORD en .env.local (excluido de Git).
import pg from 'pg'
import { readdirSync, readFileSync } from 'node:fs'

const { SUPABASE_DB_URL, FIADO_DEMO_EMAIL, FIADO_DEMO_PASSWORD } = process.env
if (!SUPABASE_DB_URL || !FIADO_DEMO_EMAIL || !FIADO_DEMO_PASSWORD) {
  console.error('Faltan SUPABASE_DB_URL, FIADO_DEMO_EMAIL o FIADO_DEMO_PASSWORD en .env.local')
  process.exit(1)
}

const db = new pg.Client({ connectionString: SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await db.connect()

// Seguridad: el proyecto debe estar vacío o contener solo lo de Fiado Digital.
const ajenas = await db.query(`select count(*)::int n from information_schema.tables where table_schema = 'public' and table_name not in ('clientes', 'movimientos')`)
if (ajenas.rows[0].n > 0) { console.error('El esquema public tiene tablas ajenas: proyecto no dedicado. Abortando.'); process.exit(1) }
await db.query(`create schema if not exists fiado_meta`)
await db.query(`create table if not exists fiado_meta.migraciones (version text primary key, aplicada_en timestamptz default now())`)
await db.query(`revoke all on schema fiado_meta from public, anon, authenticated`)

const aplicadas = new Set((await db.query('select version from fiado_meta.migraciones')).rows.map((r) => r.version))
for (const archivo of readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()) {
  if (aplicadas.has(archivo)) { console.log('Ya aplicada', archivo); continue }
  const sql = readFileSync(`supabase/migrations/${archivo}`, 'utf8')
  await db.query(sql)
  await db.query('insert into fiado_meta.migraciones (version) values ($1)', [archivo])
  console.log('Aplicada', archivo)
}

// Cuenta demo del almacenero (datos ficticios). Contraseña cifrada con bcrypt por pgcrypto.
const existente = await db.query('select id from auth.users where email = $1', [FIADO_DEMO_EMAIL])
let usuarioId = existente.rows[0]?.id
if (!usuarioId) {
  const r = await db.query(`
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', $1,
      extensions.crypt($2, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"nombre":"Almacén demo"}', now(), now(), '', '', '', '')
    returning id`, [FIADO_DEMO_EMAIL, FIADO_DEMO_PASSWORD])
  usuarioId = r.rows[0].id
  await db.query(`
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), $1, $1::text, jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true), 'email', now(), now(), now())`,
    [usuarioId, FIADO_DEMO_EMAIL])
  console.log('Cuenta demo creada')
} else {
  await db.query(`update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')) where id = $1`, [usuarioId, FIADO_DEMO_PASSWORD])
  console.log('Cuenta demo existente: contraseña sincronizada')
}
await db.query('insert into private.almaceneros (usuario_id) values ($1) on conflict do nothing', [usuarioId])

// Clientes ficticios con códigos fijos de demostración. No duplica si ya existen.
const demo = [
  ['Don Juan', 'JUAN-DEMO-2500', [['fiado', 2500, 'Pan, leche y huevos'], ['abono', 1000, 'Abono en efectivo']]],
  ['Sra. Marta', 'MART-DEMO-4200', [['fiado', 2700, 'Aceite, arroz y fideos'], ['fiado', 1500, 'Té y azúcar']]],
  ['Pedro', 'PEDR-DEMO-0800', [['fiado', 800, 'Marraqueta y palta']]],
  ['María', 'MARI-DEMO-3000', [['fiado', 3000, 'Detergente y cloro'], ['abono', 3000, 'Pago total']]],
  ['Don Carlos', 'CARL-DEMO-1500', [['fiado', 9000, 'Gas licuado'], ['fiado', 6000, 'Bebidas y pan'], ['abono', 5000, 'Abono quincena']]],
  ['Camila', 'CAMI-DEMO-6500', [['fiado', 5500, 'Pañales y leche'], ['fiado', 3000, 'Frutas y verduras'], ['abono', 2000, 'Abono transferencia']]],
]
for (const [nombre, codigo, movimientos] of demo) {
  const ya = await db.query('select id from public.clientes where codigo = $1', [codigo])
  if (ya.rows.length) { console.log('Ya existe', nombre); continue }
  await db.query('begin')
  const c = await db.query('insert into public.clientes (nombre, codigo) values ($1, $2) returning id', [nombre, codigo])
  const id = c.rows[0].id
  await db.query(`insert into private.cuentas (cliente_id, token_hash) values ($1, sha256(convert_to(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'UTF8')))`, [id])
  for (const [tipo, monto, descripcion] of movimientos) {
    await db.query('insert into public.movimientos (cliente_id, tipo, monto, descripcion) values ($1, $2, $3, $4)', [id, tipo, monto, descripcion])
  }
  await db.query('commit')
  console.log('Cliente demo', nombre)
}

const saldos = await db.query(`select c.nombre, cu.saldo from public.clientes c join private.cuentas cu on cu.cliente_id = c.id where c.codigo like '%-DEMO-%' order by c.nombre`)
console.table(saldos.rows)
await db.end()
