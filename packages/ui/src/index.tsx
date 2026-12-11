'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import QRCode from 'qrcode'
import {
  BookOpenCheck, HandCoins, PartyPopper, Sparkles, Star, Trophy, UserPlus, Users, Lock,
} from 'lucide-react'
import type { Logro } from '@fiado/types'

export { Logo } from './Logo'

export type EstadoRealtime = 'conectando' | 'conectado' | 'sync' | 'error'

export function IndicadorRealtime({ estado }: { estado: EstadoRealtime }) {
  const textos: Record<EstadoRealtime, string> = {
    conectando: 'Conectando…', conectado: 'En vivo', sync: 'Sincronizando…', error: 'Sin conexión en vivo',
  }
  return (
    <span className="realtime" data-estado={estado} role="status" aria-live="polite" data-testid="realtime">
      <span className="realtime-punto" aria-hidden="true" />
      {textos[estado]}
    </span>
  )
}

/** Muestra un valor y lo anima brevemente cada vez que cambia. */
export function ValorAnimado({ valor, children }: { valor: number | string; children: ReactNode }) {
  const [clave, setClave] = useState(0)
  const previo = useRef(valor)
  useEffect(() => {
    if (previo.current !== valor) { previo.current = valor; setClave((k) => k + 1) }
  }, [valor])
  return <span key={clave} className={clave ? 'pulso-valor' : undefined}>{children}</span>
}

export function Confeti({ activo }: { activo: boolean }) {
  const [piezas, setPiezas] = useState<{ id: number; left: number; delay: number; dur: number; color: string }[]>([])
  useEffect(() => {
    if (!activo) return
    const colores = ['#176B49', '#EAC36B', '#2FA36F', '#2B6CB0', '#F5F3EB', '#E2B54F']
    setPiezas(Array.from({ length: 90 }, (_, id) => ({
      id, left: Math.random() * 100, delay: Math.random() * 0.6, dur: 2.2 + Math.random() * 1.8,
      color: colores[id % colores.length]!,
    })))
    const t = setTimeout(() => setPiezas([]), 4600)
    return () => clearTimeout(t)
  }, [activo])
  if (!piezas.length) return null
  return (
    <div className="confeti" aria-hidden="true">
      {piezas.map((p) => (
        <i key={p.id} style={{ left: `${p.left}%`, background: p.color, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  )
}

export function CodigoQR({ valor, tamano = 200, etiqueta }: { valor: string; tamano?: number; etiqueta: string }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let vigente = true
    QRCode.toString(valor, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0F4D34', light: '#FFFFFF' } })
      .then((s) => { if (vigente) setSvg(s) })
      .catch(() => setSvg(''))
    return () => { vigente = false }
  }, [valor])
  return (
    <div className="qr-caja" style={{ width: tamano + 32 }}>
      {svg
        ? <div role="img" aria-label={etiqueta} data-testid="qr" style={{ width: tamano, height: tamano }} dangerouslySetInnerHTML={{ __html: svg }} />
        : <div className="esqueleto" style={{ width: tamano, height: tamano }} />}
    </div>
  )
}

export function BarraProgreso({ valor, tono, chica, etiqueta }: { valor: number; tono?: 'dorado'; chica?: boolean; etiqueta: string }) {
  const v = Math.max(0, Math.min(100, Math.round(valor)))
  return (
    <div className={`progreso${chica ? ' progreso-chico' : ''}`} data-tono={tono} role="progressbar"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={etiqueta}>
      <div style={{ width: `${v}%` }} />
    </div>
  )
}

const ICONOS = {
  'user-plus': UserPlus, party: PartyPopper, book: BookOpenCheck, users: Users,
  trophy: Trophy, sparkles: Sparkles, star: Star, 'hand-coins': HandCoins,
} as const

export function GrillaLogros({ logros }: { logros: Logro[] }) {
  return (
    <ul className="logros lista" data-testid="logros">
      {logros.map((l) => {
        const Icono = l.logrado ? ICONOS[l.icono] : Lock
        return (
          <li key={l.id} className="logro" data-logrado={l.logrado}>
            <span className="logro-icono" aria-hidden="true"><Icono size={22} /></span>
            <div style={{ flex: 1, minWidth: 0 }} className="pila-chica">
              <div>
                <p className="logro-titulo">{l.titulo}{l.logrado && <span className="sr-only"> (desbloqueado)</span>}</p>
                <p className="logro-desc">{l.descripcion}</p>
              </div>
              {!l.logrado && <BarraProgreso valor={(l.progreso / l.meta) * 100} chica tono="dorado" etiqueta={`Progreso de ${l.titulo}`} />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function Toast({ mensaje, onClose }: { mensaje: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!mensaje) return
    const t = setTimeout(onClose, 3200)
    return () => clearTimeout(t)
  }, [mensaje, onClose])
  if (!mensaje) return null
  return <div className="toast" role="status" aria-live="polite">{mensaje}</div>
}

/** Registra el service worker (sin caché de datos financieros). */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  }, [])
  return null
}
