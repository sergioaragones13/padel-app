import { supabase } from './supabase.js'

// ---------------------------------------------------------------------------
// Cliente de la API. Todas las llamadas a datos van por las Edge Functions
// de Supabase (backend seguro), nunca directo a tablas con la anon key.
// Cada petición envía el JWT del usuario autenticado.
// ---------------------------------------------------------------------------

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const FUNC_BASE = `${SUPABASE_URL}/functions/v1`

async function getToken() {
  const { data } = await supabase.auth.getSession()
  return data?.session?.access_token ?? null
}

async function request(path, method, body) {
  const token = await getToken()
  if (!token) throw new Error('No autenticado')

  const res = await fetch(`${FUNC_BASE}/${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const msg = data?.error ?? `Error ${res.status}`
    const err = new Error(msg)
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  // Perfil / registro
  register: (apodo) => request('register', 'POST', { apodo }),

  // Lectura
  jugadores: () => request('jugadores', 'GET'),
  partidos: () => request('partidos', 'GET'),
  citas: () => request('citas', 'GET'),
  equipos: () => request('equipos', 'GET'),

  // Escritura
  crearJugador: (nombre) => request('jugador', 'POST', { nombre }),
  crearPartido: (p) => request('partido', 'POST', p),
  crearFecha: (f) => request('fecha', 'POST', f),
  crearEquipo: (e) => request('equipo', 'POST', e),

  // Borrado
  borrarJugador: (id) => request(`jugadores/${id}`, 'DELETE'),
  borrarPartido: (id) => request(`partidos/${id}`, 'DELETE'),
  borrarFecha: (id) => request(`fechas/${id}`, 'DELETE'),
  borrarEquipo: (id) => request(`equipos/${id}`, 'DELETE'),
}
