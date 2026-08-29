import { supabase } from './supabase.js'

// ---------------------------------------------------------------------------
// Cliente de la API. Todas las llamadas a datos van por las Edge Functions
// de Supabase (backend seguro), nunca directo a tablas con la anon key.
// Cada petición envía el JWT del usuario autenticado.
//
// Las Edge Functions se invocan como:
//   <SUPABASE_URL>/functions/v1/<nombre-funcion>/<recurso>/<id?>
// Donde <nombre-funcion> es "register" o "api".
// ---------------------------------------------------------------------------

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const FUNC_BASE = `${SUPABASE_URL}/functions/v1`

async function getToken() {
  const { data } = await supabase.auth.getSession()
  return data?.session?.access_token ?? null
}

async function request(fnPath, method, body) {
  const token = await getToken()
  if (!token) throw new Error('No autenticado')

  const res = await fetch(`${FUNC_BASE}/${fnPath}`, {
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
  // Perfil / registro (función "register")
  register: (apodo) => request('register', 'POST', { apodo }),

  // Lectura (función "api")
  jugadores: () => request('api/jugadores', 'GET'),
  partidos: () => request('api/partidos', 'GET'),
  citas: () => request('api/citas', 'GET'),
  equipos: () => request('api/equipos', 'GET'),

  // Escritura (función "api")
  crearJugador: (nombre) => request('api/jugador', 'POST', { nombre }),
  crearPartido: (p) => request('api/partido', 'POST', p),
  crearFecha: (f) => request('api/fecha', 'POST', f),
  crearEquipo: (e) => request('api/equipo', 'POST', e),

  // Borrado (función "api")
  borrarJugador: (id) => request(`api/jugadores/${id}`, 'DELETE'),
  borrarPartido: (id) => request(`api/partidos/${id}`, 'DELETE'),
  borrarFecha: (id) => request(`api/fechas/${id}`, 'DELETE'),
  borrarEquipo: (id) => request(`api/equipos/${id}`, 'DELETE'),
}
