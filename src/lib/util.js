export function jugadoresDePartido(p, lado) {
  const par = p[lado]
  if (!par) return []
  return [par.jugador_a, par.jugador_b].filter(Boolean)
}

export function esGanador(p, jugadorId) {
  if (p.ganador === 'pareja1') {
    return jugadoresDePartido(p, 'pareja1').includes(jugadorId)
  }
  return jugadoresDePartido(p, 'pareja2').includes(jugadorId)
}

export function tasaVictoria(stats, jugadorId) {
  const s = stats[jugadorId]
  if (!s || s.jugados === 0) return 0
  return s.victorias / s.jugados
}
