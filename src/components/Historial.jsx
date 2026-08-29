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

  const top3 = stats.slice(0, 3)

  return (
    <>
      {/* Podio */}
      <section className="podium">
        {top3.map((s, i) => (
          <div key={s.apodo} className={`podium-card place-${i + 1}`}>
            <div className="podium-medal">{['🥇', '🥈', '🥉'][i]}</div>
            <div className="podium-nombre">{s.apodo}</div>
            <div className="podium-numero">{s.victorias} <span className="muted">V</span></div>
          </div>
        ))}
      </section>

      <div className="historial-grid">
        {/* Clasificación */}
        <div className="card">
          <h2>Clasificación</h2>
          <ul className="list">
            {stats.map((s, i) => (
              <li key={s.apodo}>
                <span>
                  <strong>{i + 1}.</strong> {s.apodo}
                </span>
                <span className="muted">
                  {s.victorias}V - {s.derrotas}D · {s.setsFavor}-{s.setsContra}
                </span>
              </li>
            ))}
            {stats.length === 0 && <li className="muted">Sin datos todavía.</li>}
          </ul>
        </div>

        {/* Cara a cara */}
        <div className="card">
          <h2>Cara a cara</h2>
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
            <div className="h2h-result">
              <div className="h2h-player">
                <span className="pill">{nom(a)}</span>
                <span className="h2h-num">{head2head.aWins}</span>
              </div>
              <span className="h2h-vs">VS</span>
              <div className="h2h-player">
                <span className="h2h-num">{head2head.bWins}</span>
                <span className="pill">{nom(b)}</span>
              </div>
            </div>
          )}
          {head2head?.none && (
            <p className="muted" style={{ marginTop: 10 }}>Todavía no se han enfrentado.</p>
          )}
        </div>

        {/* Partidos */}
        <div className="card">
          <h2>Últimos partidos</h2>
          <ul className="list">
            {partidos.slice(0, 8).map((p) => (
              <li key={p.id}>
                <span>
                  {nom(p.pareja1?.jugador_a)}/{nom(p.pareja1?.jugador_b)}
                  <strong> {p.sets_pareja1}-{p.sets_pareja2} </strong>
                  {nom(p.pareja2?.jugador_a)}/{nom(p.pareja2?.jugador_b)}
                </span>
                <span className="muted">
                  {new Date(p.fecha + 'T00:00:00').toLocaleDateString('es-ES')}
                </span>
              </li>
            ))}
            {partidos.length === 0 && <li className="muted">No hay partidos todavía.</li>}
          </ul>
        </div>
      </div>
    </>
  )
}
