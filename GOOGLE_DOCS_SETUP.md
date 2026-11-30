# Google Docs dentro de Nottas · Configuración para el propietario

## Objetivo
Activar la lectura y los comentarios de documentos originales de Google Docs desde Nottas Android y web, sin crear editor propio ni copiar documentos a la base de datos. Cada persona usa sus permisos de Google.

## Lo que debes configurar tú (una sola vez)
1. Accede a [Google Cloud Console](https://console.cloud.google.com/) con la cuenta que administra el proyecto de Google Calendar ya conectado en Nottas (el que contiene las credenciales \`GOOGLE_CALENDAR_CLIENT_ID\` y \`GOOGLE_CALENDAR_CLIENT_SECRET\` del Worker). **No compartas estos secretos ni los pegues en ChatGPT.**
2. Selecciona ese proyecto y abre **API y servicios → Biblioteca**. Busca **Google Docs API** y pulsa **Habilitar**. No es necesario añadir Drive API para esta modalidad.
3. Ve a **Google Auth Platform → Clientes** (o **API y servicios → Credenciales**, según la interfaz), abre el cliente OAuth 2.0 de tipo **Aplicación web** que utiliza Nottas Calendar, y añade **sin eliminar la URI existente** la siguiente URI de redirección autorizada:
   
   \`https://nottas-assistant-api.losrobles.workers.dev/v1/docs/oauth/callback\`
   
   **ATENCIÓN:** la URI anterior es solo ilustrativa; la URI exacta que debes registrar es:
   
   \`https://nottas-assistant-api.losrobles.workers.dev/v1/docs/oauth/callback\`
4. Ve a **Google Auth Platform → Acceso a datos / Pantalla de consentimiento OAuth** y añade el scope **Google Docs**:
   
   \`https://www.googleapis.com/auth/documents\`
   
   El login pide además \`openid\` y \`email\` para identificar qué cuenta ha autorizado. No concedas acceso general de Drive.
5. Si el proyecto está en **Pruebas (Testing)**, agrega en **Usuarios de prueba** las direcciones de Google que utilizarán Nottas para ver y comentar documentos (director y asistente). Los usuarios fuera de la lista pueden recibir un mensaje de bloqueo. Para uso general, Google puede exigir verificación de la aplicación OAuth.
6. Guarda los cambios y abre Nottas actualizado. Toca un enlace de Google Docs dentro de una nota o tarea; elige **Conectar Google**, autoriza la cuenta en el navegador del sistema y luego vuelve a Nottas para pulsar **Comprobar conexión**.
7. Si el documento está restringido, compártelo directamente desde Google Docs con las personas que deban consultarlo o comentarlo. El enlace en Nottas **no amplía permisos**.

## Qué hace la implementación
- El visor interpreta documentos mediante la **Google Docs API** y muestra texto, títulos, tablas e imágenes compatibles. Es una vista ligera, no reproduce exactamente toda la maquetación de Google Docs ni sustituye su editor.
- La pestaña **Comentarios** lee hilos reales; pulsar un párrafo y **Comentar párrafo** crea un comentario anclado, con posibilidad de responder, resolver y reabrir.
- La cuenta se conecta **individualmente** y su token de renovación queda cifrado en la base de datos D1 de Nottas; no se guarda en notas, tareas, respaldos locales o mensajes.
- Las autorizaciones de Google Calendar institucional y de Google Docs funcionan **por separado**.
- Una cuenta Google sin permiso de comentar puede abrir el documento en solo lectura y ver un aviso.

## Prueba de aceptación
1. Pega un enlace de Google Docs en una nota compartida.
2. Actualiza la app en ambos teléfonos y toca el enlace. Comprueba que se abre la vista interna.
3. Selecciona un párrafo, crea un comentario y verifica que aparece también en Google Docs.
4. Responde y resuelve el comentario; verifica los cambios en el documento original.
5. Mientras está abierto el visor, modifica otra tarea desde la web y verifica que la sincronización Android continúa funcionando automáticamente.

## Límites
- El visor necesita internet; no almacena copias locales de Google Docs.
- Para editar contenido completo y verificar elementos visuales complejos, usa **Abrir en Google Docs**.
- El alcance \`https://www.googleapis.com/auth/documents\` concede lectura y escritura en Google Docs a la integración; el servidor restringe las operaciones disponibles desde Nottas a lectura y comentarios. Autorízalo solo en tu proyecto confiable.
- Si el proyecto OAuth es externo y está en modo Pruebas, sus refresh tokens pueden caducar a los siete días; puede hacer falta volver a vincular o publicar/verificar la app en Google.
