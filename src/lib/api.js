import { supabase } from './supabase.js'

// ---------------------------------------------------------------------------
// Cliente de datos. Acceso DIRECTO a la base de datos (PostgREST) usando el
// usuario autenticado y las políticas RLS de Supabase. No depende de Edge
// Functions ni de desplegar backend: con el esquema SQL aplicado, funciona.
//
// RLS: solo los usuarios autenticados leen/escriben. Cada usuario solo puede
// crear/editar/borrar su propio perfil en "jugadores".
// ---------------------------------------------------------------------------

const user = () => supabase.auth.getUser()

async function requireUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) throw new Error('No autenticado')
  return data.user
}

function errorMsg(err, fallback) {
  return err?.message?.replace(/^.*?: /, '') || fallback
}

export const api = {
  // Perfil propio
  async register(apodo) {
    const u = await requireUser()
    const { data, error } = await supabase
      .from('jugadores')
      .insert({ auth_user_id: u.id, apodo })
      .select()
      .single()
    if (error) {
      if (error.message?.includes('duplicate')) throw new Error('Ya tienes un perfil creado')
      throw new Error(errorMsg(error, 'No se pudo crear el perfil'))
    }
    return data
  },

  async jugadores() {
    const u = await requireUser()
    const { data, error } = await supabase
      .from('jugadores')
      .select('id, apodo, auth_user_id')
      .order('apodo')
    if (error) throw new Error(errorMsg(error, 'Error al leer jugadores'))
    return (data || []).map((j) => ({ ...j, es_mio: j.auth_user_id === u.id }))
  },

  // Partidos con sus parejas (nombres de jugador resueltos en el frontend)
  async partidos() {
    const { data, error } = await supabase
      .from('partidos')
      .select(`
        id, fecha, sets_pareja1, sets_pareja2, ganador,
        pareja1:parejas!partidos_pareja1_fkey (id, jugador_a, jugador_b),
        pareja2:parejas!partidos_pareja2_fkey (id, jugador_a, jugador_b)
      `)
      .order('fecha', { ascending: false })
    if (error) throw new Error(errorMsg(error, 'Error al leer partidos'))
    return data || []
  },

  async citas() {
    const { data, error } = await supabase
      .from('citas')
      .select('id, fecha, hora, descripcion')
      .order('fecha')
    if (error) throw new Error(errorMsg(error, 'Error al leer agenda'))
    return data || []
  },

  async equipos() {
    const { data, error } = await supabase
      .from('equipos')
      .select('id, jugador_1, jugador_2, nombre')
      .order('creado_en', { ascending: false })
    if (error) throw new Error(errorMsg(error, 'Error al leer equipos'))
    return data || []
  },

  // Registrar un partido: crea las dos parejas y luego el partido.
  async crearPartido({ fecha, jugador1, jugador2, jugador3, jugador4, sets_pareja1, sets_pareja2 }) {
    const insPareja = async (jugador_a, jugador_b) => {
      const { data, error } = await supabase.from('parejas').insert({ jugador_a, jugador_b }).select().single()
      if (error) throw new Error(errorMsg(error, 'Error al crear pareja'))
      return data.id
    }
    const p1 = await insPareja(jugador1, jugador2)
    const p2 = await insPareja(jugador3, jugador4)
    const ganador = sets_pareja1 > sets_pareja2 ? 'pareja1' : 'pareja2'
    const { data, error } = await supabase
      .from('partidos')
      .insert({ fecha, pareja1: p1, pareja2: p2, sets_pareja1, sets_pareja2, ganador })
      .select()
      .single()
    if (error) throw new Error(errorMsg(error, 'Error al registrar partido'))
    return data
  },

  async borrarPartido(id) {
    const { error } = await supabase.from('partidos').delete().eq('id', id)
    if (error) throw new Error(errorMsg(error, 'Error al borrar partido'))
  },

  async crearFecha({ fecha, hora, descripcion }) {
    const { data, error } = await supabase
      .from('citas')
      .insert({ fecha, hora: hora || null, descripcion: descripcion || null })
      .select()
      .single()
    if (error) throw new Error(errorMsg(error, 'Error al programar'))
    return data
  },

  async borrarFecha(id) {
    const { error } = await supabase.from('citas').delete().eq('id', id)
    if (error) throw new Error(errorMsg(error, 'Error al cancelar'))
  },

  async crearEquipo({ jugador_1, jugador_2, nombre }) {
    const { data, error } = await supabase
      .from('equipos')
      .insert({ jugador_1, jugador_2, nombre })
      .select()
      .single()
    if (error) throw new Error(errorMsg(error, 'Error al guardar equipo'))
    return data
  },

  async borrarEquipo(id) {
    const { error } = await supabase.from('equipos').delete().eq('id', id)
    if (error) throw new Error(errorMsg(error, 'Error al borrar equipo'))
  },

  async borrarJugador(id) {
    const u = await requireUser()
    // Solo permitido si es tu propio perfil
    const { data: j } = await supabase.from('jugadores').select('auth_user_id').eq('id', id).single()
    if (!j || j.auth_user_id !== u.id) throw new Error('Solo puedes eliminar tu propio perfil')
    const { error } = await supabase.from('jugadores').delete().eq('id', id)
    if (error) throw new Error(errorMsg(error, 'Error al eliminar perfil'))
  },
}
