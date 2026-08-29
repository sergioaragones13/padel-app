import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { zod } from 'https://esm.sh/zod@3'

// ---------------------------------------------------------------------------
// Utilidades compartidas de seguridad para las Edge Functions.
// - Verificación de autenticación (JWT del usuario).
// - Rate limiting básico por usuario.
// - Extracción segura de cuerpo JSON con límite de tamaño.
// ---------------------------------------------------------------------------

const FORBIDDEN_ERR = new Response(
  JSON.stringify({ error: 'Operación no permitida' }),
  { status: 403, headers: { 'Content-Type': 'application/json' } }
)

// Cliente con service_role para operaciones de servidor. Esta clave NUNCA
// se expone al cliente/frontend: vive solo en el entorno de la Edge Function.
// Las funciones validan y autorizan manualmente cada operación.
export function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL') ?? ''
  const role = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (!role) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY')
  return createClient(url, role, { auth: { persistSession: false, autoRefreshToken: false } })
}

// ---------------------------------------------------------------------------
// CORS dinámico: solo permitimos orígenes concretos (nunca "*").
// Se configuran en ALLOWED_ORIGINS (separados por coma). Cada origen recibe
// su propio header de vuelta. No usamos cookies (solo Bearer JWT), por lo
// que no es necesario Access-Control-Allow-Credentials.
// ---------------------------------------------------------------------------
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

export const CORS_METHODS = 'GET, POST, DELETE, OPTIONS'
export const CORS_HEADERS = 'authorization, x-client-info, apikey, content-type'

export function corsHeadersFor(req) {
  const origin = req.headers.get('origin')
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      Vary: 'Origin',
    }
  }
  return {}
}

export async function handlePreflight(req) {
  if (req.method !== 'OPTIONS') return null
  const origin = req.headers.get('origin') ?? ''
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    return new Response('ok', {
      status: 204,
      headers: {
        ...corsHeadersFor(req),
        'Access-Control-Allow-Methods': CORS_METHODS,
        'Access-Control-Allow-Headers': CORS_HEADERS,
        'Access-Control-Max-Age': '600',
      },
    })
  }
  return new Response('ok', { status: 204 })
}

// Lee el cuerpo JSON de forma segura, con límite de tamaño.
export async function readJson(req, maxBytes = 50 * 1024) {
  try {
    const text = await req.text()
    if (text.length > maxBytes) return { error: 'Cuerpo demasiado grande' }
    // JSON.parse valida la sintaxis; no se ejecuta nada.
    return { data: JSON.parse(text) }
  } catch {
    return { error: 'JSON inválido' }
  }
}

// Rate limiting muy simple en memoria por clave (p.ej. userId+recurso).
// Limita abusos básicos dentro de cada instancia de la función.
// Para escala se recomienda Redis/Upstash, pero es suficiente para un grupo.
const rateHits = new Map()
export function rateLimit(key, limit = 20, windowMs = 60_000) {
  const now = Date.now()
  const arr = (rateHits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (arr.length >= limit) return false
  arr.push(now)
  rateHits.set(key, arr)
  return true
}

export { FORBIDDEN_ERR, createClient, zod }
