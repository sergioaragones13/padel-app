import { zod, readJson, rateLimit, FORBIDDEN_ERR, getAdminClient, handlePreflight, corsHeadersFor } from '../_shared/security.ts'

// Esquema de validación server-side del apodo
const apodoSchema = zod
  .string()
  .trim()
  .min(2, 'El apodo debe tener al menos 2 caracteres')
  .max(20, 'El apodo no puede superar 20 caracteres')
  .regex(/^[a-zA-Z0-9 _-]+$/, 'El apodo solo puede contener letras, números, espacios, guiones y guiones bajos')

function json(req, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeadersFor(req) },
  })
}

export default async function handler(req) {
  const preflight = await handlePreflight(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return json(req, { error: 'Método no permitido' }, 405)

  // Verificamos el JWT. Es la única fuente fiable de identidad; nunca
  // confiamos en datos que vengan en el cuerpo de la petición.
  const auth = req.headers.get('authorization') ?? ''
  const [, token] = auth.split(' ')
  if (!token || !auth.startsWith('Bearer ')) return FORBIDDEN_ERR

  const ADMIN = getAdminClient()
  const { data: authData, error: authError } = await ADMIN.auth.getUser(token)
  if (authError || !authData?.user) return FORBIDDEN_ERR
  const userId = authData.user.id

  // Rate limiting por usuario
  if (!rateLimit(`register:${userId}`, 10, 60000)) {
    return json(req, { error: 'Demasiadas peticiones' }, 429)
  }

  const { data, error } = await readJson(req)
  if (error) return json(req, { error }, 400)

  const parsed = apodoSchema.safeParse(data?.apodo)
  if (!parsed.success) return json(req, { error: parsed.error.issues[0]?.message ?? 'Apodo inválido' }, 400)

  // Apodo único
  const { data: dup } = await ADMIN.from('jugadores').select('id').eq('apodo', parsed.data).maybeSingle()
  if (dup) return json(req, { error: 'Ese apodo ya está en uso' }, 409)

  const { error: insertError } = await ADMIN.from('jugadores').insert({
    auth_user_id: userId,
    apodo: parsed.data,
  })
  if (insertError) {
    if (insertError.code === '23505') return json(req, { error: 'Ya tienes perfil creado' }, 409)
    return json(req, { error: 'No se pudo crear el perfil' }, 500)
  }

  return json(req, { ok: true, apodo: parsed.data })
}
