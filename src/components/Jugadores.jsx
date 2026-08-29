import { useState } from 'react'
import { api } from '../lib/api.js'

export default function Jugadores({ jugadores, flash, loadJugadores }) {
  const [nombre, setNombre] = useState('')

  const crear = async (e) => {
    e.preventDefault()
    const n = nombre.trim()
    if (!n) return
    try {
      await api.crearJugador(n)
      flash(`Jugador "${n}" añadido`)
      setNombre('')
      loadJugadores()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const eliminar = async (id, apodo) => {
    if (!confirm(`¿Eliminar tu perfil "${apodo}"?`)) return
    try {
      await api.borrarJugador(id)
      flash(`Perfil ${apodo} eliminado`)
      loadJugadores()
    } catch (err) {
      flash(err.message, false)
    }
  }

  return (
    <div className="card">
      <h2>Jugadores</h2>
      <p className="muted" style={{ marginBottom: 8 }}>
        Cada amigo tiene su perfil con su apodo. Solo puedes eliminar el tuyo.
      </p>

      <ul className="list">
        {jugadores.map((j) => (
          <li key={j.id}>
            <span>
              {j.apodo}
              {j.es_mio && <span className="badge" style={{ marginLeft: 8 }}>Tú</span>}
            </span>
            {j.es_mio && (
              <button className="btn danger btn-sm" onClick={() => eliminar(j.id, j.apodo)}>
                Eliminar
              </button>
            )}
          </li>
        ))}
        {jugadores.length === 0 && <li className="muted">Aún no hay jugadores.</li>}
      </ul>
    </div>
  )
}
