'use client'
import { use, useCallback, useEffect, useState } from 'react'
import { ArrowLeft, HandCoins, PartyPopper, ShoppingBasket } from 'lucide-react'
import type { CuentaCliente } from '@fiado/types'
import { BarraProgreso, Confeti, GrillaLogros, IndicadorRealtime, Logo, ValorAnimado, type EstadoRealtime } from '@fiado/ui'
import { NOMBRE_ALMACEN, mensajeError, supabaseInvitado } from '@fiado/supabase'
import { formatoCLP, formatoFechaHora, logrosCliente, normalizarCodigo, progresoCiclo, saludo, totales } from '@fiado/utils'

export default function Saldo({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo: crudo } = use(params)
  const codigo = normalizarCodigo(decodeURIComponent(crudo))
  const [cuenta, setCuenta] = useState<CuentaCliente | null>(null)
  const [error, setError] = useState('')
  const [estado, setEstado] = useState<EstadoRealtime>('conectando')
  const [fiesta, setFiesta] = useState(false)

  const cargar = useCallback(async () => {
    if (!codigo) { setError('El código no es válido.'); return }
    const { data, error: e } = await supabaseInvitado().rpc('consultar_por_codigo', { p_codigo: codigo })
    if (e) { setError(mensajeError(e)); return }
    setCuenta((previa) => {
      const nueva = data as CuentaCliente
      if (previa && previa.saldo > 0 && nueva.saldo === 0) setFiesta(true)
      return nueva
    })
  }, [codigo])

  useEffect(() => { void cargar() }, [cargar])

  // Realtime: canal privado del cliente; el aviso no trae montos, solo dispara una nueva consulta por RPC.
  const topico = cuenta?.topico
  useEffect(() => {
    if (!topico) return
    const sb = supabaseInvitado()
    const canal = sb.channel(topico, { config: { private: true } })
      .on('broadcast', { event: 'cuenta_actualizada' }, async () => {
        setEstado('sync'); await cargar(); setEstado('conectado')
      })
      .subscribe((s) => setEstado(s === 'SUBSCRIBED' ? 'conectado' : s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' ? 'error' : 'conectando'))
    return () => { void sb.removeChannel(canal) }
  }, [topico, cargar])

  useEffect(() => { if (fiesta) { const t = setTimeout(() => setFiesta(false), 5000); return () => clearTimeout(t) } }, [fiesta])

  const t = cuenta ? totales(cuenta.movimientos) : null
  const prog = cuenta ? progresoCiclo(cuenta.movimientos) : null

  return (
    <div className="papel" style={{ minHeight: '100vh' }}>
      <Confeti activo={fiesta} />
      <header className="barra">
        <div className="contenedor-angosto barra-interior">
          <a href="/" className="marca"><Logo size={34} /><span>Fiado Digital<small>{NOMBRE_ALMACEN}</small></span></a>
          {cuenta && <IndicadorRealtime estado={estado} />}
        </div>
      </header>
      <main className="contenedor-angosto pila" style={{ paddingTop: 20, paddingBottom: 48 }}>
        {error && (
          <div className="tarjeta tarjeta-pad pila entrar">
            <p className="alerta alerta-error" role="alert">{error}</p>
            <a className="btn btn-secundario" href="/#consulta"><ArrowLeft size={18} /> Probar otro código</a>
          </div>
        )}
        {!error && !cuenta && <div className="esqueleto" style={{ height: 220 }} aria-label="Cargando" />}
        {cuenta && t && prog && (
          <>
            <div className="entrar">
              <h1 style={{ fontSize: '1.7rem', color: 'var(--verde-oscuro)' }}>{saludo()}, {cuenta.nombre} 👋</h1>
              <p className="texto-suave">Tu libreta en {NOMBRE_ALMACEN}</p>
            </div>

            {cuenta.saldo === 0 ? (
              <section className="stat stat-hero entrar" data-testid="al-dia" style={{ textAlign: 'center' }}>
                <PartyPopper size={44} style={{ margin: '0 auto' }} />
                <p className="stat-valor" style={{ fontSize: '2.2rem' }}>¡Estás al día!</p>
                <p style={{ opacity: .9 }}>No debes nada. ¡Gracias por tu confianza, vecino!</p>
              </section>
            ) : (
              <section className="stat stat-hero entrar">
                <p className="stat-etiqueta">Tu deuda actual</p>
                <p className="stat-valor" data-testid="saldo"><ValorAnimado valor={cuenta.saldo}>{formatoCLP(cuenta.saldo)}</ValorAnimado></p>
                <div style={{ marginTop: 12 }} className="pila-chica">
                  <BarraProgreso valor={prog.porcentaje} tono="dorado" etiqueta="Progreso hacia tu cuenta saldada" />
                  <small style={{ opacity: .9, fontWeight: 700 }}>
                    {prog.porcentaje >= 50 ? '¡Vas muy bien! ' : ''}Llevas pagado el {prog.porcentaje} % de tu cuenta actual
                  </small>
                </div>
              </section>
            )}

            <div className="stats">
              <div className="stat"><p className="stat-etiqueta"><ShoppingBasket size={16} /> Compras fiadas</p><p className="stat-valor">{formatoCLP(t.fiado)}</p></div>
              <div className="stat"><p className="stat-etiqueta"><HandCoins size={16} /> Total abonado</p><p className="stat-valor">{formatoCLP(t.abonado)}</p></div>
            </div>

            <section className="tarjeta tarjeta-pad">
              <div className="titulo-seccion"><h2>Mis logros</h2></div>
              <GrillaLogros logros={logrosCliente(cuenta.movimientos)} />
            </section>

            <section className="tarjeta tarjeta-pad">
              <div className="titulo-seccion"><h2>Movimientos</h2><span className="texto-suave">{cuenta.movimientos.length}</span></div>
              {cuenta.movimientos.length === 0 ? <p className="vacio">Aún no hay movimientos.</p> : (
                <ul className="lista">
                  {cuenta.movimientos.map((m) => (
                    <li key={m.id} className="fila destello">
                      <span className="mov-icono" data-tipo={m.tipo}>{m.tipo === 'fiado' ? <ShoppingBasket size={20} /> : <HandCoins size={20} />}</span>
                      <div className="fila-cuerpo">
                        <p className="fila-titulo">{m.descripcion || (m.tipo === 'fiado' ? 'Compra fiada' : 'Abono')}</p>
                        <p className="fila-sub">{formatoFechaHora(m.creado_en)}</p>
                      </div>
                      <span className={`monto monto-${m.tipo}`}>{m.tipo === 'fiado' ? '+' : '−'}{formatoCLP(m.monto)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <p className="ayuda" style={{ textAlign: 'center' }}>Solo lectura. Tu código es personal: no lo compartas.</p>
          </>
        )}
      </main>
    </div>
  )
}
