# Puesta en marcha y verificación

## Antes de integrar el cambio de acceso

El panel exige `user.app_metadata.role === 'admin'`. Esta comprobación es de interfaz y no reemplaza la seguridad de la base de datos. Las cuentas existentes sin ese atributo verán “Acceso restringido”.

Asignar el rol únicamente desde un entorno administrativo confiable de Supabase (Admin API con clave de servidor, o SQL Editor). No usar `user_metadata`: el usuario puede editarlo. Ejemplo para un UUID previamente comprobado, conservando los demás atributos:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'UUID_DEL_ADMIN_VERIFICADO'::uuid;
```

Cerrar sesión y volver a entrar para obtener un JWT actualizado. No incluir una clave `service_role` en el frontend.

## Políticas y adjuntos pendientes de comprobar

Ejecutar primero `supabase-audit.sql`, que es de solo lectura. No se ha accedido al Supabase real ni aplicado ninguna migración. Una vez conocido el esquema y las políticas actuales, preparar una migración que garantice:

- `projects`: lectura pública; escritura solo para administradores.
- `contact_messages`: inserción de formularios públicos con validación; lectura, actualización y eliminación solo para administradores. Impedir que la inserción pública falsifique `replied`, `replied_by` o campos administrativos.
- Aplicar RLS y comprobar también privilegios de tabla. Las políticas permisivas se combinan con OR: añadir una política restrictiva en apariencia no neutraliza otra que permita todo.
- Usar el rol de `auth.jwt() -> 'app_metadata' ->> 'role'` en las políticas correspondientes; probar con cuenta anónima, usuario ordinario y administrador.
- Revisar `cotizaciones`: el flujo actual usa URLs públicas. Si los documentos son privados, migrar conjuntamente el bucket, la persistencia de rutas de objeto y los enlaces firmados para lectura y correo; no basta con cambiar el bucket a privado porque rompería los enlaces existentes.
- Definir validación de archivos y límites en Storage; las restricciones del navegador no son controles de seguridad del servidor.

## Prueba funcional con servicios configurados

1. Abrir inicio, servicios, portafolio y tour. Verificar imágenes remotas y los proyectos reales.
2. Entrar a `/admin` sin sesión: debe llevar a `/login`. La ruta histórica de login sigue disponible.
3. Entrar con usuario ordinario: debe mostrar acceso restringido. Entrar con administrador: debe mostrar el panel.
4. Crear, editar y eliminar un proyecto de prueba; comprobar su publicación en el portafolio.
5. Enviar un contacto de prueba y verificar exactamente una fila. Si falla EmailJS después de guardar, debe informar que quedó guardado y no pedir reenviarlo.
6. Probar respuesta y adjuntos con archivos de prueba sin datos reales. Si falla el marcado como respondido después de enviar un correo, el flujo de respuesta aún requiere reconciliación manual; no reenviar sin comprobar el correo.
7. Configurar `VITE_API_URL` y el `FRONTEND_URL` correspondiente en el backend. Probar `/api/health`, conversación y límite de solicitudes. Revisar límites distribuidos y presupuesto de OpenAI antes de producción.
8. Probar recarga de rutas internas en Vercel, instalación de la PWA y actualización del service worker.

Las pruebas automáticas no sustituyen estas comprobaciones con Supabase, EmailJS, Vercel y OpenAI. No se han enviado correos ni utilizado credenciales reales durante esta preparación.
