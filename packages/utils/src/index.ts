import type { Logro, Movimiento, ResumenCliente } from '@fiado/types'

const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const fecha = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago', day: '2-digit', month: 'short', year: 'numeric',
})
const fechaHora = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
})

export const formatoCLP = (monto: number): string => clp.format(monto)
export const formatoFecha = (iso: string): string => fecha.format(new Date(iso))
export const formatoFechaHora = (iso: string): string => fechaHora.format(new Date(iso))

/** Convierte lo escrito por el usuario a un entero positivo en CLP, o null si no es válido. */
export function parsearMonto(texto: string): number | null {
  const limpio = texto.replace(/[$\s.]/g, '')
  if (!/^\d+$/.test(limpio)) return null
  const valor = Number(limpio)
  if (!Number.isSafeInteger(valor) || valor <= 0 || valor > 2_000_000_000) return null
  return valor
}

/** Normaliza un código personal al formato XXXX-XXXX-XXXX, o null. */
export function normalizarCodigo(texto: string): string | null {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (limpio.length !== 12) return null
  return `${limpio.slice(0, 4)}-${limpio.slice(4, 8)}-${limpio.slice(8)}`
}

export function iniciales(nombre: string): string {
  return nombre.replace(/^(don|doña|sra\.?|sr\.?)\s+/i, '').split(/\s+/).filter(Boolean)
    .slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

export function saludo(): string {
  const hora = Number(new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago', hour: 'numeric', hour12: false,
  }).format(new Date()))
  if (hora < 12) return 'Buenos días'
  if (hora < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export function totales(movimientos: Movimiento[]) {
  let fiado = 0
  let abonado = 0
  for (const m of movimientos) {
    if (m.tipo === 'fiado') fiado += m.monto
    else abonado += m.monto
  }
  return { fiado, abonado, saldo: fiado - abonado }
}

/**
 * Progreso del ciclo actual de deuda: desde la última vez que el saldo quedó en cero.
 * Solo premia el pago; nunca suma por endeudarse.
 */
export function progresoCiclo(movimientos: Movimiento[]) {
  const ordenados = [...movimientos].sort((a, b) => a.creado_en.localeCompare(b.creado_en))
  let saldo = 0
  let fiadoCiclo = 0
  let pagadoCiclo = 0
  let deudasSaldadas = 0
  for (const m of ordenados) {
    if (m.tipo === 'fiado') {
      if (saldo === 0) { fiadoCiclo = 0; pagadoCiclo = 0 }
      saldo += m.monto
      fiadoCiclo += m.monto
    } else {
      saldo -= m.monto
      pagadoCiclo += m.monto
      if (saldo === 0) deudasSaldadas++
    }
  }
  const porcentaje = fiadoCiclo === 0 ? 100 : Math.round((pagadoCiclo / fiadoCiclo) * 100)
  return { saldo, fiadoCiclo, pagadoCiclo, porcentaje: saldo === 0 ? 100 : porcentaje, deudasSaldadas }
}

export function logrosCliente(movimientos: Movimiento[]): Logro[] {
  const abonos = movimientos.filter((m) => m.tipo === 'abono')
  const { deudasSaldadas, porcentaje } = progresoCiclo(movimientos)
  const logros: Logro[] = [
    { id: 'primer-abono', titulo: 'Primer abono', descripcion: 'Diste el primer paso para ponerte al día.',
      icono: 'hand-coins', logrado: abonos.length >= 1, progreso: Math.min(abonos.length, 1), meta: 1 },
    { id: 'mitad', titulo: 'Mitad del camino', descripcion: 'Pagaste al menos la mitad de tu cuenta actual.',
      icono: 'star', logrado: porcentaje >= 50 && movimientos.length > 0, progreso: Math.min(porcentaje, 50), meta: 50 },
    { id: 'al-dia', titulo: 'Cuenta saldada', descripcion: 'Dejaste tu libreta en cero.',
      icono: 'trophy', logrado: deudasSaldadas >= 1, progreso: Math.min(deudasSaldadas, 1), meta: 1 },
    { id: 'cliente-confiable', titulo: 'Vecino de confianza', descripcion: 'Saldaste tu cuenta tres veces.',
      icono: 'sparkles', logrado: deudasSaldadas >= 3, progreso: Math.min(deudasSaldadas, 3), meta: 3 },
  ]
  return logros
}

export function logrosAlmacenero(clientes: ResumenCliente[], abonosRegistrados: number): Logro[] {
  const alDia = clientes.filter((c) => c.saldo === 0 && c.total_fiado > 0).length
  const saldados = clientes.filter((c) => c.total_fiado > 0 && c.saldo === 0).length
  const conMovimientos = clientes.filter((c) => c.total_fiado > 0).length
  return [
    { id: 'primer-cliente', titulo: 'Primer cliente', descripcion: 'Registraste tu primer cliente en la libreta digital.',
      icono: 'user-plus', logrado: clientes.length >= 1, progreso: Math.min(clientes.length, 1), meta: 1 },
    { id: 'primera-saldada', titulo: 'Primera deuda saldada', descripcion: 'Un cliente dejó su cuenta en cero.',
      icono: 'party', logrado: saldados >= 1, progreso: Math.min(saldados, 1), meta: 1 },
    { id: 'libreta-organizada', titulo: 'Libreta organizada', descripcion: 'Cinco clientes con su cuenta registrada.',
      icono: 'book', logrado: conMovimientos >= 5, progreso: Math.min(conMovimientos, 5), meta: 5 },
    { id: 'cinco-al-dia', titulo: 'Cinco clientes al día', descripcion: 'Cinco clientes saldaron su cuenta.',
      icono: 'users', logrado: alDia >= 5, progreso: Math.min(alDia, 5), meta: 5 },
    { id: 'cobrador', titulo: 'Cuentas claras', descripcion: 'Registraste diez abonos.',
      icono: 'hand-coins', logrado: abonosRegistrados >= 10, progreso: Math.min(abonosRegistrados, 10), meta: 10 },
  ]
}

export function nivelGestion(logros: Logro[]) {
  const obtenidos = logros.filter((l) => l.logrado).length
  const niveles = ['Libreta nueva', 'Libreta en marcha', 'Almacén ordenado', 'Almacén modelo', 'Maestro del fiado', 'Leyenda del barrio']
  return { nivel: obtenidos + 1, nombre: niveles[Math.min(obtenidos, niveles.length - 1)]!, obtenidos, total: logros.length }
}

export function uuid(): string {
  return crypto.randomUUID()
}
