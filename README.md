# 🎾 Pádel Amigos

Lleva el **historial de victorias** de tu grupo de pádel: registra partidos, mira la clasificación, genera equipos equilibrados y programa fechas. Todos tus amigos comparten los mismos datos en la nube.

**Stack:** React + Vite · Supabase (Auth + Edge Functions + PostgreSQL) · GitHub Pages

> **Seguridad:** construida siguiendo prácticas **Secure by Design**. Toda la validación, autenticación y autorización se hace en el **backend** (Edge Functions), nunca confiando en lo que envía el cliente.

---

## ⚡ Puesta en marcha (por pasos)

### 1) El proyecto Frontend ya está en GitHub

Código: `https://github.com/sergioaragones13/padel-app`

### 2) Preparar Supabase (una vez, en el navegador)

**a. Ejecutar el esquema de datos**
1. Ve a tu proyecto Supabase → **SQL Editor** → **New query**.
2. Pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   - Crea las tablas `jugadores`, `parejas`, `partidos`, `equipos`, `citas` y las políticas RLS.
   - ⚠️ Sustituye el esquema anterior: ahora **solo los usuarios autenticados** acceden.

**b. Activar el inicio de sesión (login por email)**
1. **Authentication → Providers → Email** → activa "Enable Sign in with Email".
2. Desactiva **"Confirm email"** para que tus amigos entren directamente al registrarse (opcional pero recomendado para el grupo).

**c. Subir las Edge Functions (el backend seguro)**
1. En tu PC, instala la CLI de Supabase (o usa el Dashboard → Edge Functions).
   ```
   npm install -g supabase
   supabase login
   supabase link --project-ref kzjmbrytfwxhudvwqrga
   supabase functions deploy register api
   ```
2. Configura la variable de entorno de las funciones en el Dashboard:
   - **Edge Functions → `register` y `api` → Secrets** añade:
     - `ALLOWED_ORIGINS = http://localhost:5173,https://sergioaragones13.github.io`
   - (`SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` las inyecta Supabase solas).

### 3) Configurar GitHub Pages (una vez, en el navegador)

1. En tu repo `sergioaragones13/padel-app` → **Settings → Pages** → **Build and deployment → Source: GitHub Actions**.
2. Crea en **Settings → Secrets and variables → Actions** estos secrets:
   - `SUPABASE_URL = https://kzjmbrytfwxhudvwqrga.supabase.co`
   - `SUPABASE_ANON_KEY =` (tu anon key)
3. Sube los cambios a `main` (el workflow `deploy.yml` compila y publica automáticamente).
4. Tu app queda online en: **https://sergioaragones13.github.io/padel-app/**

> ⚠️ El `.env` con claves reales NO se sube (está en `.gitignore`). La anon key es pública por diseño; la clave `service_role` solo vive en el entorno de las Edge Functions.

---

## 🖥️ Desarrollo en local

```bash
npm install
# copia .env.example -> .env y rellena las claves
npm run dev
```
Abre `http://localhost:5173`.

---

## 🔒 Seguridad implementada (resumen)

| Práctica | Cómo se cumple |
|---|---|
| Autenticación | Supabase Auth (bcrypt, JWT verificados, expiración) |
| Autorización / BOLA | JWT verificado en cada petición + RLS en BD + ownership en borrados |
| Validación server-side | Schemas Zod en las Edge Functions (longitud, formato, tipos, máx 7 sets, 4 jugadores distintos...) |
| SQL Injection | Supabase/PostgREST usa consultas parametrizadas |
| Rate limiting | En memoria por usuario en cada endpoint sensible |
| XSS | React escapa el contenido por defecto |
| CORS | Solo orígenes concretos (`ALLOWED_ORIGINS`), nunca `*` |
| Secretos | Nunca en el código; vía variables de entorno/secrets |
| Privacidad | No se exponen emails de otros usuarios en la API |
| Errores | Respuestas genéricas, sin stack traces ni queries |

## 🗂️ Estructura

```
padel-app/
├─ .github/workflows/deploy.yml    # GitHub Actions -> Pages
├─ src/
│  ├─ lib/supabase.js              # solo auth
│  ├─ lib/api.js                   # cliente de las Edge Functions
│  └─ components/                  # Login + Partidos, Historial, Equipos, Fechas, Jugadores
└─ supabase/
   ├─ schema.sql                   # tablas + RLS
   ├─ config.toml
   └─ functions/
      ├─ _shared/security.ts       # auth, rate-limit, CORS, validación
      ├─ register/index.ts         # crear perfil con apodo
      └─ api/index.ts              # CRUD seguro de datos del grupo
```
