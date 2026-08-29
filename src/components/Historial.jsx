import { useMemo, useState } from 'react'
import { jugadoresDePartido, esGanador } from '../lib/util.js'

export default function Historial({ jugadores, partidos }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')

  const stats = useMemo(() => {
    const map = {}
    jugadores.forEach((j) => {
      map[j.id] = { apodo: j.apodo, jugados: 0, victorias: 0, derrotas: 0, setsFavor: 0, setsContra: 0 }
    })
    partidos.forEach((p) => {
      const p1 = jugadoresDePartido(p, 'pareja1')
      const p2 = jugadoresDePartido(p, 'pareja2')
      const winP1 = p.ganador === 'pareja1'
      p1.forEach((jid) => {
        if (!map[jid]) return
        map[jid].jugados += 1
        map[jid].victorias += winP1 ? 1 : 0
        map[jid].derrotas += winP1 ? 0 : 1
        map[jid].setsFavor += p.sets_pareja1
        map[jid].setsContra += p.sets_pareja2
      })
      p2.forEach((jid) => {
        if (!map[jid]) return
        map[jid].jugados += 1
        map[jid].victorias += winP1 ? 0 : 1
        map[jid].derrotas += winP1 ? 1 : 0
        map[jid].setsFavor += p.sets_pareja2
        map[jid].setsContra += p.sets_pareja1
      })
    })
    return Object.values(map).sort(
      (x, y) => y.victorias - x.victorias || (y.victorias - y.derrotas) - (x.victorias - x.derrotas)
    )
  }, [jugadores, partidos])

  const head2head = useMemo(() => {
    if (!a || !b) return null
    let aWins = 0
    let bWins = 0
    let enfrentados = false
    partidos.forEach((p) => {
      const p1 = jugadoresDePartido(p, 'pareja1')
      const p2 = jugadoresDePartido(p, 'pareja2')
      const aInP1 = p1.includes(a)
      const aInP2 = p2.includes(a)
      const bInP1 = p1.includes(b)
      const bInP2 = p2.includes(b)
      if ((aInP1 && bInP2) || (aInP2 && bInP1)) {
        enfrentados = true
        if (esGanador(p, a)) aWins += 1
        else bWins += 1
      }
    })
    return enfrentados ? { aWins, bWins } : { aWins: 0, bWins: 0, none: true }
  }, [a, b, partidos])

  const nom = (id) => jugadores.find((j) => j.id === id)?.apodo || '?'

  return (
    <div className="card">
      <h2>Historial y victorias</h2>

      <h3>Clasificación individual</h3>
      <ul className="list">
        {stats.map((s, i) => (
          <li key={s.apodo}>
            <span>
              <strong>{i + 1}.</strong> {s.apodo}
            </span>
            <span className="muted">
              {s.victorias}V - {s.derrotas}D · {s.setsFavor}-{s.setsContra} sets
            </span>
          </li>
        ))}
        {stats.length === 0 && <li className="muted">Sin datos todavía.</li>}
      </ul>

      <h3>Enfrentamiento entre dos jugadores</h3>
      <div className="row">
        <div>
          <label>Jugador A</label>
          <select value={a} onChange={(e) => setA(e.target.value)}>
            <option value="">—</option>
            {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
          </select>
        </div>
        <div>
          <label>Jugador B</label>
          <select value={b} onChange={(e) => setB(e.target.value)}>
            <option value="">—</option>
            {jugadores.map((j) => <option key={j.id} value={j.id}>{j.apodo}</option>)}
          </select>
        </div>
      </div>
      {head2head && (
        <p className="muted" style={{ marginTop: 12 }}>
          {head2head.none
            ? `${nom(a)} y ${nom(b)} no se han enfrentado aún.`
            : `${nom(a)} ha ganado ${head2head.aWins} vez(es) · ${nom(b)} ha ganado ${head2head.bWins} vez(es)`}
        </p>
      )}

      <h3>Historial de partidos</h3>
      <ul className="list">
        {partidos.map((p) => (
          <li key={p.id}>
            <span>
              {nom(p.pareja1?.jugador_a)} / {nom(p.pareja1?.jugador_b)} vs {nom(p.pareja2?.jugador_a)} / {nom(p.pareja2?.jugador_b)}
            </span>
            <span className="muted">
              {p.sets_pareja1}-{p.sets_pareja2} · {new Date(p.fecha + 'T00:00:00').toLocaleDateString('es-ES')}
            </span>
          </li>
        ))}
        {partidos.length === 0 && <li className="muted">No hay partidos todavía.</li>}
      </ul>
    </div>
  )
}
