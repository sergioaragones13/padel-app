import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

export default function Auth({ onAuth }) {
  const [modo, setModo] = useState('login') // 'login' | 'registro'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  const cambiarModo = (m) => {
    setModo(m)
    setError(null)
    setMsg(null)
  }

  const login = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password })
      if (authErr) throw new Error('Credenciales incorrectas')
      onAuth()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const registro = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { data, error: authErr } = await supabase.auth.signUp({ email, password })
      if (authErr) throw new Error(authErr.message)
      const user = data?.user
      if (!user) throw new Error('No se pudo crear la cuenta. Inténtalo de nuevo.')
      setMsg('Cuenta creada. Ahora inicia sesión con tu email y contraseña.')
      setModo('login')
    } catch (err) {
      const m = err.message || ''
      if (m.includes('already registered')) setError('Ese email ya está registrado')
      else setError(m)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-logo">🎾</div>
        <h1>Pádel Amigos</h1>
        <p className="muted" style={{ textAlign: 'center' }}>Historial de victorias entre el grupo</p>

        {msg && <div className="msg ok">{msg}</div>}
        {error && <div className="msg err">{error}</div>}

        <div className="auth-tabs">
          <button className={modo === 'login' ? 'active' : ''} onClick={() => cambiarModo('login')}>Entrar</button>
          <button className={modo === 'registro' ? 'active' : ''} onClick={() => cambiarModo('registro')}>Crear cuenta</button>
        </div>

        <form onSubmit={modo === 'login' ? login : registro}>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@ejemplo.com" required />
          </label>
          <label>
            Contraseña
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" minLength={6} required />
          </label>
          <button className="btn" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Espera...' : (modo === 'login' ? 'Entrar' : 'Crear cuenta')}
          </button>
        </form>

        <p className="muted" style={{ textAlign: 'center', marginTop: 12 }}>
          {modo === 'login'
            ? '¿No tienes cuenta? Crea una para entrar al grupo.'
            : 'La contraseña se guarda cifrada y de forma segura.'}
        </p>
      </div>
    </div>
  )
}

