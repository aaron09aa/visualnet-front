# VisualNet — sitio web y administración

React 18, TypeScript, Vite, Tailwind, Supabase y EmailJS. Incluye sitio corporativo, portafolio, tour interactivo, formulario de contacto, administración y cliente del chatbot.

## Arranque local

Usar Node.js 24 LTS. Copiar `.env.example` a `.env` y completar los valores del proyecto. Las variables `VITE_*` son públicas: nunca poner claves de OpenAI ni `service_role` en ellas.

```sh
npm ci
npm run dev
```

Supabase requiere `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. El chatbot usa `VITE_API_URL` (local: `http://localhost:3001`); levantar también `aaron09aa/backend-visualNet`. EmailJS requiere servicio, plantilla de contacto, plantilla de respuesta y clave pública. Reiniciar Vite después de modificar `.env`.

## Comprobaciones

```sh
npm run lint
npm test
npm run build
npm audit --omit=dev
```

`build` comprueba TypeScript antes de compilar y generar la PWA. Las pruebas verifican autorización por metadatos confiables y el comportamiento del formulario cuando falla el correo después de guardar.

## Publicación

Vercel: instalar con `npm ci`, compilar con `npm run build` y publicar `dist`. Configurar las variables para cada entorno antes de compilar; Vite las incorpora en el bundle. Las reescrituras permiten recargar rutas internas.

**Antes de integrar este cambio, asignar el rol administrativo y revisar las políticas de Supabase.** Seguir [puesta en marcha](docs/puesta-en-marcha.md) y [auditoría SQL de solo lectura](docs/supabase-audit.sql). El rol de interfaz no protege por sí solo los datos.

El formulario guarda en `contact_messages`; el portafolio usa `projects`; los adjuntos usan `cotizaciones`. El tour contiene datos locales e imágenes remotas. El esquema, los permisos y las plantillas externas aún deben verificarse en sus respectivos servicios.
