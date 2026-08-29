import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Crea un archivo .env en la raíz del proyecto.'
  )
}

// Este cliente SOLO se usa para autenticación (signUp, signIn, sesión,
// signOut, reset de password). NO se usa para leer/escribir datos
// directamente: toda la lectura/escritura va por las Edge Functions
// (backend seguro) a través de src/lib/api.js.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
