import { ArrowRight, BookX, Calculator, Database, HeartHandshake, QrCode, Radio, ShieldCheck, Smartphone, Store, Trophy, Zap } from 'lucide-react'
import { Logo } from '@fiado/ui/Logo'
import { URLS } from '@fiado/supabase'
import { ConsultaCodigo } from './ConsultaCodigo'
import styles from './landing.module.css'

const DEMO_CODIGOS = [
  { nombre: 'Don Juan', codigo: 'JUAN-DEMO-2500' },
  { nombre: 'María', codigo: 'MARI-DEMO-3000' },
  { nombre: 'Don Carlos', codigo: 'CARL-DEMO-1500' },
]

export default function Inicio() {
  return (
    <div className="papel">
      <header className="barra">
        <div className="contenedor barra-interior">
          <a href="/" className="marca"><Logo size={38} /> Fiado Digital</a>
          <nav className="fila-flex" aria-label="Accesos">
            <a className="btn btn-fantasma btn-chico" href={URLS.cliente}>Soy cliente</a>
            <a className="btn btn-primario btn-chico" href={URLS.almacenero}>Soy almacenero</a>
          </nav>
        </div>
      </header>

      <main>
        <section className={`contenedor ${styles.hero}`}>
          <div className={`${styles.heroTexto} entrar`}>
            <span className={styles.etiqueta}><Zap size={16} /> Hecho con Supabase Realtime</span>
            <h1 className={styles.titulo}>La libreta de tu barrio, <span>ahora digital.</span></h1>
            <p className={styles.bajada}>
              El almacenero anota fiados y abonos desde el celular. El cliente ve su cuenta con un código QR,
              actualizada al instante. Cuentas claras, vecinos tranquilos.
            </p>
            <div className="fila-flex">
              <a className="btn btn-primario" href={URLS.almacenero}><Store size={20} /> Entrar como almacenero</a>
              <a className="btn btn-dorado" href={URLS.cliente}><QrCode size={20} /> Ver mi cuenta</a>
            </div>
          </div>
          <div className={`${styles.mock} entrar`} aria-hidden="true">
            <div className={styles.telefono}>
              <p className={styles.mockSaludo}>Hola, Don Juan 👋</p>
              <p className={styles.mockAlmacen}>Almacén Doña Rosa</p>
              <div className={styles.mockSaldo}>
                <small>Tu deuda actual</small>
                <strong>$1.500</strong>
                <div className="progreso progreso-chico"><div style={{ width: '40%' }} /></div>
                <small>Llevas pagado el 40 %</small>
              </div>
              <div className={styles.mockMov}><span>🥖 Pan y leche</span><b className="monto-fiado">+$2.500</b></div>
              <div className={styles.mockMov}><span>💵 Abono</span><b className="monto-abono">−$1.000</b></div>
              <span className={`realtime ${styles.mockVivo}`} data-estado="conectado"><span className="realtime-punto" />En vivo</span>
            </div>
          </div>
        </section>

        <section className={`contenedor ${styles.seccion}`}>
          <div className={styles.problema}>
            <div className="tarjeta tarjeta-pad">
              <BookX size={32} color="#b4412f" />
              <h2>El problema</h2>
              <p className="texto-suave">La libreta de papel se pierde, se moja, tiene sumas con errores y el cliente nunca sabe cuánto debe. Eso genera desconfianza y discusiones.</p>
            </div>
            <div className="tarjeta tarjeta-pad">
              <HeartHandshake size={32} color="#176B49" />
              <h2>La solución</h2>
              <p className="texto-suave">Una libreta compartida: el almacén registra y el cliente consulta. Los dos ven el mismo saldo, calculado por la base de datos, en tiempo real.</p>
            </div>
          </div>
        </section>

        <section className={`contenedor ${styles.seccion}`}>
          <h2 className={styles.h2}>¿Cómo funciona?</h2>
          <ol className={styles.pasos}>
            <li><span>1</span><Store /><b>Registra al cliente</b><p>Solo con su nombre. Se genera un código personal y un QR.</p></li>
            <li><span>2</span><Calculator /><b>Anota fiados y abonos</b><p>Montos en pesos, con vista previa del saldo antes de confirmar.</p></li>
            <li><span>3</span><QrCode /><b>El cliente escanea</b><p>Sin crear cuenta: abre su libreta con el QR o el código.</p></li>
            <li><span>4</span><Radio /><b>Todo en vivo</b><p>Cada movimiento aparece al instante en ambos celulares.</p></li>
          </ol>
        </section>

        <section className={`contenedor ${styles.seccion} ${styles.beneficios}`}>
          <div className="tarjeta tarjeta-pad">
            <h2 className={styles.h3}><Store size={22} /> Para el almacenero</h2>
            <ul>
              <li>Total por cobrar y clientes al día de un vistazo.</li>
              <li>Abonos validados: nunca más pagos mayores que la deuda.</li>
              <li>Historial que no se borra ni se altera.</li>
              <li>Logros y niveles para mantener la libreta ordenada.</li>
            </ul>
          </div>
          <div className="tarjeta tarjeta-pad">
            <h2 className={styles.h3}><Smartphone size={22} /> Para el cliente</h2>
            <ul>
              <li>Consulta tu deuda cuando quieras, sin contraseñas.</li>
              <li>Cada compra con fecha y descripción.</li>
              <li>Barra de progreso hacia tu cuenta saldada.</li>
              <li>¡Celebración cuando quedas al día! 🎉</li>
            </ul>
          </div>
        </section>

        <section className={`contenedor ${styles.seccion}`} id="consulta">
          <div className={`tarjeta tarjeta-pad ${styles.consulta}`}>
            <div>
              <h2 className={styles.h2}>Consulta tu cuenta</h2>
              <p className="texto-suave">Escribe el código personal que te entregó tu almacén.</p>
            </div>
            <ConsultaCodigo urlCliente={URLS.cliente} />
          </div>
        </section>

        <section className={`contenedor ${styles.seccion}`} id="demo">
          <div className={styles.demo}>
            <div>
              <span className={styles.etiqueta}><Trophy size={16} /> Demo Builder Day</span>
              <h2 className={styles.h2}>Pruébalo ahora con datos ficticios</h2>
              <p>Abre el almacén demo en un dispositivo y la cuenta de un cliente en otro. Registra un abono y mira cómo cambia el saldo al instante.</p>
              <a className="btn btn-dorado" href={`${URLS.almacenero}/login?demo=1`}>Entrar al almacén demo <ArrowRight size={18} /></a>
            </div>
            <ul className={styles.demoLista}>
              {DEMO_CODIGOS.map((d) => (
                <li key={d.codigo}>
                  <a href={`${URLS.cliente}/cuenta#${d.codigo}`}>
                    <b>{d.nombre}</b><span className="codigo-mono">{d.codigo}</span><ArrowRight size={18} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`contenedor ${styles.seccion}`}>
          <div className={styles.tech}>
            <span><Database size={18} /> Supabase Database</span>
            <span><ShieldCheck size={18} /> Auth + RLS</span>
            <span><Radio size={18} /> Realtime</span>
            <span><Smartphone size={18} /> PWA</span>
          </div>
        </section>
      </main>

      <footer className={styles.pie}>
        <div className="contenedor">
          <p><b>Fiado Digital</b> · La libreta de tu barrio, ahora digital.</p>
          <p className="texto-suave">Proyecto para Supabase Builder Day Santiago. Solo registra movimientos: no procesa dinero real. Datos de demostración ficticios.</p>
        </div>
      </footer>
    </div>
  )
}
