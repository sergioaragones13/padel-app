import { useEffect, useState, useCallback } from 'react'
import { supabase } from './lib/supabase.js'
import { api } from './lib/api.js'
import Auth from './components/Auth.jsx'
import Home from './components/Home.jsx'
import Jugadores from './components/Jugadores.jsx'
import Partidos from './components/Partidos.jsx'
import Historial from './components/Historial.jsx'
import Equipos from './components/Equipos.jsx'
import Fechas from './components/Fechas.jsx'

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: '🏠' },
  { id: 'ranking', label: 'Ranking', icon: '🥇' },
  { id: 'partidos', label: 'Partidos', icon: '🎾' },
  { id: 'fechas', label: 'Agenda', icon: '📅' },
  { id: 'equipos', label: 'Equipos', icon: '🤝' },
  { id: 'jugadores', label: 'Jugadores', icon: '👥' },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [loadingSession, setLoadingSession] = useState(true)
  const [tab, setTab] = useState('inicio')
  const [jugadores, setJugadores] = useState([])
  const [partidos, setPartidos] = useState([])
  const [citas, setCitas] = useState([])
  const [teamPlans, setTeamPlans] = useState([])
  const [msg, setMsg] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const flash = useCallback((text, ok = true) => {
    setMsg({ text, ok })
    setTimeout(() => setMsg(null), 3500)
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [j, p, c, e] = await Promise.all([
        api.jugadores(),
        api.partidos(),
        api.citas(),
        api.equipos(),
      ])
      setJugadores(j || [])
      setPartidos(p || [])
      setCitas(c || [])
      setTeamPlans(e || [])
    } catch (err) {
      flash(err.message, false)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [flash])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session ?? null)
      setLoadingSession(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => sub?.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) loadAll()
  }, [session, loadAll])

  const refetch = () => {
    setRefreshing(true)
    loadAll()
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setSession(null)
    flash('Sesión cerrada')
  }

  if (loadingSession) {
    return <div className="center-screen muted">Cargando...</div>
  }

  if (!session) {
    return <Auth />
  }

  const yo = jugadores.find((j) => j.es_mio)

  const crearApodo = async (e) => {
    e.preventDefault()
    const apodo = e.currentTarget.apodo.value
    if (!apodo || apodo.trim().length < 2) {
      flash('El apodo debe tener al menos 2 caracteres', false)
      return
    }
    try {
      await api.register(apodo.trim())
      flash('Perfil creado')
      loadAll()
    } catch (err) {
      flash(err.message, false)
    }
  }

  const go = (id) => {
    setTab(id)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-logo">🎾</span>
          <div>
            <h1>Pádel Amigos</h1>
            <span className="muted">La liga del grupo</span>
          </div>
        </div>
        <div className="user-box">
          <div className="avatar">{yo?.apodo?.charAt(0)?.toUpperCase() || session.user.email?.charAt(0)?.toUpperCase()}</div>
          <div className="user-info">
            <strong>{yo?.apodo || 'Tú'}</strong>
            <button className="link-btn" onClick={logout}>Cerrar sesión</button>
          </div>
        </div>
      </header>

      {msg && <div className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}

      {!yo && !loading && (
        <div className="card highlight">
          <h2>Primero, dinos tu apodo</h2>
          <p>Es el nombre con el que te verán tus amigos en la liga. Cada uno tiene el suyo.</p>
          <form onSubmit={crearApodo} className="inline-form">
            <input name="apodo" placeholder="Tu apodo (ej: Sergio)" maxLength={20} required minLength={2} />
            <button className="btn" type="submit">Guardar</button>
          </form>
        </div>
      )}

      <nav className="topnav">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)}>
            <span className="tab-icon">{t.icon}</span> {t.label}
          </button>
        ))}
      </nav>

      <main className="content">
        {refreshing && <div className="center-screen muted">Actualizando...</div>}
        {!refreshing && loading && <div className="center-screen muted">Cargando datos...</div>}

        {!loading && !refreshing && (
          <>
            {tab === 'inicio' && (
              <Home
                yo={yo}
                jugadores={jugadores}
                partidos={partidos}
                citas={citas}
                teamPlans={teamPlans}
                go={go}
              />
            )}
            {tab === 'jugadores' && <Jugadores jugadores={jugadores} flash={flash} loadJugadores={refetch} />}
            {tab === 'partidos' && <Partidos jugadores={jugadores} partidos={partidos} flash={flash} reloadAll={refetch} />}
            {tab === 'ranking' && <Historial jugadores={jugadores} partidos={partidos} />}
            {tab === 'equipos' && <Equipos jugadores={jugadores} partidos={partidos} teamPlans={teamPlans} flash={flash} loadTeamPlans={refetch} />}
            {tab === 'fechas' && <Fechas citas={citas} flash={flash} loadCitas={refetch} />}
          </>
        )}
      </main>

      <nav className="bottomnav">
        {TABS.slice(0, 5).map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
