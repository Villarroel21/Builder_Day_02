'use client'
import { useState } from 'react'
import { Search } from 'lucide-react'
import { normalizarCodigo } from '@fiado/utils'

export function ConsultaCodigo({ urlCliente }: { urlCliente: string }) {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      className="pila-chica"
      onSubmit={(e) => {
        e.preventDefault()
        const normal = normalizarCodigo(codigo)
        if (!normal) { setError('El código tiene 12 letras o números, por ejemplo ABCD-EFGH-2345.'); return }
        window.location.href = `${urlCliente}/cuenta#${normal}`
      }}
    >
      <label htmlFor="codigo" className="sr-only">Código personal</label>
      <input id="codigo" className="input input-codigo" placeholder="XXXX-XXXX-XXXX" autoComplete="off"
        value={codigo} onChange={(e) => { setCodigo(e.target.value); setError('') }} maxLength={16} />
      {error && <p className="alerta alerta-error" role="alert">{error}</p>}
      <button className="btn btn-primario btn-bloque" type="submit"><Search size={20} /> Ver mi cuenta</button>
    </form>
  )
}
