import { useMemo, useState } from 'react'
import { api } from '../lib/api.js'
import { jugadoresDePartido } from '../lib/util.js'

export default function Equipos({ jugadores, partidos, teamPlans, flash, loadTeamPlans }) {
  const [suggestion, setSuggestion] = useState(null)

  const stats = useMemo(() => {
    const map = {}
    jugadores.forEach((j) => { map[j.id] = { jugados: 0, victorias: 0 } })
    partidos.forEach((p) => {
      const p1 = jugadoresDePartido(p, 'pareja1')
      const p2 = jugadoresDePartido(p, 'pareja2')
      const winP1 = p.ganador === 'pareja1'
      p1.forEach((jid) => { if (map[jid]) { map[jid].jugados += 1; map[jid].victorias += winP1 ? 1 : 0 } })
      p2.forEach((jid) => { if (map[jid]) { map[jid].jugados += 1; map[jid].victorias += winP1 ? 0 : 1 } })
    })
    return map
  }, [jugadores, partidos])

  const sugerir = () => {
    if (jugadores.length < 4) {
      flash('Necesitas al menos 4 jugadores para formar dos parejas', false)
      return
    }
    const diferencia = (j) => {
      const s = stats[j.id]
      return s.victorias - (s.jugados - s.victorias)
    }
    const ranked = [...jugadores].sort((x, y) => diferencia(y) - diferencia(x))
    const [a1, a2, b1, b2] = [ranked[0], ranked[2], ranked[1], ranked[3]]
    setSuggestion([
      [{ id: a1.id, nombre: a1.apodo }, { id: a2.id, nombre: a2.apodo }],
      [{ id: b1.id, nombre: b1.apodo }, { id: b2.id, nombre: b2.apodo }],
    ])
  }

  const guardarEquipos = async (e) => {
    e.preventDefault()
    if (!suggestion) return
    const [eq1, eq2] = suggestion
    try {
      await api.crearEquipo({ jugador1: eq1[0].id, jugador2: eq1[1].id, nombre: `${eq1[0].nombre} & ${eq1[1].nombre}` })
      await api.crearEquipo({ jugador1: eq2[0].id, jugador2: eq2[1].id, nombre: `${eq2[0].nombre} & ${eq2[1].nombre}` })
      flash('Equipos guardados')
      setSuggestion(null)
      loadTeamPlans()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const borrar = async (id) => {
    if (!confirm('¿Quitar este equipo?')) return
    try {
      await api.borrarEquipo(id)
      flash('Equipo eliminado')
      loadTeamPlans()
    } catch (err) {
      flash(err.message, false)
    }
  }

  return (
    <div className="card">
      <h2>Equipos para el próximo partido</h2>

      <button className="btn" onClick={sugerir}>🎲 Generar equipos equilibrados</button>

      {suggestion && (
        <form onSubmit={guardarEquipos} className="equipo-sugerencia">
          <div className="equipo-jeio">
            <div className="equipo-lado">
              <strong>Equipo 1</strong>
              <p>{suggestion[0][0].nombre} y {suggestion[0][1].nombre}</p>
            </div>
            <span className="equipo-vs">VS</span>
            <div className="equipo-lado">
              <strong>Equipo 2</strong>
              <p>{suggestion[1][0].nombre} y {suggestion[1][1].nombre}</p>
            </div>
          </div>
          <div className="equipo-actions">
            <button className="btn" type="submit">Guardar equipos</button>
            <button className="btn secondary" type="button" onClick={() => setSuggestion(null)}>Cancelar</button>
          </div>
        </form>
      )}

      <h2 style={{ marginTop: 24 }}>Equipos guardados</h2>
      <ul className="list">
        {teamPlans.map((t) => (
          <li key={t.id}>
            <span>🤝 {t.nombre}</span>
            <button className="btn danger btn-sm" onClick={() => borrar(t.id)}>Quitar</button>
          </li>
        ))}
        {teamPlans.length === 0 && <li className="muted">No hay equipos guardados.</li>}
      </ul>
    </div>
  )
}
