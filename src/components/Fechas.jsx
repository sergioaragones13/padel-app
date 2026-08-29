import { useState } from 'react'
import { api } from '../lib/api.js'

export default function Fechas({ citas, flash, loadCitas }) {
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10))
  const [hora, setHora] = useState('')
  const [descripcion, setDescripcion] = useState('')

  const crear = async (e) => {
    e.preventDefault()
    if (!fecha) { flash('Indica una fecha', false); return }
    try {
      await api.crearFecha({ fecha, hora, descripcion })
      flash('Partido programado')
      setHora('')
      setDescripcion('')
      loadCitas()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const borrar = async (id) => {
    if (!confirm('¿Cancelar este partido programado?')) return
    try {
      await api.borrarFecha(id)
      flash('Partido cancelado')
      loadCitas()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const hoy = new Date(new Date().setHours(0, 0, 0, 0))

  return (
    <div className="card">
      <h2>Programar partido</h2>
      <form onSubmit={crear}>
        <div className="row">
          <div>
            <label>Fecha</label>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div>
            <label>Hora (opcional)</label>
            <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>
        <label>Nota (opcional)</label>
        <input value={descripcion} placeholder="Ej: cancha 3, torneo... " onChange={(e) => setDescripcion(e.target.value)} />
        <button className="btn" type="submit">Programar</button>
      </form>

      <h2 style={{ marginTop: 24 }}>Próximos partidos</h2>
      <ul className="list">
        {citas
          .filter((c) => new Date(c.fecha + 'T00:00:00') >= hoy)
          .sort((x, y) => new Date(x.fecha) - new Date(y.fecha))
          .map((c) => (
            <li key={c.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div>
                <strong>{new Date(c.fecha + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>
                {c.hora && <span>, {c.hora}</span>}
                {c.descripcion && <span className="muted"> · {c.descripcion}</span>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <button className="btn danger" onClick={() => borrar(c.id)} style={{ marginTop: 8 }}>Cancelar</button>
              </div>
            </li>
          ))}
        {citas.length === 0 && <li className="muted">No hay partidos programados.</li>}
      </ul>
    </div>
  )
}
