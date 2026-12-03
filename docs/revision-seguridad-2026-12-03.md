# Revisión de seguridad de Visual Net — 3 de diciembre de 2026

## Conclusión

La revisión no encontró una vía de inyección SQL en los flujos inspeccionados, y verificó aislamiento de mensajes y cotizaciones para visitantes y usuarios sin rol administrativo. Eso no equivale a una certificación ni a que todas las superficies estén protegidas contra abuso. Antes de abrir tráfico real amplio quedan controles importantes en correo, cuentas y antispam.

Alcance: frontend, API Express, funciones y políticas de Supabase, API pública, dependencias, historial de código propio, cabeceras y registros disponibles. Sin correos reales, pruebas de contraseñas, escaneo de malware, cambios de plan ni eliminación de datos existentes. Las pruebas de escritura SQL se hicieron con fixtures y rollback. Los valores de credenciales y los datos privados de clientes no se incluyen en este documento.

## SQL, permisos y datos

- No hay SQL construido con concatenación de entradas de usuario en los componentes o la API del chat. El frontend utiliza PostgREST y RPC; las funciones de respuesta usan parámetros, SECURITY INVOKER y search_path vacío.
- RLS está habilitado en projects, contact_messages y reply_attempts. El rol procede de app_metadata. Un usuario con user_metadata.role=admin y sin rol confiable no pudo leer, modificar o borrar el fixture ni iniciar respuestas.
- La API pública rechazó lectura de mensajes y auditoría (401), respuesta anónima (401) y filtro de aspecto SQL (403). El listado anónimo de cotizaciones devolvió cero objetos.
- tests/security-database.sql verificó contenido de aspecto SQL guardado literalmente, esquema intacto, límites de campos, URL externa de adjunto rechazada, ruta con traversal rechazada y envío con ruta válida. Las identidades SQL del test son fixtures de autorización; no prueban firmas JWT. La prueba REST anónima cubre la frontera HTTP sin token administrativo.
- Se aplicó bound_public_contacts: límites de nombre, email, mensaje, teléfono, empresa, tipo de proyecto y metadatos de archivo; comprobación de email, ruta de adjunto acotada y nuevas attachment_url públicas prohibidas. No modifica filas anteriores.
- Se conservaron 3 proyectos, 6 mensajes, 6 cotizaciones y 0 intentos persistentes de respuesta después de las pruebas.

## XSS, navegador y sesión

La prueba de navegador inserta marcado malicioso en nombre y mensaje: se muestra como texto y no crea elementos ejecutables. No se encontró dangerouslySetInnerHTML ni eval en el código de aplicación revisado. Las cotizaciones pasan por validación de ruta antes de firmar enlaces; no se abre directamente una URL arbitraria enviada por el visitante.

Se incorporan CSP con scripts del propio sitio, object-src none, base-uri y form-action acotados, frame-ancestors none; X-Frame-Options DENY, nosniff, política de referencias y permisos de cámara/micrófono/geolocalización cerrados. style-src permite inline para los estilos y animaciones existentes; no se habilita unsafe-inline en scripts. Las imágenes HTTPS de terceros siguen permitidas por el catálogo. Un cambio de dominio de API o Supabase requiere actualizar connect-src.

Ante fallo de getSession el cliente vuelve al estado sin sesión en vez de quedar esperando indefinidamente. Esto no reemplaza la autorización del servidor. El panel de ejemplo usa exclusivamente un adaptador local sin transporte; salir hacia /admin conserva el acceso real protegido.

## Registros y errores

- Backend: nuevo X-Request-ID generado por el servidor. Los logs de aplicación guardan solo identificador, ruta conocida, método, estado y duración. No cuerpos, query strings, IPs, correos, tokens ni excepciones del proveedor. Las rutas desconocidas se registran como unknown y devuelven JSON 404 sin reflejar el texto de la URL. Hay pruebas automáticas de estas propiedades.
- Frontend: los mensajes de consola de error se reducen a eventos constantes, sin objetos de error del proveedor o formulario.
- Supabase, ventana consultada: 24 horas. Se observaron respuestas 544 de Storage/edge durante restauraciones, desconexiones por apagado/inicio, advertencias de variables de GoTrue obsoletas y consultas de monitoreo a realtime.subscription durante arranque. La relación existe actualmente. Esos eventos no demuestran una inyección SQL ni por sí solos permiten descartar un ataque.
- Vercel: el conector denegó lectura y se utilizó la CLI del mismo equipo/proyecto. Una hora excedía la retención disponible; en los últimos 30 minutos la consulta inicial no devolvió entradas de runtime. No se interpreta como prueba de ausencia de incidentes. Los registros de infraestructura tienen contenido y retención propios, distintos del logger de la aplicación.

## Dependencias y secretos

La auditoría inicial encontró un aviso crítico de cross-spawn en herramientas de desarrollo y avisos moderados de glob/minimatch. Se actualizó cross-spawn y se acotó un override de glob 14.0.6 dentro de workbox-build, cuya versión vigente todavía pedía glob 11. La compilación y generación de la PWA, con 14 entradas de precache, y las pruebas del build verifican compatibilidad. Debe retirarse el override cuando Workbox adopte una versión corregida.

npm audit final devolvió cero avisos en frontend y backend, incluyendo desarrollo. CI pasa a auditar también dependencias de desarrollo. Este resultado corresponde a la fecha y base de avisos consultada, no garantiza que no aparezcan nuevas vulnerabilidades.

Se inspeccionaron patrones de claves privadas, OpenAI y tokens GitHub en código propio y en el historial disponible (17 commits frontend, 9 backend); no se encontraron coincidencias de esos patrones en código propio. Ejemplos de documentación de dependencias históricas se excluyeron del resultado. No se puede demostrar con este escaneo que una clave haya sido rotada o que no exista otro tipo de secreto. Se amplía .gitignore para entornos locales.

## Pendientes reales, en orden de prioridad

1. **Correo de respuesta — prioridad alta.** El navegador invoca EmailJS con configuración pública y destinatario dinámico. La autorización de Supabase no se transmite como control del proveedor. No se realizaron envíos ni se tuvo acceso a la configuración de plantillas, allowlist, CAPTCHA y claves privadas de EmailJS; no se afirma explotación de la cuenta. Se debe verificar y restringir ese proveedor, y mover las respuestas a un endpoint que valide el JWT y rol administrativo antes de enviar. Cambiar solo la interfaz u ocultar el template ID no revoca la configuración pública anterior.
2. **Antispam y consumo — prioridad alta.** La inserción pública de contactos y subidas anónimas de archivos siguen expuestas a automatización. Límites de texto, extensión y 10 MiB por objeto acotan tamaño, pero no cantidad ni malware. Se necesita un punto de entrada validado en servidor con protección contra bots, cuotas y límites efectivos; validar el tipo MIME no escanea el contenido de un PDF o Excel.
3. **Cuenta administrativa — prioridad alta.** Se encontró 1 administrador y 0 factores MFA verificados. El propietario debe enrolar MFA; no se puede hacer sin su dispositivo. Los registros públicos de Auth están habilitados, aunque el producto no incluye un registro público de usuarios: conviene deshabilitarlos si no se necesitan. Nuevos usuarios ordinarios no obtienen acceso administrativo con las políticas probadas.
4. **Chat — prioridad media.** El limitador de Express es por proceso, no global. Se preparó un borrador WAF para POST /api/chat, 200 solicitudes por IP y minuto, con acción log. No está publicado, no bloquea ni limita actualmente y no es un presupuesto global. Requiere revisión de tráfico, publicación manual y ajuste antes de activar una acción efectiva. También se debe comprobar el presupuesto en OpenAI.
5. **Contraseñas y claves — pendiente de cuenta/proveedor.** Supabase reporta protección de contraseñas filtradas desactivada; esta función requiere Pro o superior. No se hizo una compra ni cambio de plan. No se comprobó la contraseña del usuario ni la rotación de credenciales en proveedores.
6. **Avisos GraphQL.** Los avisos encontrados se refieren a visibilidad del esquema para roles con SELECT. La lectura pública de projects es intencional; la visibilidad de nombres de tablas no implica acceso a filas privadas. Los datos de mensajes y auditoría están sujetos a RLS, probado con usuario ordinario. Reducir descubrimiento de metadatos es una decisión adicional de exposición de API.

## Referencias primarias

- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: protección de contraseñas filtradas](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [Aviso de visibilidad anónima GraphQL](https://supabase.com/docs/guides/database/database-linter?lint=0026_pg_graphql_anon_table_exposed)
- [Aviso de visibilidad autenticada GraphQL](https://supabase.com/docs/guides/database/database-linter?lint=0027_pg_graphql_authenticated_table_exposed)
- [EmailJS: API de envío y parámetros](https://www.emailjs.com/docs/rest-api/send/)
- [Vercel: rate limiting, alcance y límites](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- [cross-spawn: aviso corregido](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- [glob: cancelación de recorridos](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
- [glob: expansión de patrones ignore](https://github.com/advisories/GHSA-qxr8-q827-836c)
