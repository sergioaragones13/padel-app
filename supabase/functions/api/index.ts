import {
  zod,
  readJson,
  rateLimit,
  FORBIDDEN_ERR,
  getAdminClient,
  handlePreflight,
  corsHeadersFor,
} from '../_shared/security.ts'

const ADMIN = getAdminClient()

function json(req, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeadersFor(req) },
  })
}

// ---------------------------------------------------------------------------
// Schemas de validación server-side (la entrada del cliente nunca se confía)
// ---------------------------------------------------------------------------
const jugadorSchema = zod.object({
  nombre: zod.string().trim().min(2, 'Mínimo 2 caracteres').max(30, 'Máximo 30 caracteres'),
})

const partidoSchema = zod.object({
  fecha: zod.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
  jugador1: zod.string().uuid('Jugador inválido'),
  jugador2: zod.string().uuid('Jugador inválido'),
  jugador3: zod.string().uuid('Jugador inválido'),
  jugador4: zod.string().uuid('Jugador inválido'),
  sets_pareja1: zod.number().int().min(0).max(7),
  sets_pareja2: zod.number().int().min(0).max(7),
})

const fechaSchema = zod.object({
  fecha: zod.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
  hora: zod.string().regex(/^\d{2}:\d{2}$/, 'Hora inválida').optional().or(zod.literal('')),
  descripcion: zod.string().trim().max(200, 'Descripción muy larga').optional().or(zod.literal('')),
})

const equipoSchema = zod.object({
  jugador1: zod.string().uuid('Jugador inválido'),
  jugador2: zod.string().uuid('Jugador inválido'),
  nombre: zod.string().trim().max(40, 'Nombre muy largo').optional().or(zod.literal('')),
})

// ---------------------------------------------------------------------------
// Parsing de rutas robusto: extrae [recurso, id?] del pathname ignorando el
// prefijo de la plataforma (p. ej. "/functions/v1/api/partidos/<id>").
// ---------------------------------------------------------------------------
function parsePath(url) {
  const parts = new URL(url).pathname.split('/').filter(Boolean)
  // Los segmentos significativos son los últimos. El recurso es penúltimo y
  // el id el último si existe (para DELETE). Para GET el recurso es el último.
  return { parts, last: parts[parts.length - 1] ?? 'unknown', prev: parts[parts.length - 2] ?? '' }
}

// El único jugador con permiso de ELIMINAR un perfil es su propietario.
async function canDeleteJugador(userId, jugadorId) {
  const { data } = await ADMIN.from('jugadores').select('auth_user_id').eq('id', jugadorId).maybeSingle()
  return !!data && data.auth_user_id === userId
}

export default async function handler(req) {
  const preflight = await handlePreflight(req)
  if (preflight) return preflight
  if (req.method === 'GET') return handleGet(req)
  if (req.method === 'POST') return handlePost(req)
  if (req.method === 'DELETE') return handleDelete(req)
  return json(req, { error: 'Método no permitido' }, 405)
}

async function authorize(req) {
  const auth = req.headers.get('authorization') ?? ''
  const [scheme, token] = auth.split(' ')
  if (scheme !== 'Bearer' || !token) return null
  const { data } = await ADMIN.auth.getUser(token)
  if (!data?.user) return null
  return data.user.id
}

async function handleGet(req) {
  const userId = await authorize(req)
  if (!userId) return FORBIDDEN_ERR

  const resource = parsePath(req.url).last

  if (!rateLimit(`read:${userId}`, 60, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)

  try {
    if (resource === 'jugadores') {      const { data, error } = await ADMIN.from('jugadores').select('id, apodo, creado_en, auth_user_id').order('apodo')
      if (error) return json(req, { error: 'Error' }, 500)
      return json(req, (data ?? []).map(({ auth_user_id, ...j }) => ({ id: j.id, apodo: j.apodo, es_mio: auth_user_id === userId })))
    }

    if (resource === 'partidos') {
      const { data, error } = await ADMIN
        .from('partidos')
        .select('id, fecha, pareja1, pareja2, sets_pareja1, sets_pareja2, ganador, creado_en')
        .order('fecha', { ascending: false })
      if (error) return json(req, { error: 'Error' }, 500)
      const parejaIds = new Set()
      data.forEach((p) => { parejaIds.add(p.pareja1); parejaIds.add(p.pareja2) })
      const { data: parejas } = await ADMIN.from('parejas').select('id, jugador_a, jugador_b').in('id', [...parejaIds])
      const parejasMap = {}
      ;(parejas ?? []).forEach((x) => { parejasMap[x.id] = x })
      return json(req, data.map((p) => ({ ...p, pareja1: parejasMap[p.pareja1] ?? null, pareja2: parejasMap[p.pareja2] ?? null })))
    }

    if (resource === 'citas') {
      const { data, error } = await ADMIN.from('citas').select('*').order('fecha')
      if (error) return json(req, { error: 'Error' }, 500)
      return json(req, data)
    }

    if (resource === 'equipos') {
      const { data, error } = await ADMIN.from('equipos').select('*').order('partido_id')
      if (error) return json(req, { error: 'Error' }, 500)
      return json(req, data)
    }

    return json(req, { error: 'Recurso no encontrado' }, 404)
  } catch {
    return json(req, { error: 'Error interno' }, 500)
  }
}

async function handlePost(req) {
  const userId = await authorize(req)
  if (!userId) return FORBIDDEN_ERR

  const resource = parsePath(req.url).last

  const { data, error } = await readJson(req)
  if (error) return json(req, { error }, 400)

  try {
    if (resource === 'jugador') {
      if (!rateLimit(`jugador:${userId}`, 10, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)
      const parsed = jugadorSchema.safeParse(data)
      if (!parsed.success) return json(req, { error: parsed.error.issues[0]?.message }, 400)
      const { error: insErr } = await ADMIN.from('jugadores').insert({ auth_user_id: userId, apodo: parsed.data.nombre })
      if (insErr) {
        if (insErr.code === '23505') return json(req, { error: 'Ese apodo ya existe' }, 409)
        return json(req, { error: 'No se pudo crear' }, 500)
      }
      return json(req, { ok: true }, 201)
    }

    if (resource === 'partido') {
      if (!rateLimit(`partido:${userId}`, 20, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)
      const parsed = partidoSchema.safeParse(data)
      if (!parsed.success) return json(req, { error: parsed.error.issues[0]?.message }, 400)
      const { jugador1, jugador2, jugador3, jugador4, fecha, sets_pareja1, sets_pareja2 } = parsed.data
      if (new Set([jugador1, jugador2, jugador3, jugador4]).size !== 4) {
        return json(req, { error: 'Los cuatro jugadores deben ser distintos' }, 400)
      }
      const ids = [jugador1, jugador2, jugador3, jugador4]
      const { data: existing } = await ADMIN.from('jugadores').select('id').in('id', ids)
      if (!existing || existing.length !== 4) return json(req, { error: 'Algún jugador no existe' }, 400)
      const { data: par1, error: e1 } = await ADMIN.from('parejas').insert({ jugador_a: jugador1, jugador_b: jugador2 }).select().single()
      if (e1) return json(req, { error: 'Error' }, 500)
      const { data: par2, error: e2 } = await ADMIN.from('parejas').insert({ jugador_a: jugador3, jugador_b: jugador4 }).select().single()
      if (e2) return json(req, { error: 'Error' }, 500)
      const ganador = sets_pareja1 > sets_pareja2 ? 'pareja1' : 'pareja2'
      const { error: e3 } = await ADMIN.from('partidos').insert({ fecha, pareja1: par1.id, pareja2: par2.id, sets_pareja1, sets_pareja2, ganador })
      if (e3) return json(req, { error: 'Error' }, 500)
      return json(req, { ok: true }, 201)
    }

    if (resource === 'fecha') {
      if (!rateLimit(`fecha:${userId}`, 10, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)
      const parsed = fechaSchema.safeParse(data)
      if (!parsed.success) return json(req, { error: parsed.error.issues[0]?.message }, 400)
      const { fecha, hora, descripcion } = parsed.data
      const { error: e } = await ADMIN.from('citas').insert({ fecha, hora: hora || null, descripcion: descripcion || null })
      if (e) return json(req, { error: 'Error' }, 500)
      return json(req, { ok: true }, 201)
    }

    if (resource === 'equipo') {
      if (!rateLimit(`equipo:${userId}`, 10, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)
      const parsed = equipoSchema.safeParse(data)
      if (!parsed.success) return json(req, { error: parsed.error.issues[0]?.message }, 400)
      const { jugador1, jugador2, nombre } = parsed.data
      if (jugador1 === jugador2) return json(req, { error: 'Jugadores duplicados' }, 400)
      const { error: e } = await ADMIN.from('equipos').insert({ jugador_1: jugador1, jugador_2: jugador2, nombre: nombre || null })
      if (e) return json(req, { error: 'Error' }, 500)
      return json(req, { ok: true }, 201)
    }

    return json(req, { error: 'Recurso no encontrado' }, 404)
  } catch {
    return json(req, { error: 'Error interno' }, 500)
  }
}

async function handleDelete(req) {
  const userId = await authorize(req)
  if (!userId) return FORBIDDEN_ERR

  const { prev: resource, last: id } = parsePath(req.url)
  if (id === 'unknown') return json(req, { error: 'Falta identificador' }, 400)

  if (!rateLimit(`delete:${userId}`, 20, 60000)) return json(req, { error: 'Demasiadas peticiones' }, 429)

  try {
    if (resource === 'jugadores') {
      if (!(await canDeleteJugador(userId, id))) return FORBIDDEN_ERR
      await ADMIN.from('jugadores').delete().eq('id', id)
      return json(req, { ok: true })
    }
    if (resource === 'partidos') {
      const { data: p } = await ADMIN.from('partidos').select('pareja1, pareja2').eq('id', id).maybeSingle()
      await ADMIN.from('partidos').delete().eq('id', id)
      if (p) await ADMIN.from('parejas').delete().in('id', [p.pareja1, p.pareja2])
      return json(req, { ok: true })
    }
    if (resource === 'fechas') {
      await ADMIN.from('citas').delete().eq('id', id)
      return json(req, { ok: true })
    }
    if (resource === 'equipos') {
      await ADMIN.from('equipos').delete().eq('id', id)
      return json(req, { ok: true })
    }
    return json(req, { error: 'Recurso no encontrado' }, 404)
  } catch {
    return json(req, { error: 'Error interno' }, 500)
  }
}
