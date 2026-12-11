export type TipoMovimiento = 'fiado' | 'abono'

export interface Movimiento {
  id: string
  cliente_id?: string
  tipo: TipoMovimiento
  monto: number
  descripcion: string
  creado_en: string
}

export interface MovimientoConCliente extends Movimiento {
  cliente_id: string
  clientes: { nombre: string } | null
}

export interface ResumenCliente {
  id: string
  nombre: string
  codigo: string
  creado_en: string
  saldo: number
  total_fiado: number
  total_abonado: number
  ultimo_movimiento: string | null
}

export interface CuentaCliente {
  nombre: string
  codigo: string
  topico: string
  saldo: number
  movimientos: Movimiento[]
}

export interface Logro {
  id: string
  titulo: string
  descripcion: string
  icono: 'user-plus' | 'party' | 'book' | 'users' | 'trophy' | 'sparkles' | 'star' | 'hand-coins'
  logrado: boolean
  progreso: number
  meta: number
}
