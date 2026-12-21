# LA ODISEA — Competencia Deportiva Anual (PWA)

Aplicación web mobile-first con soporte PWA para gestionar la competencia deportiva anual **LA ODISEA** entre 8 amigos, con **Feed fotográfico estilo Instagram** respaldado en **Google Drive** y persistencia en tiempo real lista para **Supabase**.

## Arquitectura de datos y fotos

- **Datos estructurados (puntajes, actividades, equipos, bonos):**
  - En modo demo local: `localStorage` del navegador.
  - En producción compartida entre los 8 amigos: **Supabase (PostgreSQL + Realtime WebSockets)** ejecutando [`supabase/schema.sql`](./supabase/schema.sql) y configurando `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
- **Fotos comprobantes del Feed:**
  - Carpeta raíz en Google Drive: **La Odisea** (`1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7`), con una subcarpeta personal por cada jugador.
  - Puente sin fricción: [`google-apps-script/drive-upload.gs`](./google-apps-script/drive-upload.gs) (Web App de Apps Script que guarda cada foto en la subcarpeta del jugador y devuelve la URL directa para mostrarla en el Feed).

## Acceso Demo

- **PIN de jugadores (los 8 perfiles):** `1234`
- **PIN de Administrador (en Reglas → Panel Admin):** `0000`

## Comandos

```bash
npm install
npm run dev      # Servidor local en http://localhost:5173
npm test         # Tests unitarios del motor de puntuación (Vitest)
npm run build    # Compilación de producción (tsc + vite build)
```

## Puesta en marcha compartida (Supabase + Google Drive + Vercel)

1. **Google Drive (1 minuto):**
   - Abrí [script.google.com](https://script.google.com) con la cuenta dueña de la carpeta **La Odisea**.
   - Creá un proyecto nuevo, pegá [`google-apps-script/drive-upload.gs`](./google-apps-script/drive-upload.gs) y desplegalo como **Aplicación web** (*Ejecutar como: Yo*, *Quién tiene acceso: Cualquier persona*).
   - Pegá la URL resultante (`/exec`) en **Reglas → Panel Admin → Google Drive** (o en `.env` como `VITE_DRIVE_UPLOAD_URL`).
2. **Supabase (3 minutos):**
   - Creá un proyecto gratis en [supabase.com](https://supabase.com), ejecutá [`supabase/schema.sql`](./supabase/schema.sql) y cargá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env` (o en Vercel).
3. **Hosting PWA (2 minutos):**
   - Subí el repo a **Vercel** o **Netlify** (gratis) para obtener un link HTTPS compartible que los 8 amigos pueden agregar a la pantalla de inicio de sus celulares.
