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

async function runCloudChecks() {
  // Las verificaciones transaccionales se incorporan con las migraciones.
}
