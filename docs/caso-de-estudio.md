# Visual Net: gestión de consultas con privacidad

## Problema y aporte

Un sitio de servicios de redes necesita mostrar proyectos, recibir consultas con documentos y responder desde un panel. La dificultad está en proteger esos documentos y manejar reintentos sin contactos o correos repetidos.

Aaron Alvarado identifica Visual Net como un proyecto propio. El endurecimiento de seguridad, pruebas y demo se realizó con asistencia de Codex. Esta atribución debe acompañar la presentación técnica.

## Arquitectura

React y TypeScript consumen Supabase Auth, Postgres con RLS y Storage privado. EmailJS maneja correo. Express sirve únicamente el chatbot y llama a OpenAI desde servidor. La demo `/demo` carga por separado, reutiliza coordinadores con adaptadores simulados y conserva los datos en memoria.

## Decisiones

**Privacidad en servidor:** rol de app_metadata, privilegios y RLS; el bucket de cotizaciones es privado. Las rutas históricas se convierten a enlaces firmados sin borrar archivos.

**Vencimiento:** enlaces de 5 minutos en panel y 7 días en correo. El enlace concede lectura a quien lo posea; no impide descargar o compartir el documento.

**Identificación de contactos:** hash local del contenido y archivo para conservar UUID en reintentos en una pestaña; Postgres rechaza inserciones con el mismo UUID. No hay deduplicación global entre pestañas o dispositivos.

**Incertidumbre del correo:** reserva atómica y auditoría antes de enviar. Si falla el proveedor o la confirmación de base de datos, se conserva el bloqueo. El administrador revisa el proveedor y reconcilia. No hay una transacción compartida entre EmailJS y Postgres ni garantía de entrega exactamente una vez.

## Evidencia

- `tests/delivery.test.ts`: concurrencia, errores de envío/confirmación, duplicados y rutas de archivos.
- `tests/regressions.test.ts`: autorización por metadatos confiables y orden de persistencia/notificación.
- `tests/browser/delivery.spec.ts`: reintento tras recarga, bloqueo, vencimiento y acceso anónimo.
- `tests/browser/demo.spec.ts`: aislamiento de demo, duplicados, reconciliación, móvil y teclado.
- `tests/database-regressions.sql`: permisos y funciones reales con fixtures y rollback, requiere base compatible.
- GitHub Actions: lint, pruebas, build con TypeScript, auditoría y navegador.

La migración anterior preservó 3 proyectos, 6 mensajes y 6 archivos; se comprobaron hashes del contenido original de proyectos y mensajes. Esa evidencia corresponde a la migración, no al estado futuro de los datos.

## Límites

No se enviaron correos a clientes reales. Entrega y plantillas requieren prueba controlada autorizada. El limitador del chat vive por proceso y no reemplaza un límite distribuido. El esquema inicial de Supabase no está empaquetado para instalar desde cero. La demo muestra datos ficticios y no representa resultados comerciales.

## Capturas de la demo

Datos ficticios, vistas verificadas en navegador.

![Demo en escritorio](images/demo-desktop.png)

[Vista móvil](images/demo-mobile.png)
