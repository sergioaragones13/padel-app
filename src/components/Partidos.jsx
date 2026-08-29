import { useState } from 'react'
import { api } from '../lib/api.js'

const VACIO = { j1: '', j2: '', j3: '', j4: '', s1: '', s2: '' }

export default function Partidos({ jugadores, partidos, flash, reloadAll }) {
  const [f, setF] = useState(VACIO)
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10))

  const nom = (id) => jugadores.find((j) => j.id === id)?.apodo || '?'

  const registrar = async (e) => {
    e.preventDefault()
    const s1 = parseInt(f.s1, 10)
    const s2 = parseInt(f.s2, 10)
    if (isNaN(s1) || isNaN(s2) || s1 < 0 || s2 < 0 || s1 > 7 || s2 > 7 || (s1 === 0 && s2 === 0)) {
      flash('Indica un resultado válido (0-7) para cada pareja', false)
      return
    }
    const ids = [f.j1, f.j2, f.j3, f.j4]
    if (new Set(ids).size !== 4) {
      flash('Los 4 jugadores deben ser distintos', false)
      return
    }
    try {
      await api.crearPartido({
        fecha,
        jugador1: f.j1, jugador2: f.j2, jugador3: f.j3, jugador4: f.j4,
        sets_pareja1: s1,
        sets_pareja2: s2,
      })
      flash('Partido registrado 🎾')
      setFecha(new Date().toISOString().slice(0, 10))
      setF(VACIO)
      reloadAll()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const borrar = async (p) => {
    if (!confirm('¿Borrar este partido?')) return
    try {
      await api.borrarPartido(p.id)
      flash('Partido eliminado')
      reloadAll()
    } catch (err) {
      flash(err.message, false)
    }
  }

  if (jugadores.length < 4) {
    return (
      <div className="card">
        <h2>Registrar partido</h2>
        <div className="empty-state">
          <span className="empty-icon">🎾</span>
          <p>Necesitas al menos <strong>4 jugadores</strong> para registrar un partido.</p>
          <p className="muted">Añade jugadores en la pestaña "Jugadores".</p>
        </div>
      </div>
    )
  }

  const ganadorNombres = (p) => {
    const equipo = p.ganador === 'pareja1' ? p.pareja1 : p.pareja2
    if (!equipo) return '¿?'
    return `${nom(equipo.jugador_a)} + ${nom(equipo.jugador_b)}`
  }

  return (
    <div className="card">
      <h2>Registrar partido</h2>

      <form onSubmit={registrar} className="form-partido">
        <div className="pareja-block">
          <div className="pareja-label"><span className="chip">1</span> Pareja 1</div>
          <div className="row">
            <div>
              <label>Jugador A</label>
              <select value={f.j1} onChange={(e) => setF({ ...f, j1: e.target.value })} required>
                <option value="">Elige...</option>
                {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
              </select>
            </div>
            <div>
              <label>Jugador B</label>
              <select value={f.j2} onChange={(e) => setF({ ...f, j2: e.target.value })} required>
                <option value="">Elige...</option>
                {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="row">
          <div>
            <label>Fecha</label>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="sets">
            <label>Sets</label>
            <div className="sets-row">
              <input type="number" min="0" max="7" value={f.s1} onChange={(e) => setF({ ...f, s1: e.target.value })} placeholder="0" />
              <span className="vs-sep">-</span>
              <input type="number" min="0" max="7" value={f.s2} onChange={(e) => setF({ ...f, s2: e.target.value })} placeholder="0" />
            </div>
          </div>
        </div>

        <div className="pareja-block">
          <div className="pareja-label"><span className="chip">2</span> Pareja 2</div>
          <div className="row">
            <div>
              <label>Jugador C</label>
              <select value={f.j3} onChange={(e) => setF({ ...f, j3: e.target.value })} required>
                <option value="">Elige...</option>
                {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
              </select>
            </div>
            <div>
              <label>Jugador D</label>
              <select value={f.j4} onChange={(e) => setF({ ...f, j4: e.target.value })} required>
                <option value="">Elige...</option>
                {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
              </select>
            </div>
          </div>
        </div>

        <button className="btn" type="submit">Guardar partido</button>
      </form>

      {partidos.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 24 }}>
          <span className="empty-icon">🗒️</span>
          <p>No hay partidos registrados todavía.</p>
          <p className="muted">Guarda tu primer resultado arriba.</p>
        </div>
      ) : (
        <ul className="list" style={{ marginTop: 24 }}>
          <li className="list-title"><span>Partidos registrados</span></li>
          {[...partidos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map((p) => (
            <li key={p.id} className="partido-item">
              <div className="partido-top">
                <span className="muted">{new Date(p.fecha + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span className="badge">Gana {ganadorNombres(p)}</span>
              </div>
              <div className="partido-duelo">
                <span className="eq"><strong>{nom(p.pareja1?.jugador_a)}</strong> + <strong>{nom(p.pareja1?.jugador_b)}</strong></span>
                <span className="vs">{p.sets_pareja1} - {p.sets_pareja2}</span>
                <span className="eq"><strong>{nom(p.pareja2?.jugador_a)}</strong> + <strong>{nom(p.pareja2?.jugador_b)}</strong></span>
              </div>
              <div className="partido-actions">
                <button className="btn danger btn-sm" onClick={() => borrar(p)}>Borrar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
