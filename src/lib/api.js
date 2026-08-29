import { supabase } from './supabase.js'

// ---------------------------------------------------------------------------
// Acceso DIRECTO a la base de datos (PostgREST) con el usuario autenticado.
// Consultas PLANAS y simples (sin joins), los nombres de jugador se resuelven
// en el frontend a partir de la lista de jugadores. Mínimo riesgo de error.
// ---------------------------------------------------------------------------

function errMsg(e, fb) {
  if (!e) return fb
  return String(e.message || '').replace(/^.*?: /, '').trim() || fb
}

export const api = {
  async register(apodo) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('No autenticado')
    const { error } = await supabase
      .from('jugadores')
      .insert({ auth_user_id: user.id, apodo })
    if (error) {
      if (String(error.message).toLowerCase().includes('duplicate')) {
        throw new Error('Ya tienes un perfil creado')
      }
      throw new Error(errMsg(error, 'No se pudo crear el perfil'))
    }
  },

  async jugadores() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase
      .from('jugadores')
      .select('id, apodo, auth_user_id')
      .order('apodo')
    if (error) throw new Error(errMsg(error, 'Error al leer jugadores'))
    const uid = user?.id
    return (data || []).map((j) => ({ ...j, es_mio: j.auth_user_id === uid }))
  },

  // Partidos planos: trae filas y las relaciones (parejas) se resuelven después.
  async partidos() {
    const { data: parejas, error: errP } = await supabase
      .from('parejas')
      .select('id, jugador_a, jugador_b')
    if (errP) throw new Error(errMsg(errP, 'Error al leer parejas'))

    const { data, error } = await supabase
      .from('partidos')
      .select('id, fecha, pareja1, pareja2, sets_pareja1, sets_pareja2, ganador')
      .order('fecha', { ascending: false })
    if (error) throw new Error(errMsg(error, 'Error al leer partidos'))

    const mapa = {}
    ;(parejas || []).forEach((p) => { mapa[p.id] = p })
    return (data || []).map((p) => ({
      id: p.id,
      fecha: p.fecha,
      sets_pareja1: p.sets_pareja1,
      sets_pareja2: p.sets_pareja2,
      ganador: p.ganador,
      pareja1: mapa[p.pareja1] || null,
      pareja2: mapa[p.pareja2] || null,
    }))
  },

  async citas() {
    const { data, error } = await supabase
      .from('citas')
      .select('id, fecha, hora, descripcion')
      .order('fecha')
    if (error) throw new Error(errMsg(error, 'Error al leer agenda'))
    return data || []
  },

  async equipos() {
    const { data, error } = await supabase
      .from('equipos')
      .select('id, jugador_1, jugador_2, nombre, partido_id')
      .order('partido_id', { ascending: false })
    if (error) throw new Error(errMsg(error, 'Error al leer equipos'))
    return data || []
  },

  async crearPartido({ fecha, jugador1, jugador2, jugador3, jugador4, sets_pareja1, sets_pareja2 }) {
    const ins = async (a, b) => {
      const { data, error } = await supabase.from('parejas').insert({ jugador_a: a, jugador_b: b }).select('id').single()
      if (error) throw new Error(errMsg(error, 'No se pudo crear la pareja'))
      return data.id
    }
    const p1 = await ins(jugador1, jugador2)
    const p2 = await ins(jugador3, jugador4)
    const ganador = sets_pareja1 > sets_pareja2 ? 'pareja1' : 'pareja2'
    const { error } = await supabase.from('partidos').insert({
      fecha, pareja1: p1, pareja2: p2, sets_pareja1, sets_pareja2, ganador,
    })
    if (error) throw new Error(errMsg(error, 'No se pudo registrar el partido'))
  },

  async borrarPartido(id) {
    const { error } = await supabase.from('partidos').delete().eq('id', id)
    if (error) throw new Error(errMsg(error, 'No se pudo borrar el partido'))
  },

  async crearFecha({ fecha, hora, descripcion }) {
    const { error } = await supabase.from('citas').insert({
      fecha, hora: hora || null, descripcion: descripcion || null,
    })
    if (error) throw new Error(errMsg(error, 'No se pudo programar'))
  },

  async borrarFecha(id) {
    const { error } = await supabase.from('citas').delete().eq('id', id)
    if (error) throw new Error(errMsg(error, 'No se pudo cancelar'))
  },

  async crearEquipo({ jugador_1, jugador_2, nombre }) {
    const { error } = await supabase.from('equipos').insert({ jugador_1, jugador_2, nombre })
    if (error) throw new Error(errMsg(error, 'No se pudo guardar el equipo'))
  },

  async borrarEquipo(id) {
    const { error } = await supabase.from('equipos').delete().eq('id', id)
    if (error) throw new Error(errMsg(error, 'No se pudo quitar el equipo'))
  },

  async borrarJugador(id) {
    const { data: { user } } = await supabase.auth.getUser()
    const { data: j } = await supabase.from('jugadores').select('auth_user_id').eq('id', id).single()
    if (j && j.auth_user_id !== user?.id) throw new Error('Solo puedes eliminar tu propio perfil')
    const { error } = await supabase.from('jugadores').delete().eq('id', id)
    if (error) throw new Error(errMsg(error, 'No se pudo eliminar el perfil'))
  },
}
