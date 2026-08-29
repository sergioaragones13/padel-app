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
      flash('Partido programado 📅')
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
  const proximas = citas
    .filter((c) => new Date(c.fecha + 'T00:00:00') >= hoy)
    .sort((x, y) => new Date(x.fecha) - new Date(y.fecha))
  const pasadas = citas
    .filter((c) => new Date(c.fecha + 'T00:00:00') < hoy)
    .sort((x, y) => new Date(y.fecha) - new Date(x.fecha))

  const formatear = (f) =>
    new Date(f + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="card">
      <h2>Programar partido</h2>
      <form onSubmit={crear} className="form-fecha">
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

      <h2 className="sub-head">Próximos partidos</h2>
      {proximas.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🗓️</span>
          <p>No hay partidos programados.</p>
          <p className="muted">Programa el próximo para que no se os escape.</p>
        </div>
      ) : (
        <ul className="list">
          {proximas.map((c) => (
            <li key={c.id} className="fecha-item">
              <div className="fecha-main">
                <span className="fecha-dia">
                  {new Date(c.fecha + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase()}
                </span>
                <div className="fecha-info">
                  <strong>{formatear(c.fecha).replace(/^\w/, (s) => s.toUpperCase())}</strong>
                  {c.hora && <span className="muted"> · {c.hora}</span>}
                  {c.descripcion && <p className="muted">{c.descripcion}</p>}
                </div>
              </div>
              <button className="btn danger btn-sm" onClick={() => borrar(c.id)}>Cancelar</button>
            </li>
          ))}
        </ul>
      )}

      {pasadas.length > 0 && (
        <>
          <h2 className="sub-head">Partidos pasados</h2>
          <ul className="list">
            {pasadas.map((c) => (
              <li key={c.id} className="fecha-item dim">
                <div className="fecha-main"><strong>{formatear(c.fecha)}</strong></div>
                <button className="btn danger btn-sm" onClick={() => borrar(c.id)}>Quitar</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
