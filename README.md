# Visual Net

Sitio corporativo y administración de servicios de redes. Proyecto personal de Aaron Alvarado, con React, TypeScript, Tailwind y Supabase; API Express independiente para el chatbot.

## Recorrido para el portafolio

- Sitio público: [visualnet-front.vercel.app](https://visualnet-front.vercel.app/)
- Caso de estudio: [/sobre-el-proyecto](https://visualnet-front.vercel.app/sobre-el-proyecto)
- Producto completo con datos ficticios: [/explorar](https://visualnet-front.vercel.app/explorar)
- Panel real con servicios simulados: [/explorar/admin](https://visualnet-front.vercel.app/explorar/admin)

Usar Node.js 24 LTS, ejecutar `npm ci` y `npm run dev`. Abrir **http://localhost:5173/explorar/admin**. No requiere .env, contraseña ni servicios. Reutiliza las mismas pantallas del sitio, dashboard, proyectos, formulario, bandeja y respuestas. Un adaptador local conserva cambios solo en memoria; recargar los restablece. Las subidas, enlaces, chat y correos son simulados. No se envían archivos o mensajes a servicios reales ni se reutiliza una sesión administrativa real. Salir del ejemplo devuelve al sitio normal; /admin conserva su protección.

`/demo` permanece como laboratorio técnico complementario de fallos y reintentos; no es la presentación principal.

- [Caso de estudio y decisiones](docs/caso-de-estudio.md)
- [Configuración y operación](docs/puesta-en-marcha.md)
- [Fuentes de los recursos gráficos](docs/recursos-del-tour.md)
- [Backend del chatbot](https://github.com/aaron09aa/backend-visualNet)

## Sitio real

Copiar `.env.example` a `.env` y completar los valores. `VITE_*` es público: nunca incluir claves OpenAI, service_role ni secretos de servidor. Supabase gestiona Auth, proyectos, contactos y adjuntos; EmailJS gestiona notificaciones y respuestas. Login: `/login`.

Las migraciones son incrementales sobre la base existente y **no inicializan una base vacía**. Revisar las instrucciones antes de ejecutarlas.

## Comprobaciones

```sh
npm run lint
npm test
npm run build
npm run test:browser
npm audit --omit=dev
```

Playwright usa Edge en Windows local. En CI usa Chromium: instalar con `npx playwright install --with-deps chromium`. En otro sistema definir `CI=1` para usar Chromium. Las pruebas de navegador interceptan servicios externos; no contactan clientes. El script SQL de regresión usa fixtures con rollback en una base compatible y requiere una sesión administrativa.

## Privacidad y confiabilidad

- Cotizaciones privadas; enlaces de 5 minutos en el panel y 7 días por correo.
- UUID estable en reintentos del mismo contenido en la misma pestaña y restricción única en Postgres.
- Reserva atómica antes del envío de respuestas y auditoría persistente.
- Resultados inciertos bloquean el reenvío hasta revisión y reconciliación explícita.
- Rol confiable en app_metadata, RLS y privilegios de base de datos.

Las mejoras de endurecimiento, pruebas y demo se realizaron con asistencia de Codex. No se afirma entrega de correos a buzones reales; ver límites en el caso de estudio.

## Vercel

Instalar con `npm ci`, construir con `npm run build`, salida `dist`. Configurar variables antes del build. Las reescrituras permiten recargar rutas, incluida `/demo`. Un proyecto Vercel pausado no sirve ninguna ruta. El recorrido completo se puede explorar localmente mientras los servicios reales permanecen pausados.

Para comprobar los recursos del build final: ejecutar primero npm run build y luego npx playwright test --config playwright.production.config.ts. Estas pruebas verifican estilos calculados en escritorio/móvil y el logo local sin Supabase.

## Seguridad

Ver [revisión del 3 de diciembre de 2026](docs/revision-seguridad-2026-12-03.md): controles probados, correcciones y pendientes de correo, MFA, antispam y límites. El ejemplo de portafolio está aislado de servicios reales; no implica que todos los controles de operación comercial estén completados.
