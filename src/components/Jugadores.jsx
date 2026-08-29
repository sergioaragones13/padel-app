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
    if (!confirm(`¿Eliminar a ${apodo}? Solo puedes eliminar tu propio perfil.`)) return
    try {
      await api.borrarJugador(id)
      flash(`Jugador ${apodo} eliminado`)
      loadJugadores()
    } catch (err) {
      flash(err.message, false)
    }
  }

  return (
    <div className="card">
      <h2>Jugadores</h2>
      <p className="muted" style={{ marginBottom: 8 }}>
        Cada amigo tiene su perfil (apodo). Aquí solo puedes eliminar tu propio perfil.
      </p>
      <form onSubmit={crear}>
        <label>Nuevo jugador</label>
        <div className="row">
          <div>
            <input
              value={nombre}
              placeholder="Apodo del jugador"
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>
          <div style={{ flex: '0 0 auto' }}>
            <button className="btn" type="submit">Añadir</button>
          </div>
        </div>
      </form>

      <ul className="list" style={{ marginTop: 16 }}>
        {jugadores.map((j) => (
          <li key={j.id}>
            <span>{j.apodo}</span>
            <button className="btn danger" onClick={() => eliminar(j.id, j.apodo)} style={{ marginTop: 0 }}>
              Eliminar
            </button>
          </li>
        ))}
        {jugadores.length === 0 && (
          <li className="muted">Aún no hay jugadores.</li>
        )}
      </ul>
    </div>
  )
}
