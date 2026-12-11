'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, HandCoins, LogOut, MessageCircle, Plus, Search, ShoppingBasket, Users, Wallet, X } from 'lucide-react'
import type { MovimientoConCliente, ResumenCliente, TipoMovimiento } from '@fiado/types'
import { CodigoQR, Confeti, GrillaLogros, IndicadorRealtime, Logo, Toast, ValorAnimado, type EstadoRealtime } from '@fiado/ui'
import { NOMBRE_ALMACEN, enlaceCliente, mensajeError, supabaseNavegador } from '@fiado/supabase'
import { formatoCLP, formatoFechaHora, iniciales, logrosAlmacenero, nivelGestion, parsearMonto, uuid } from '@fiado/utils'


export default function Almacen() {
  const [sesion, setSesion] = useState<'cargando' | 'fuera' | 'dentro'>('cargando')
  useEffect(() => {
    const sb = supabaseNavegador()
    void sb.auth.getSession().then(({ data }) => setSesion(data.session ? 'dentro' : 'fuera'))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s ? 'dentro' : 'fuera'))
    return () => data.subscription.unsubscribe()
  }, [])
  if (sesion === 'cargando') return <div className="papel" style={{ minHeight: '100vh' }} />
  return sesion === 'dentro' ? <Panel /> : <Login />
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  async function entrarDemo() {
    setCargando(true); setError('')
    const r = await fetch('/api/demo', { method: 'POST' })
    const s = r.ok ? await r.json() as { access_token: string; refresh_token: string } : null
    const { error: err } = s ? await supabaseNavegador().auth.setSession(s) : { error: new Error('demo') }
    if (err) setError('No se pudo abrir la demo. Inténtalo de nuevo.')
    setCargando(false)
  }
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo')) void entrarDemo()
  }, [])
  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setCargando(true); setError('')
    const { error: err } = await supabaseNavegador().auth.signInWithPassword({ email, password })
    if (err) setError(mensajeError(err))
    setCargando(false)
  }
  return (
    <main className="papel" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <form onSubmit={entrar} className="tarjeta tarjeta-pad pila entrar" style={{ width: '100%', maxWidth: 420 }}>
        <a href="/" className="marca"><Logo size={44} /><span>Fiado Digital<small>Portal del almacenero</small></span></a>
        <div className="campo"><label htmlFor="email">Correo</label>
          <input id="email" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="campo"><label htmlFor="pass">Contraseña</label>
          <input id="pass" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <p className="alerta alerta-error" role="alert">{error}</p>}
        <button className="btn btn-primario btn-bloque" disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="btn btn-dorado btn-bloque" disabled={cargando} onClick={() => void entrarDemo()}>
          Usar cuenta demo (datos ficticios)
        </button>
      </form>
    </main>
  )
}

function Panel() {
  const sb = supabaseNavegador()
  const [clientes, setClientes] = useState<ResumenCliente[]>([])
  const [movs, setMovs] = useState<MovimientoConCliente[]>([])
  const [cargado, setCargado] = useState(false)
  const [estado, setEstado] = useState<EstadoRealtime>('conectando')
  const [busqueda, setBusqueda] = useState('')
  const [fichaId, setFichaId] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [fiesta, setFiesta] = useState(false)

  const cargar = useCallback(async () => {
    const [r, m] = await Promise.all([
      sb.rpc('resumen_clientes'),
      sb.from('movimientos').select('id,cliente_id,tipo,monto,descripcion,creado_en,clientes(nombre)').order('creado_en', { ascending: false }).limit(200),
    ])
    if (!r.error) setClientes(r.data as ResumenCliente[])
    if (!m.error) setMovs(m.data as unknown as MovimientoConCliente[])
    setCargado(true)
  }, [sb])

  useEffect(() => { void cargar() }, [cargar])

  // Realtime: aviso privado (solo almaceneros autorizados por RLS en realtime.messages).
  useEffect(() => {
    let canal: ReturnType<typeof sb.channel> | undefined
    void sb.auth.getSession().then(async ({ data }) => {
      if (data.session) await sb.realtime.setAuth(data.session.access_token)
      canal = sb.channel('fiado:movimientos', { config: { private: true } })
        .on('broadcast', { event: 'movimiento_registrado' }, async () => { setEstado('sync'); await cargar(); setEstado('conectado') })
        .subscribe((s) => setEstado(s === 'SUBSCRIBED' ? 'conectado' : s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' ? 'error' : 'conectando'))
    })
    return () => { if (canal) void sb.removeChannel(canal) }
  }, [sb, cargar])

  const pendiente = clientes.reduce((a, c) => a + c.saldo, 0)
  const totalFiado = clientes.reduce((a, c) => a + c.total_fiado, 0)
  const totalAbonado = clientes.reduce((a, c) => a + c.total_abonado, 0)
  const conDeuda = clientes.filter((c) => c.saldo > 0).length
  const logros = logrosAlmacenero(clientes, movs.filter((m) => m.tipo === 'abono').length)
  const nivel = nivelGestion(logros)
  const filtrados = useMemo(() => clientes.filter((c) => c.nombre.toLowerCase().includes(busqueda.toLowerCase())), [clientes, busqueda])
  const ficha = clientes.find((c) => c.id === fichaId) ?? null

  return (
    <div className="papel" style={{ minHeight: '100vh' }}>
      <Confeti activo={fiesta} />
      <header className="barra">
        <div className="contenedor barra-interior">
          <a href="/" className="marca"><Logo size={36} /><span>Fiado Digital<small>{NOMBRE_ALMACEN}</small></span></a>
          <div className="fila-flex">
            <IndicadorRealtime estado={estado} />
            <button className="btn btn-fantasma btn-icono" aria-label="Cerrar sesión" onClick={() => void sb.auth.signOut()}><LogOut size={20} /></button>
          </div>
        </div>
      </header>

      <main className="contenedor pila" style={{ paddingTop: 20, paddingBottom: 48 }}>
        <div className="stats">
          <div className="stat stat-hero">
            <p className="stat-etiqueta"><Wallet size={16} /> Total por cobrar</p>
            <p className="stat-valor" data-testid="pendiente"><ValorAnimado valor={pendiente}>{formatoCLP(pendiente)}</ValorAnimado></p>
            <p style={{ opacity: .85, fontWeight: 600 }}>Nivel {nivel.nivel}: {nivel.nombre} · {nivel.obtenidos}/{nivel.total} logros</p>
          </div>
          <div className="stat"><p className="stat-etiqueta"><ShoppingBasket size={16} /> Fiado histórico</p><p className="stat-valor">{formatoCLP(totalFiado)}</p></div>
          <div className="stat"><p className="stat-etiqueta"><HandCoins size={16} /> Abonado histórico</p><p className="stat-valor">{formatoCLP(totalAbonado)}</p></div>
          <div className="stat"><p className="stat-etiqueta"><Users size={16} /> Clientes</p><p className="stat-valor">{clientes.length}</p></div>
          <div className="stat"><p className="stat-etiqueta">Con deuda / al día</p><p className="stat-valor">{conDeuda} / {clientes.length - conDeuda}</p></div>
        </div>

        <div className="grilla-2">
          <section className="tarjeta tarjeta-pad">
            <div className="titulo-seccion">
              <h2>Clientes</h2>
              <button className="btn btn-primario btn-chico" onClick={() => setNuevo(true)}><Plus size={18} /> Nuevo cliente</button>
            </div>
            <div className="input-monto" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '1rem' }}><Search size={18} /></span>
              <input className="input" placeholder="Buscar cliente" aria-label="Buscar cliente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            {!cargado ? <div className="esqueleto" style={{ height: 200 }} /> : filtrados.length === 0 ? (
              <div className="vacio"><span className="vacio-icono"><Users /></span>Aún no hay clientes. ¡Registra el primero!</div>
            ) : (
              <ul className="lista">
                {filtrados.map((c) => (
                  <li key={c.id}>
                    <button className="fila fila-link" style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setFichaId(c.id)}>
                      <span className="avatar" data-deuda={c.saldo > 0}>{iniciales(c.nombre)}</span>
                      <span className="fila-cuerpo">
                        <span className="fila-titulo" style={{ display: 'block' }}>{c.nombre}</span>
                        <span className={`chip ${c.saldo > 0 ? 'chip-deuda' : 'chip-al-dia'}`}>{c.saldo > 0 ? 'Con deuda' : 'Al día'}</span>
                      </span>
                      <span className="monto">{formatoCLP(c.saldo)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="pila">
            <section className="tarjeta tarjeta-pad">
              <div className="titulo-seccion"><h2>Últimos movimientos</h2></div>
              {movs.length === 0 ? <p className="vacio">Sin movimientos todavía.</p> : (
                <ul className="lista">
                  {movs.slice(0, 8).map((m) => (
                    <li key={m.id} className="fila destello">
                      <span className="mov-icono" data-tipo={m.tipo}>{m.tipo === 'fiado' ? <ShoppingBasket size={18} /> : <HandCoins size={18} />}</span>
                      <div className="fila-cuerpo">
                        <p className="fila-titulo">{m.clientes?.nombre ?? 'Cliente'}</p>
                        <p className="fila-sub">{m.descripcion || m.tipo} · {formatoFechaHora(m.creado_en)}</p>
                      </div>
                      <span className={`monto monto-${m.tipo}`}>{m.tipo === 'fiado' ? '+' : '−'}{formatoCLP(m.monto)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="tarjeta tarjeta-pad">
              <div className="titulo-seccion"><h2>Logros del almacén</h2></div>
              <GrillaLogros logros={logros} />
            </section>
          </div>
        </div>
      </main>

      {nuevo && <NuevoCliente onClose={() => setNuevo(false)} onCreado={async (id) => { setNuevo(false); await cargar(); setFichaId(id); setToast('Cliente creado') }} />}
      {ficha && (
        <Ficha cliente={ficha} movimientos={movs.filter((m) => m.cliente_id === ficha.id)} onClose={() => setFichaId(null)}
          onGuardado={async (msg, saldado) => { await cargar(); setToast(msg); if (saldado) setFiesta(true) }} />
      )}
      <Toast mensaje={toast} onClose={() => setToast(null)} />
    </div>
  )
}

function Hoja({ titulo, onClose, children }: { titulo: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="velo" onClick={onClose}>
      <div className="hoja pila" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <div className="titulo-seccion" style={{ marginBottom: 0 }}>
          <h2>{titulo}</h2>
          <button className="btn btn-fantasma btn-icono" aria-label="Cerrar" onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function NuevoCliente({ onClose, onCreado }: { onClose: () => void; onCreado: (id: string) => void }) {
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function crear(e: React.FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) { setError('El nombre es obligatorio.'); return }
    setEnviando(true)
    const { data, error: err } = await supabaseNavegador().rpc('crear_cliente_simple', { p_nombre: nombre.trim() }).single()
    setEnviando(false)
    if (err) { setError(mensajeError(err)); return }
    onCreado((data as { cliente_id: string }).cliente_id)
  }
  return (
    <Hoja titulo="Nuevo cliente" onClose={onClose}>
      <form onSubmit={crear} className="pila">
        <div className="campo"><label htmlFor="nombre">Nombre</label>
          <input id="nombre" className="input" autoFocus maxLength={160} value={nombre} onChange={(e) => { setNombre(e.target.value); setError('') }} placeholder="Ej: Don Juan" /></div>
        <p className="ayuda">Se generan automáticamente su código personal, enlace y QR.</p>
        {error && <p className="alerta alerta-error" role="alert">{error}</p>}
        <button className="btn btn-primario btn-bloque" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cliente'}</button>
      </form>
    </Hoja>
  )
}

function Ficha({ cliente, movimientos, onClose, onGuardado }: {
  cliente: ResumenCliente; movimientos: MovimientoConCliente[]; onClose: () => void; onGuardado: (msg: string, saldado: boolean) => void
}) {
  const [tipo, setTipo] = useState<TipoMovimiento | null>(null)
  const enlace = enlaceCliente(cliente.codigo)
  return (
    <Hoja titulo={cliente.nombre} onClose={onClose}>
      {tipo ? <Operacion cliente={cliente} tipo={tipo} onCancel={() => setTipo(null)} onOk={(msg, saldado) => { setTipo(null); onGuardado(msg, saldado) }} /> : (
        <>
          <div className="stat stat-hero">
            <p className="stat-etiqueta">Saldo</p>
            <p className="stat-valor" data-testid="saldo-ficha"><ValorAnimado valor={cliente.saldo}>{formatoCLP(cliente.saldo)}</ValorAnimado></p>
            <p style={{ opacity: .85 }}>Fiado {formatoCLP(cliente.total_fiado)} · Abonado {formatoCLP(cliente.total_abonado)}</p>
          </div>
          <div className="stats">
            <button className="btn btn-dorado" onClick={() => setTipo('fiado')}><ShoppingBasket size={20} /> Fiado</button>
            <button className="btn btn-abono" onClick={() => setTipo('abono')} disabled={cliente.saldo === 0}><HandCoins size={20} /> Abono</button>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
            <CodigoQR valor={enlace} tamano={180} etiqueta={`Código QR de ${cliente.nombre}`} />
            <p className="codigo-mono" data-testid="codigo">{cliente.codigo}</p>
            <div className="fila-flex" style={{ justifyContent: 'center' }}>
              <button className="btn btn-secundario btn-chico" onClick={() => void navigator.clipboard.writeText(enlace)}><Copy size={16} /> Copiar enlace</button>
              <a className="btn btn-secundario btn-chico" target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(`Hola ${cliente.nombre}, revisa tu cuenta en ${NOMBRE_ALMACEN}: ${enlace}`)}`}>
                <MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
          <div>
            <h3 style={{ marginBottom: 6 }}>Historial</h3>
            {movimientos.length === 0 ? <p className="texto-suave">Sin movimientos.</p> : (
              <ul className="lista">
                {movimientos.map((m) => (
                  <li key={m.id} className="fila">
                    <div className="fila-cuerpo"><p className="fila-titulo">{m.descripcion || m.tipo}</p><p className="fila-sub">{formatoFechaHora(m.creado_en)}</p></div>
                    <span className={`monto monto-${m.tipo}`}>{m.tipo === 'fiado' ? '+' : '−'}{formatoCLP(m.monto)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Hoja>
  )
}

function Operacion({ cliente, tipo, onCancel, onOk }: {
  cliente: ResumenCliente; tipo: TipoMovimiento; onCancel: () => void; onOk: (msg: string, saldado: boolean) => void
}) {
  const [texto, setTexto] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [operacionId] = useState(uuid) // idempotencia: un reintento no duplica el movimiento
  const monto = parsearMonto(texto)
  const resultado = monto === null ? null : tipo === 'fiado' ? cliente.saldo + monto : cliente.saldo - monto
  const excede = resultado !== null && resultado < 0

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (monto === null) { setError('Ingresa un monto entero mayor que cero.'); return }
    if (excede) { setError('El abono supera la deuda actual.'); return }
    setEnviando(true)
    const { error: err } = await supabaseNavegador().rpc('registrar_operacion', {
      p_operacion_id: operacionId, p_cliente_id: cliente.id, p_tipo: tipo, p_monto: monto, p_descripcion: descripcion,
    })
    setEnviando(false)
    if (err) { setError(mensajeError(err)); return }
    onOk(tipo === 'fiado' ? 'Fiado registrado' : resultado === 0 ? '¡Cuenta saldada! 🎉' : 'Abono registrado', resultado === 0 && tipo === 'abono')
  }

  return (
    <form onSubmit={guardar} className="pila">
      <h3>{tipo === 'fiado' ? 'Registrar fiado' : 'Registrar abono'}</h3>
      <div className="campo"><label htmlFor="monto">Monto (CLP)</label>
        <div className="input-monto"><span>$</span>
          <input id="monto" className="input input-grande" inputMode="numeric" autoFocus value={texto} onChange={(e) => { setTexto(e.target.value); setError('') }} placeholder="0" /></div></div>
      {tipo === 'abono' && cliente.saldo > 0 && (
        <button type="button" className="btn btn-secundario btn-chico" onClick={() => setTexto(String(cliente.saldo))}>Pagar todo ({formatoCLP(cliente.saldo)})</button>
      )}
      <div className="campo"><label htmlFor="desc">Descripción</label>
        <input id="desc" className="input" maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
          placeholder={tipo === 'fiado' ? 'Ej: Pan, leche y huevos' : 'Ej: Abono en efectivo'} /></div>
      <div className="resumen-op" aria-live="polite">
        <div><span>{tipo === 'fiado' ? 'Saldo anterior' : 'Deuda anterior'}</span><b>{formatoCLP(cliente.saldo)}</b></div>
        <div><span>{tipo === 'fiado' ? 'Nueva compra' : 'Monto recibido'}</span><b>{monto ? `${tipo === 'fiado' ? '+' : '−'}${formatoCLP(monto)}` : '—'}</b></div>
        <div className="total"><span>{tipo === 'fiado' ? 'Saldo resultante' : 'Deuda resultante'}</span><b>{resultado === null ? '—' : formatoCLP(resultado)}</b></div>
      </div>
      {(error || excede) && <p className="alerta alerta-error" role="alert">{error || 'El abono supera la deuda actual.'}</p>}
      <div className="stats">
        <button type="button" className="btn btn-secundario" onClick={onCancel}>Cancelar</button>
        <button className={`btn ${tipo === 'fiado' ? 'btn-dorado' : 'btn-abono'}`} disabled={enviando || monto === null || excede}>{enviando ? 'Guardando…' : 'Confirmar'}</button>
      </div>
    </form>
  )
}
