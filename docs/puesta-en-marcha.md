# Configuración y operación

## Demo

`npm ci`, `npm run dev`, abrir `/demo`. No requiere variables ni servicios. Sus cambios desaparecen al recargar. Usar información ficticia.

## Servicios reales

Copiar `.env.example` a `.env`. Configurar URL y clave pública de Supabase, URL de la API e identificadores públicos de EmailJS. OpenAI se configura solo en el backend. Reiniciar Vite al cambiar variables. No reutilizar credenciales históricas sin comprobar su vigencia.

El panel exige `user.app_metadata.role === 'admin'`; asignarlo desde una sesión administrativa confiable, nunca desde user_metadata. Cerrar sesión y volver a entrar tras cambiar el rol. Revisar también RLS y privilegios con `supabase-audit.sql`.

## Base y migraciones

La base existente recibió el endurecimiento administrativo y `private_quotes_reliable_delivery`, cuyo SQL está en `supabase/migrations/20261130235608_private_quotes_reliable_delivery.sql`. Conserva mensajes y archivos, incorpora identificadores y auditoría, modifica políticas y privatiza el bucket.

Es incremental: depende de tablas, columnas y políticas existentes, incluida `contact_submit`. No ejecutarla de nuevo en la base migrada ni usarla como esquema inicial de un proyecto nuevo. La instalación desde cero todavía requiere documentar el esquema inicial.

Las pruebas SQL reales verificaron con rollback: lectura anónima denegada, usuario ordinario sin acceso a mensajes y archivos, administrador autorizado, duplicados rechazados, una sola reserva, incertidumbre persistente, reconciliación demorada y finalización idempotente. No se enviaron correos reales.

## Respuestas y adjuntos

El panel prepara enlaces de 5 minutos y los de correo duran 7 días. Quien posee un enlace puede leerlo hasta su vencimiento. Para renovar, generar uno nuevo desde el panel; no deshacer una respuesta enviada solo para repetir el correo.

Ante `sending` o `uncertain`, comprobar EmailJS y Enviados. Esperar al menos dos minutos desde el intento y confirmar el resultado real: registrar el envío sin repetirlo o permitir otro intento solo si se verificó el fallo. El plazo reduce carreras, no garantiza que el proveedor haya terminado. Una reconciliación incorrecta puede duplicar un correo.

## Reactivación y pausa

1. Restaurar Supabase y esperar ACTIVE_HEALTHY.
2. Verificar configuración, rol y plantillas sin imprimir secretos.
3. Reactivar frontend/backend Vercel y comprobar commit y READY.
4. Probar rutas públicas, `/login`, panel y `/api/health`. Health no comprueba OpenAI.
5. Solo probar entrega de correo a un destinatario propio autorizado con datos ficticios.
6. Cuando se solicite pausa, confirmar ambos proyectos con paused=true y Supabase INACTIVE.

El rate limit del chatbot es por proceso. Configurar límites distribuidos y presupuesto para tráfico relevante. Las credenciales históricas y la protección de contraseñas de Supabase requieren revisión administrativa; la documentación no demuestra rotación de claves.

## Recorrido completo sin servicios

Abrir /explorar o /explorar/admin para usar la interfaz real con datos ficticios. Cada carga crea un adaptador local nuevo; navegar mediante enlaces internos conserva los cambios y recargar los borra. El ejemplo no requiere .env. No se suben archivos: las vistas previas apuntan a un documento ficticio público y no tienen las garantías del Storage real. La bandeja y proyectos reales siguen detrás de /admin y de las políticas del servidor. /demo se mantiene como laboratorio técnico secundario. El mapa externo no se carga en el ejemplo y el chat responde localmente.
