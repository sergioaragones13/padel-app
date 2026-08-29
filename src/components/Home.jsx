export default function Home({ yo, jugadores, partidos, citas, teamPlans, go }) {
  const necesitaJugadores = jugadores.length < 2
  const proxima = citas
    .filter((c) => new Date(c.fecha + 'T00:00:00') >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((x, y) => new Date(x.fecha) - new Date(y.fecha))[0]

  return (
    <>
      <section className="hero">
        <h2>¡Hola{yo?.apodo ? `, ${yo.apodo}` : ''}! 👋</h2>
        <p>La liga de tu grupo en un solo sitio.</p>
      </section>

      {necesitaJugadores ? (
        <div className="card">
          <h2>Empecemos por el principio</h2>
          <div className="steps">
            <div className="step">
              <div className="step-num">1</div>
              <div>
                <strong>Añade a tus amigos</strong>
                <p>Regístrate tú y añade a los demás jugadores del grupo con su apodo.</p>
              </div>
            </div>
            <div className="step">
              <div className="step-num">2</div>
              <div>
                <strong>Registra partidos</strong>
                <p>Cada vez que juguéis, guarda el resultado con las parejas y los sets.</p>
              </div>
            </div>
            <div className="step">
              <div className="step-num">3</div>
              <div>
                <strong>Mira el ranking</strong>
                <p>La clasificación y el cara a cara se calculan solos.</p>
              </div>
            </div>
          </div>
          <button className="btn" onClick={() => go('jugadores')}>Añadir jugadores →</button>
        </div>
      ) : (
        <>
          <div className="actions-grid">
            <button className="action-card" onClick={() => go('partidos')}>
              <span className="action-icon">➕</span>
              <strong>Registrar partido</strong>
              <span className="muted">Guardar un resultado</span>
            </button>
            <button className="action-card" onClick={() => go('fechas')}>
              <span className="action-icon">📅</span>
              <strong>Programar fecha</strong>
              <span className="muted">Agenda cuándo jugáis</span>
            </button>
            <button className="action-card" onClick={() => go('equipos')}>
              <span className="action-icon">🎲</span>
              <strong>Crear equipos</strong>
              <span className="muted">Parejas equilibradas</span>
            </button>
            <button className="action-card" onClick={() => go('ranking')}>
              <span className="action-icon">🥇</span>
              <strong>Ver ranking</strong>
              <span className="muted">Clasificación del grupo</span>
            </button>
          </div>

          <div className="resumen-grid">
            <div className="stat-card">
              <span className="stat-num">{jugadores.length}</span>
              <span className="muted">Jugadores</span>
            </div>
            <div className="stat-card">
              <span className="stat-num">{partidos.length}</span>
              <span className="muted">Partidos</span>
            </div>
            <div className="stat-card">
              <span className="stat-num">{citas.length}</span>
              <span className="muted">En agenda</span>
            </div>
          </div>

          {proxima && (
            <div className="card next-game">
              <span className="badge">Próximo partido</span>
              <p>
                <strong>
                  {new Date(proxima.fecha + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                </strong>
                {proxima.hora && <> a las <strong>{proxima.hora}</strong></>}
              </p>
              {proxima.descripcion && <p className="muted">{proxima.descripcion}</p>}
            </div>
          )}
        </>
      )}
    </>
  )
}
