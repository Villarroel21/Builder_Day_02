import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Referencias literales para que Next.js inserte los valores públicos en el bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const URLS = {
  portal: (process.env.NEXT_PUBLIC_PORTAL_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  almacenero: (process.env.NEXT_PUBLIC_ALMACENERO_URL ?? 'http://localhost:3001').replace(/\/$/, ''),
  cliente: (process.env.NEXT_PUBLIC_CLIENTE_URL ?? 'http://localhost:3002').replace(/\/$/, ''),
}

export const NOMBRE_ALMACEN = process.env.NEXT_PUBLIC_ALMACEN_NOMBRE || 'Almacén Doña Rosa'

/** Enlace personal del cliente. El código va en el fragmento (#), que el navegador no envía al servidor. */
export const enlaceCliente = (codigo: string) => `${URLS.cliente}/cuenta#${codigo}`

let navegador: SupabaseClient | undefined
let invitado: SupabaseClient | undefined

/** Cliente con sesión persistente (portal del almacenero). */
export function supabaseNavegador(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Faltan variables públicas de Supabase')
  navegador ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fiado-almacenero' },
  })
  return navegador
}

/** Cliente sin sesión (portal del cliente: consulta por código mediante RPC). */
export function supabaseInvitado(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Faltan variables públicas de Supabase')
  invitado ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return invitado
}

export function mensajeError(error: unknown): string {
  const e = error as { code?: string; message?: string } | null
  if (!e) return 'Ocurrió un error inesperado.'
  if (e.code === '23514') {
    if (/saldo/i.test(e.message ?? '')) return 'El abono supera la deuda actual del cliente.'
    if (/nombre/i.test(e.message ?? '')) return 'El nombre es obligatorio.'
    return 'El monto debe ser un número entero mayor que cero.'
  }
  if (e.code === '42501') return 'No tienes permiso para esta operación o el código no es válido.'
  if (e.code === '22P02' || e.code === '22003') return 'El monto ingresado no es válido.'
  if (/invalid login credentials/i.test(e.message ?? '')) return 'Correo o contraseña incorrectos.'
  if (/fetch|network/i.test(e.message ?? '')) return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'
  return 'No se pudo completar la operación. Inténtalo de nuevo.'
}

export type { SupabaseClient }
