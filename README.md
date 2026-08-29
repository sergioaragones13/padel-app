# 🎾 Pádel Amigos

Aplicación web para gestionar partidos de pádel entre amigos: histórico de victorias, registros de partidos, generación de equipos equilibrados y programación de fechas.

**Stack:** React + Vite + Supabase (PostgreSQL) en la nube, para que todos compartáis los mismos datos.

## Funcionalidades

- **Jugadores:** añadir y eliminar jugadores del grupo.
- **Partidos:** registrar el resultado de cada partido (parejas y sets ganados).
- **Historial:** clasificación individual (victorias/derrotas/sets) y enfrentamiento directo entre dos jugadores.
- **Equipos:** generador de parejas equilibradas según el rendimiento histórico.
- **Fechas:** programar partidos futuros y cancelarlos.

## Cómo ponerla en marcha

### 1. Crear el proyecto en Supabase (gratis)

1. Ve a [supabase.com](https://supabase.com) y crea una cuenta / entra.
2. Crea un **New project** (elige nombre, región y contraseña de la base de datos).
3. Espera a que se inicialice (1-2 min).

### 2. Crear las tablas

1. En el Dashboard de tu proyecto, entra en **SQL Editor** → **New query**.
2. Copia el contenido del archivo [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo (botón **Run**).
   - Esto crea las tablas (`jugadores`, `parejas`, `partidos`, `equipos`, `citas`) y las políticas de acceso.
   - Por defecto usa **acceso abierto** (cualquiera con la URL puede editar), ideal para tu grupo. Si quieres login, sigue la Opción B comentada en el propio archivo.

### 3. Obtener las claves de conexión

1. En el Dashboard ve a **Settings → API** (o **Project Settings → API**).
2. Copia la **Project URL** y la **anon / public key**.

### 4. Configurar la app

1. Abre una terminal en la carpeta del proyecto.
2. Crea el archivo `.env` a partir de la plantilla:
   ```
   copia ".env.example" ".env"
   ```
   y rellena los valores con las claves de Supabase:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_clave_anon
   ```
3. Instala las dependencias:
   ```
   npm install
   ```

### 5. Ejecutar la app

- En local (desarrollo):
  ```
  npm run dev
  ```
  Se abre normalmente en `http://localhost:5173`.
- Para publicarla y compartirla con tus amigos, puedes desplegar la carpeta `dist` (generada con `npm run build`) en un hosting gratuito como **Netlify**, **Vercel** o **Cloudflare Pages**. Estos permiten definir las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` sin exponer tus claves privadas (solo se usa la anon key, que es segura para este caso).

## Estructura

```
padel-app/
├─ index.html
├─ vite.config.js
├─ package.json
├─ src/
│  ├─ main.jsx
│  ├─ App.jsx            (navegación y datos)
│  ├─ index.css
│  ├─ lib/
│  │  ├─ supabase.js     (cliente Supabase)
│  │  └─ util.js         (helpers)
│  └─ components/
│     ├─ Jugadores.jsx
│     ├─ Partidos.jsx
│     ├─ Historial.jsx
│     ├─ Equipos.jsx
│     └─ Fechas.jsx
└─ supabase/
   └─ schema.sql         (esquema + políticas SQL)
```
