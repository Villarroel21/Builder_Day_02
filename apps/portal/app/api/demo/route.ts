import { createClient } from '@supabase/supabase-js'

// Acceso demo: la contraseña vive solo en el servidor (variables sin NEXT_PUBLIC).
// Devuelve una sesión de la cuenta demo, limitada por RLS a los datos ficticios de este proyecto dedicado.
export const dynamic = 'force-dynamic'

export async function POST() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const email = process.env.FIADO_DEMO_EMAIL
  const password = process.env.FIADO_DEMO_PASSWORD
  if (!url || !key || !email || !password) return Response.json({ error: 'Demo no configurada' }, { status: 503 })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await sb.auth.signInWithPassword({ email, password })
  if (error || !data.session) return Response.json({ error: 'No se pudo abrir la demo' }, { status: 502 })
  return Response.json(
    { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
