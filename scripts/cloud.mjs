import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const env = process.env
const ref = env.FIADO_PROJECT_REF
const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!ref || !url || !key || !/^[a-z0-9]{20}$/.test(ref) ||
    url.replace(/\/$/, '') !== `https://${ref}.supabase.co` ||
    (key.startsWith('sb_') ? !key.startsWith('sb_publishable_') : !isAnonJwt(key))) {
  console.log('INF-07 a INF-20 e INF-26 BLOQUEADO configuración pública del destino ausente o inválida')
  process.exit(1)
}

function isAnonJwt(value) {
  try { return JSON.parse(Buffer.from(value.split('.')[1], 'base64url')).role === 'anon' }
  catch { return false }
}

const makeClient = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const merchant = makeClient()
const outsider = makeClient()
const guest = makeClient()

let currentCheck = '07'
async function check(id, run) {
  currentCheck = id
  const value = await run()
  console.log(`INF-${id} APROBADO`)
  return value
}

try {
  await check('07', async () => {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(10000),
    })
    assert.ok(response.ok)
    const settings = await response.json()
    assert.equal(settings.disable_signup, true)
    assert.equal(settings.external.anonymous_users ?? false, false)
  })
  await runCloudChecks()
} catch {
  console.log(`INF-${currentCheck} FALLIDO o bloqueado por un requisito de nube; revisa la guía local`)
  process.exitCode = 1
}

function data(result) {
  assert.equal(result.error, null)
  return result.data
}

async function login(client, email, password) {
  assert.ok(email && password)
  assert.ok(email.endsWith('@example.invalid'))
  const session = data(await client.auth.signInWithPassword({ email, password })).session
  assert.ok(session?.access_token)
  await client.realtime.setAuth(session.access_token)
}

function movement(client, id, type, amount, description = 'INF compra ficticia') {
  return client.rpc('registrar_movimiento', {
    p_cliente_id: id, p_tipo: type, p_monto: amount, p_descripcion: description,
  })
}

async function subscribe(channel, expectAuthorized) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Realtime timeout')), 12000)
    channel.subscribe((status, error) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(timer)
        if (expectAuthorized) resolve()
        else reject(new Error('Unauthorized subscription'))
      } else if (status === 'CHANNEL_ERROR') {
        clearTimeout(timer)
        if (!expectAuthorized && /unauthorized|permission|not authorized|forbidden/i.test(error?.message ?? '')) resolve()
        else reject(new Error('Unexpected channel error'))
      }
    }, 10000)
  })
}

async function runCloudChecks() {
  const observer = makeClient()
  const run = randomUUID()
  const clients = [merchant, outsider, observer]
  const topic = 'fiado:movimientos'
  const options = { config: { private: true } }
  let listener
  let deniedListener
  try {
    await check('16', async () => {
      await login(merchant, env.FIADO_ADMIN_EMAIL, env.FIADO_ADMIN_PASSWORD)
      await login(observer, env.FIADO_ADMIN_EMAIL, env.FIADO_ADMIN_PASSWORD)
      await login(outsider, env.FIADO_UNAUTHORIZED_EMAIL, env.FIADO_UNAUTHORIZED_PASSWORD)
      assert.notEqual(env.FIADO_ADMIN_EMAIL, env.FIADO_UNAUTHORIZED_EMAIL)
      data(await merchant.auth.getUser())
      const temporary = makeClient()
      try {
        await login(temporary, env.FIADO_ADMIN_EMAIL, env.FIADO_ADMIN_PASSWORD)
        data(await temporary.auth.signOut({ scope: 'local' }))
        assert.equal(data(await temporary.auth.getSession()).session, null)
        assert.ok((await temporary.auth.getUser()).error)
      } finally { temporary.realtime.disconnect() }
    })
    await check('08', async () => {
      data(await merchant.from('clientes').select('id', { head: true, count: 'exact' }))
    })
    await check('09', async () => {
      data(await merchant.from('clientes').select('id,nombre,codigo,creado_en').limit(0))
      data(await merchant.from('movimientos').select('id,cliente_id,tipo,monto,descripcion,creado_en').limit(0))
    })
    const create = async (name, suffix) => data(await merchant.rpc('crear_cliente', {
      p_nombre: name, p_codigo: 'INF-' + run + '-' + suffix,
    }).single())
    const first = await check('10', () => create('INF Don Juan ficticio', '1'))
    const second = await create('INF Cliente ficticio B', '2')
    const read = async (token) => data(await guest.rpc('consultar_cliente', { p_token: token }))
    await check('11', async () => {
      assert.ok(data(await movement(merchant, first.cliente_id, 'fiado', 2500, 'INF pan y leche')))
    })
    await check('12', async () => {
      assert.ok(data(await movement(merchant, first.cliente_id, 'abono', 1000)))
    })
    await check('13', async () => {
      const response = await read(first.token)
      assert.equal(response.saldo, 1500)
      assert.equal(response.movimientos.length, 2)
    })
    await check('14', async () => {
      for (const invalid of [0, -1]) {
        assert.equal((await movement(merchant, first.cliente_id, 'fiado', invalid)).error?.code, '23514')
      }
      assert.equal((await read(first.token)).saldo, 1500)
    })
    await check('15', async () => {
      assert.equal((await movement(merchant, first.cliente_id, 'abono', 1501)).error?.code, '23514')
    })
    await check('17', async () => {
      for (const table of ['clientes', 'movimientos']) {
        assert.equal((await guest.from(table).select('id').limit(1)).error?.code, '42501')
        assert.deepEqual(data(await outsider.from(table).select('id').limit(1)), [])
        assert.equal(data(await merchant.from(table).select('id').limit(1)).length, 1)
      }
    })
    await check('18', async () => {
      assert.equal((await movement(outsider, first.cliente_id, 'fiado', 1)).error?.code, '42501')
      assert.equal((await movement(guest, first.cliente_id, 'fiado', 1)).error?.code, '42501')
      assert.equal((await outsider.rpc('crear_cliente', {
        p_nombre: 'INF escritura denegada', p_codigo: run,
      })).error?.code, '42501')
      assert.equal((await merchant.from('movimientos').insert({
        cliente_id: first.cliente_id, tipo: 'fiado', monto: 1, descripcion: 'INF escritura directa',
      })).error?.code, '42501')
    })
    await check('19', async () => {
      const a = await read(first.token)
      const b = await read(second.token)
      assert.equal(a.cliente_id, first.cliente_id)
      assert.equal(b.cliente_id, second.cliente_id)
      assert.ok(a.movimientos.every(({ cliente_id }) => cliente_id === first.cliente_id))
      assert.deepEqual(b.movimientos, [])
      assert.equal((await guest.rpc('consultar_cliente', { p_token: '0'.repeat(64) })).error?.code, '42501')
    })
    await check('20', async () => {
      const events = []
      listener = observer.channel(topic, options).on('broadcast',
        { event: 'movimiento_registrado' }, ({ payload }) => events.push(payload))
      deniedListener = outsider.channel(topic, options).on('broadcast',
        { event: 'movimiento_registrado' }, () => {})
      await subscribe(listener, true)
      await subscribe(deniedListener, false)
      const id = data(await movement(merchant, second.cliente_id, 'fiado', 1))
      const deadline = Date.now() + 12000
      while (!events.some((event) => event.id === id) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      assert.deepEqual(events.find((event) => event.id === id), { id })
      assert.equal(await observer.removeChannel(listener), 'ok')
      listener = undefined
    })
    await check('26', async () => {
      const results = await Promise.all([
        movement(merchant, first.cliente_id, 'abono', 1000),
        movement(observer, first.cliente_id, 'abono', 1000),
      ])
      assert.equal(results.filter((result) => !result.error).length, 1)
      assert.equal(results.find((result) => result.error).error.code, '23514')
      const response = await read(first.token)
      assert.equal(response.saldo, 500)
      assert.equal(response.movimientos.length, 3)
      assert.equal(response.movimientos.reduce((saldo, m) =>
        saldo + (m.tipo === 'fiado' ? m.monto : -m.monto), 0), response.saldo)
    })
  } finally {
    if (listener) await observer.removeChannel(listener)
    if (deniedListener) await outsider.removeChannel(deniedListener)
    for (const client of clients) {
      try { await client.auth.signOut({ scope: 'local' }) }
      finally { client.realtime.disconnect() }
    }
  }
}
