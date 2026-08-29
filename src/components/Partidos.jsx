import { useState } from 'react'
import { api } from '../lib/api.js'

export default function Partidos({ jugadores, partidos, flash, reloadAll, registrarOnly }) {
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10))
  const [jugador1, setJugador1] = useState('')
  const [jugador2, setJugador2] = useState('')
  const [jugador3, setJugador3] = useState('')
  const [jugador4, setJugador4] = useState('')
  const [sets1, setSets1] = useState('')
  const [sets2, setSets2] = useState('')

  const reset = () => {
    setJugador1(''); setJugador2(''); setJugador3(''); setJugador4('')
    setSets1(''); setSets2('')
  }

  const registrar = async (e) => {
    e.preventDefault()
    const s1 = parseInt(sets1, 10)
    const s2 = parseInt(sets2, 10)
    if (isNaN(s1) || isNaN(s2)) {
      flash('Indica los sets ganados por cada pareja', false)
      return
    }
    try {
      await api.crearPartido({
        fecha,
        jugador1, jugador2, jugador3, jugador4,
        sets_pareja1: s1,
        sets_pareja2: s2,
      })
      flash('Partido registrado')
      reset()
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

  const nombreJugador = (id) => jugadores.find((j) => j.id === id)?.apodo || '?'

  const ganadorNombres = (p) => {
    const equipo = p.ganador === 'pareja1' ? p.pareja1 : p.pareja2
    if (!equipo) return '?'
    return `${nombreJugador(equipo.jugador_a)} / ${nombreJugador(equipo.jugador_b)}`
  }

  return (
    <div className="card">
      <h2>Registrar partido</h2>
      <form onSubmit={registrar}>        <label>Fecha</label>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />

        <h3>Pareja 1</h3>
        <div className="row">
          <div>
            <select value={jugador1} onChange={(e) => setJugador1(e.target.value)} required>
              <option value="">Jugador A</option>
              {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
            </select>
          </div>
          <div>
            <select value={jugador2} onChange={(e) => setJugador2(e.target.value)} required>
              <option value="">Jugador B</option>
              {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
            </select>
          </div>
        </div>

        <h3>Pareja 2</h3>
        <div className="row">
          <div>
            <select value={jugador3} onChange={(e) => setJugador3(e.target.value)} required>
              <option value="">Jugador A</option>
              {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
            </select>
          </div>
          <div>
            <select value={jugador4} onChange={(e) => setJugador4(e.target.value)} required>
              <option value="">Jugador B</option>
              {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
            </select>
          </div>
        </div>

        <h3>Resultado (sets ganados)</h3>
        <div className="row">
          <div>
            <label>Pareja 1</label>
            <input type="number" min="0" max="7" value={sets1} onChange={(e) => setSets1(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label>Pareja 2</label>
            <input type="number" min="0" max="7" value={sets2} onChange={(e) => setSets2(e.target.value)} placeholder="0" />
          </div>
        </div>

        <button className="btn" type="submit">Guardar partido</button>
      </form>

      {!registrarOnly && (
        <>
          <h2 style={{ marginTop: 24 }}>Partidos registrados</h2>
          <ul className="list">
            {partidos.map((p) => (
              <li key={p.id} className="partido-item">
                <div className="partido-top">
                  <span className="muted">{new Date(p.fecha + 'T00:00:00').toLocaleDateString('es-ES')}</span>
                  <span className="badge">Gana {ganadorNombres(p)}</span>
                </div>
                <div className="partido-duelo">
                  <span className="eq"><strong>{nombreJugador(p.pareja1?.jugador_a)}</strong> y <strong>{nombreJugador(p.pareja1?.jugador_b)}</strong></span>
                  <span className="vs">{p.sets_pareja1} - {p.sets_pareja2}</span>
                  <span className="eq"><strong>{nombreJugador(p.pareja2?.jugador_a)}</strong> y <strong>{nombreJugador(p.pareja2?.jugador_b)}</strong></span>
                </div>
                <div className="partido-actions">
                  <button className="btn danger" onClick={() => borrar(p)} style={{ marginTop: 0 }}>Borrar</button>
                </div>
              </li>
            ))}
            {partidos.length === 0 && <li className="muted">No hay partidos registrados.</li>}
          </ul>
        </>
      )}
    </div>
  )
}
