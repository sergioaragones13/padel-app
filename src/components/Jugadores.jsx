import { useState } from 'react'
import { api } from '../lib/api.js'

export default function Jugadores({ jugadores, flash, loadJugadores }) {
  const [nombre, setNombre] = useState('')

  const crear = async (e) => {
    e.preventDefault()
    const n = nombre.trim()
    if (n.length < 2) { flash('El apodo debe tener al menos 2 caracteres', false); return }
    try {
      await api.crearJugador(n)
      flash(`"${n}" añadido a la liga`)
      setNombre('')
      loadJugadores()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const eliminar = async (j) => {
    if (!confirm(`¿Eliminar tu perfil "${j.apodo}"? Esta acción no se puede deshacer.`)) return
    try {
      await api.borrarJugador(j.id)
      flash(`Perfil "${j.apodo}" eliminado`)
      loadJugadores()
    } catch (err) {
      flash(err.message, false)
    }
  }

  return (
    <div className="card">
      <h2>Jugadores</h2>
      <p className="muted" style={{ marginBottom: 14 }}>
        Todos los amigos del grupo. Añade a quien no esté todavía.
      </p>

      <form onSubmit={crear} className="inline-form">
        <input
          value={nombre}
          placeholder="Apodo del jugador (ej: María)"
          maxLength={20}
          onChange={(e) => setNombre(e.target.value)}
        />
        <button className="btn" type="submit">Añadir</button>
      </form>

      {jugadores.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">👥</span>
          <p>Aún no hay jugadores.</p>
          <p className="muted">Añade al primer amigo para empezar la liga.</p>
        </div>
      ) : (
        <ul className="list">
          {jugadores.map((j) => (
            <li key={j.id}>
              <span>
                {j.apodo}
                {j.es_mio && <span className="badge" style={{ marginLeft: 8 }}>Tú</span>}
              </span>
              {j.es_mio && (
                <button className="btn danger btn-sm" onClick={() => eliminar(j)}>Eliminar</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
