# Estado actual de Nottas

## Android 0.27.142 — Escritura continua inspirada en Google Keep (03/12/2026)

- **Diagnóstico basado en video 16:51:38:** al editar «Hola.» y una lista numerada, los retrocesos/Enter podían dejar un renglón vacío o devolver el cursor al principio. La causa principal estaba en `structuralDocumentKey`, `replaceDocumentSelection` y `autoDocumentListMarker`: llamaban a `renderContentBlocks` durante el evento de teclado, destruyendo el DOM activo de WebView y su composición Gboard. Además `sanitizeInlineHtml` descartaba los elementos de párrafo `<div>/<p>` sin preservar sistemáticamente sus saltos de línea.
- **Cambio de arquitectura de interacción:** notas y descripciones de tareas/eventos comparten **un único host `contenteditable`**; al pulsar Enter, Retroceso, convertir listas o reemplazar una selección múltiple, solo se modifica la línea afectada y sus vecinas, nunca se repinta todo el documento. Se actualizan en sitio el árbol, índices y marcadores de lista; cursor, selección y composición se mantienen en el host. Toque en el espacio vacío lleva al último renglón sin crear texto fuera de modelo. Inicio de documento + Retroceso no elimina una línea fantasma ni salta al título.
- **Serialización y retrocompatibilidad:** `editableInlineHtml` normaliza bloques creados por WebView/pegado en `<br>` **solo para almacenar**, conservando formato y enlaces; la escritura visible no se normaliza con HTML regenerado. `cleanNoteBlocks` conserva líneas vacías intermedias y descarta placeholders finales. Se mantiene la estructura de datos `blocks` anterior y los tipos párrafo, encabezado, cita, viñeta, número y casilla; no se ejecuta migración destructiva ni se cambia sincronización local-first.
- **Formato y controles:** selección táctil nativa entre renglones y negrita/cursiva/subrayado/tachado de varias líneas; listas `1.`, `-`, `[]` admiten creación automática, continuación con Enter y salida de lista vacía. La barra no contiene el botón «Todo». Los títulos siguen siendo una línea; los elementos de checklist/subtarea, como en Keep, conservan independencia funcional para marcarse. Los campos multilinea de captura rápida/mensajes continúan usando sus superficies de texto nativas.
- **Google Keep:** fuentes oficiales sobre edición, selección para formato, deshacer/rehacer y checklists independientes: https://support.google.com/keep/answer/2888246?co=GENIE.Platform%3DAndroid&hl=en-gb y https://support.google.com/keep/answer/6395451?co=GENIE.Platform%3DAndroid . No afirmar que se conoce la implementación interna de Keep.
- **Publicación verificada:** Nottas Android 0.27.142, versionCode 223. GitHub Actions 47202424107 completó con éxito (validación JavaScript, compilación Gradle y firma privada verificadas), Release v0.27.142 con `Nottas-v0.27.142.apk` de 3.205.380 bytes, SHA-256 `b6a8ea2c665472ab4d5d5687f13b1c515713f1bca3372c2de96be912c0306497`, versión de código `8c575cb28aa1c3c3aa65abd0c5f9c1cac94c188c`; disponible en GitHub Releases/Obtainium. **Pruebas físicas aún pendientes:** Gboard, selección táctil, listas/numeración, pegar/cortar, Undo/Redo, contenido antiguo y accesibilidad. La validación JavaScript no equivale a interacción verificada.

## Android 0.27.141 — Fecha y hora directas desde Inicio (03/12/2026)

- **Comparación de dos videos:** el atajo de la tarjeta en Inicio abría primero «Editar sin abrir la tarjeta» y después los selectores nativos blancos de Android (`<input type="date/time">`). El selector correcto ya existe en eventos/tareas: calendario mensual oscuro/claro de Nottas y dos ruedas 24 h/minutos. Ruta afectada: `openCardMeta(task,"date"|"time")`, no captura rápida.
- **Corrección:** conservar `openCardMeta` como fuente de contexto y guardado, pero abrir directamente `#cardMetaOverlay.schedulePicker` centrado, compacto, con el calendario `taskInlineCalendarGrid` y la rueda `taskInlineWheel` de la misma identidad visual; **sin formulario intermedio ni selectores nativos**. Calendario ofrece mes anterior/siguiente, cambio de mes/día/año, Hoy, Mañana, Sin fecha; seleccionar un día guarda inmediatamente. Hora muestra ruedas desplazables y botón Listo/Sin hora, guardando al confirmar.
- **Integridad:** `commitCardMetaSchedule` se reutiliza sin cambiar desplazamiento de fechas múltiples, duración del evento, recordatorios, revisión, sincronización ni guardado local-first. Los formularios de categoría, estado, responsable y recordatorio continúan como estaban. Respetar modo oscuro/claro y botón Atrás.
- **Publicación verificada:** Android 0.27.141 / versionCode 222. GitHub Actions 47198948581 completed/success (validación JavaScript, compilación Gradle y firma privada verificadas), GitHub Release v0.27.141 publicado con Nottas-v0.27.141.apk (3.205.380 bytes, SHA-256 4545acb54f17fec4d1278b4533093ddca2f94e88df9fd6eddce4617a90c8d0d0), commit b642c00ed6cc902d5eba9c8fd619ac392ebccb78. Disponible para Obtainium. **Prueba física pendiente:** toque fecha/hora desde Inicio, desplazamiento de rueda, mes/día/año, modo oscuro/claro y persistencia de fechas/duración.

## Android 0.27.140 — Corrección de Enter, listas y selección nativa (03/12/2026)

- **Corrección a la 0.27.139, validada mediante video de uso:** la rueda de numeración no se activaba al escribir `1.` seguido de Enter y el botón «Todo» no resolvía la selección táctil. La versión anterior dependía del tipo de evento `inputType` y de un espacio final, variables en Gboard.
- **Título:** `noteTitle` y `taskText` se declaran de una sola línea, con `enterkeyhint=next`; Enter capturado en `keydown`/`beforeinput` reubica la selección real de WebView en el primer párrafo, no llama `focus()` sobre un div no enfocable. Se añade recuperación limitada para teclados que insertan una línea sin emitir eventos previos.
- **Listas:** la detección usa texto efectivo, incluido espacio no separable, sin depender de `inputType`, y admite `1.`, `1)`, `-`, `*`, `•` o `[]` directamente seguidos de Enter. Enter continúa listas y una línea vacía termina la lista; se mantienen HTML, modelo de bloques e historial.
- **Selección libre:** se elimina completamente la acción «Todo» y la anulación de Ctrl+A. El contenido en notas y descripciones se presenta en un host `contenteditable` de flujo normal (`display:block`) sin controles no editables ni elementos flex entre los párrafos; marcadores de lista pasan a pseudoelementos visuales para que la selección nativa se pueda extender con los tiradores táctiles o cursor. La acción de organizar párrafo se conserva en las opciones de la nota, fuera del texto seleccionable.
- **Publicación confirmada:** Android 0.27.140 / versionCode 221. GitHub Actions 47170252834 finalizó completed/success (validación JavaScript, compilación Gradle y verificación de firma privada), Release v0.27.140 con Nottas-v0.27.140.apk (3.201.284 bytes, SHA-256 da0d7b3ebe43c05de60c78ea15058b0fc14e76561d6bda7f5c74c772231093be), asociada al commit 132ba7c7f1199b3dbe3e026e3bf39e4f5172dc90; disponible en Obtainium. No se modifican almacenamiento, FCM, calendario ni otras pantallas. **Pruebas físicas pendientes:** selección nativa entre párrafos, listas, checks, formato y comportamiento Gboard.

## Android 0.27.139 — Edición de documentos y selectores coherentes (03/12/2026)

- **Enter desde título:** en notas y tareas, Enter tras escribir el título mueve el cursor al inicio del cuerpo continuo, incluidos teclados Android que emiten `beforeinput` en lugar de `keydown`. No crea un salto dentro del título.
- **Listas automáticas en descripción y notas:** escribir «- », «* » o «• » crea viñetas; «1. » o «1) » crea lista numerada; «[] » crea casilla. Enter continúa el tipo de lista y una línea vacía termina la lista. Retroceso al inicio de una lista vacía vuelve a texto. Numeración consecutiva por secuencia, sin reiniciar arbitrariamente con cada bloque.
- **Edición documental:** se mantiene un único host editable por documento para conservar selección entre párrafos. Se añade «Todo» a las barras de formato y Ctrl+A para seleccionar el contenido completo. Formato negrita/cursiva/subrayado/tachado aplicado también a selecciones de varios párrafos, preservando los bloques serializados, la sincronización y el historial de deshacer/rehacer. Es una mejora incremental, no paridad completa con un procesador de textos.
- **Selectores:** captura rápida ofrece el calendario mensual integrado, sin saltar a la agenda completa, y una rueda de horas/minutos en línea con el mismo estilo y medidas del editor de tareas/eventos. «Inicio y recordatorio» de la tarea abre su rueda en línea, sin formulario alternativo; se reutilizan la hora y fecha guardadas, con cambios en el mismo modelo local-first. No cambia la sincronización o programación de recordatorios.
- **Publicación confirmada:** Android 0.27.139 / versionCode 220. GitHub Actions 47166612803 finalizó completed/success, con validación JavaScript, compilación Gradle y verificación de firma privada; GitHub Release v0.27.139 contiene Nottas-v0.27.139.apk (3.201.284 bytes, SHA-256 22ac98369c1deb0a4ffa9d6a6c5715fb2918db2b78a324255b25ebf828a60b13), correspondiente al commit 59f9cd36ae89cb3ce7fab47fedf9d20a4dbb13cc; disponible para Obtainium. **Pruebas físicas pendientes:** Enter con Gboard, selección/copiar múltiples párrafos, edición rica, listas con teclado y selectores de fechas/horas en teléfonos pequeños.

## Android 0.27.138 — Menciones navegables en avisos de pantalla completa (03/12/2026)

- **Causa identificada:** el cuerpo compartido guardaba referencias estables `[[task:ID|Título]]` / `[[note:ID|Título]]`, pero el Worker reducía el push FCM a una vista previa `@Título`, por lo que la pantalla nativa carecía del identificador y mostraba texto inerte.
- **Corrección Worker:** conservar la vista previa legible en `message` y añadir `messageRich` con los tokens originales en pushes normales y de revisión; el replay de avisos también conserva el cuerpo. No modificar la estructura SQL de mensajes ni el formato existente del historial web.
- **Corrección Android:** mostrar referencias como vínculos subrayados `@Título` en la pantalla completa. El toque abre Nottas y entrega tipo/ID/espacio a la interfaz web, que verifica la pertenencia al espacio, sincroniza si falta el elemento y abre la tarea o nota exacta. La vuelta al editor respeta la pantalla anterior, sin forzar el historial de mensajes. Para avisos antiguos con vista previa sin identificador, se recupera el cuerpo por ID del mensaje; si contiene varias referencias, se muestra el historial para escoger.
- **Publicación confirmada:** Android 0.27.138, versionCode 219. GitHub Actions Worker 47140518211 completó con éxito el despliegue en Cloudflare y las verificaciones de salud, OAuth y Firebase. GitHub Actions Android 47140518331 finalizó completed/success (validación JS, Gradle y firma privada). GitHub Release v0.27.138 publicado con Nottas-v0.27.138.apk (3.197.188 bytes, SHA-256 8aed99548f9ba629745d7ccb64be7f8cc4c68f7a219b19a99bdf098e599ff4be), commit 34d903fcc4ea085414969df264b59fdca16ccb29; disponible para Obtainium. **Pruebas físicas pendientes:** abrir desde pantalla completa una tarea/nota vinculada, permisos, bloqueo y retorno al editor.

## Android 0.27.137 — Diagnóstico y refuerzo de alertas (02/12/2026)

- **Fallo reportado:** en 0.27.136 aparecen avisos pero no suenan ni vibran con las notificaciones habilitadas. Se detectó ausencia de `android.permission.VIBRATE` en el manifiesto, requisito del sistema para vibraciones de notificación.
- **Corrección:** permiso VIBRATE incorporado. Al aparecer realmente una pantalla completa reciente de recordatorio, mensaje, respuesta o llamada, un refuerzo nativo breve intenta reproducir el tono seleccionado en su canal y la vibración configurada. Respeta la importancia del canal, permisos de notificación, modo silencio, volumen y No molestar; usa identificador/timestamp para evitar reproducirlo en aperturas tardías o duplicadas. Las notificaciones en segundo plano conservan el sistema Android como vía principal.
- **Prueba integrada:** Ajustes → Notificaciones incorpora «Probar» para cada categoría, con información legible sobre bloqueo por canal silenciado, permisos, No molestar, volumen o ausencia de sonido/vibración. «Elegir» sigue abriendo los canales Android y preservando sonidos personalizados.
- **Sin cambios:** sincronización FCM/WebSocket, planificación de alarmas, editor, bases de datos y aspecto general. Android 0.27.137 / versionCode 218. **Publicación verificada:** GitHub Actions 46910914821 completed/success, JavaScript validado, compilación Gradle y firma privada verificadas; Release v0.27.137 con Nottas-v0.27.137.apk (3.197.188 bytes, SHA-256 d44fe2b45e7c6c555e1b41856759f31858885896735c9ea2bd08c5e5ec3a9bfd), commit d675cbd13ba634171433bf4bcdbec330f07d7d9b. Disponible en Obtainium. **Pendiente:** pruebas físicas de sonido/vibración, DND, pantalla bloqueada y posibles duplicaciones en distintos dispositivos.

## Android 0.27.136 — Avisos con sonido y vibración (02/12/2026)

- Los recordatorios, mensajes y respuestas de pantalla completa, llamadas, nuevas propuestas y actualizaciones de equipo crean canales Android con sonido de notificación del teléfono, vibración habilitada y patrones diferenciados. Los avisos importantes son de alta importancia; las actualizaciones ordinarias permanecen en importancia normal.
- En **Ajustes → Notificaciones**, cinco filas «Elegir» abren la configuración nativa de cada categoría para escoger un tono instalado y modificar vibración sin duplicar controles propios. Una vez creado el canal, Nottas no sobreescribe las elecciones de Android. Se usan IDs nuevos para garantizar valores iniciales en instalaciones anteriores.
- La bandeja persistente del director conserva `setOnlyAlertOnce` en la reconciliación; un push de propuesta nueva puede alertar y no se repite sonido en cada sincronización. Respetar silencio, No molestar, volumen y permisos del sistema.
- **Publicación confirmada:** Android 0.27.136, versionCode 217, Actions 46903814126 finalizó completed/success (JavaScript, Gradle y firma privada), Release v0.27.136 con Nottas-v0.27.136.apk (3.180.804 bytes; SHA-256 61af91b1e9525d381e5833e24c29b6b7034edad904dd1a1dea517782d1585902), commit 2a8c10f221700060506ad8f707760f174dd636e7. Disponible para Obtainium. **Prueba física pendiente:** sonido/vibración con pantalla bloqueada, selección de tonos en Samsung/otros Android, permisos y silencio/No molestar. Sin cambios en D1, FCM, WebSocket ni programación de alarmas.

## Android 0.27.135 — Categorías inteligentes y bandeja «Pendientes» (30/11/2026)

- **Detección de Documentos:** reconocimiento por palabras completas (carta(s), documento(s), oficio(s), solicitud(es), informe(s)) en título del editor y captura rápida; asignación automática de la categoría existente «Documentos» del espacio actual. Respeta categorías escogidas manualmente, no altera títulos y evita coincidencias parciales. Si se elimina la palabra, una sugerencia automática puede revertirse a «Sin categoría».
- **Título de categoría:** al seleccionar manualmente una categoría con el título vacío, se utiliza su nombre como título inicial. Aplica en el editor de tareas/eventos, notas y captura rápida; nunca sobrescribe títulos escritos.
- **Avisos del director:** la cuarta pestaña de la hoja persistente pasa de «Diferidas» a «Pendientes» y muestra trabajos de modalidad Tarea no realizados de espacios Oficina dirigidos por el usuario, con estados Pendiente / En proceso / En espera y fecha límite. Se incluyen en contador y apertura al entrar. «Por agendar» sigue reservado a eventos propuestos; «Por revisar» a entregables enviados a revisión; «Sin cerrar» agrupa eventos sin resultado confirmado e incluye los diferidos para no perder historial ni acceso.
- **Web:** detección de palabras y título sustituto en la rama `feature/nottas-web-initial`, sin afirmar despliegue público.
- **Conservación:** no se modifican recordatorios, revisión y aprobación, horarios, D1, llamadas, sincronización ni API. Versión Android 0.27.135, versionCode 216. **Publicación confirmada:** GitHub Actions 46463301308 terminó completed/success; validación JavaScript, compilación Gradle, firma privada verificada y GitHub Release v0.27.135 con Nottas-v0.27.135.apk (3.180.804 bytes), SHA-256 aad68668923d7c524892b734ccce32058313e970efd43589aeb9d07fb6bcea07, commit 02f38283d160872f4781780fc7ec327d4330b935. Disponible para Obtainium; pruebas físicas pendientes.


## Android 0.27.134 — Categoría compartida Documentos (30/11/2026)

- Nueva categoría **Documentos** en Oficina para cartas, oficios, solicitudes, informes y demás trabajos escritos. Se almacena como categoría general del espacio compartido (no como nuevo tipo de evento ni modalidad), por lo que funciona con notas, tareas y eventos.
- Identidad: icono SVG propio de hoja con esquina doblada y líneas de texto (`ns-event-document`), color azul grisáceo `#6a86a7`; se reutiliza el componente `categorySymbolHtml` y la selección existente, sin emojis ni recursos externos.
- Alta idempotente por espacio al sincronizar: ID `office_document_v1_<workspaceId>` y marcador de versión `office_document_category_v1_<workspaceId>`. Si ya existe una categoría «Documentos», se reutiliza y solo se completa el icono si no tenía uno; no se duplican nombres.
- El icono está integrado también en la rama web `feature/nottas-web-initial` (sprite y categorías); despliegue público web pendiente de verificación.
- Sin cambios en subtareas, estados, recordatorios, revisión, tareas antiguas, D1 ni backend. Android 0.27.134, versionCode 215. **Publicación verificada:** GitHub Actions 46461360380 finalizó completed/success; validación JavaScript, compilación Gradle, firma privada y Release v0.27.134 completadas. APK Nottas-v0.27.134.apk (3.176.708 bytes), SHA-256 a657da35bdde51197b9b1b191af922df088231ae08b9781a2e6b5594ab2f33f1; commit eed8f95dd9ff7e91ea3f0ea57ea8416f0a4ed012. Disponible para Obtainium; prueba física y despliegue web pendientes.


## Android 0.27.133 — Identidad visual de Tarea (30/11/2026)

- **Motivo:** captura en modo oscuro de «Carta de semáforo»: Estado/Pendiente y Responsable/Sin asignar tenían botones genéricos, la hoja Estado carecía de iconos y check vectorial y seguían encabezados «Herramientas del evento» / «Estado del evento».
- **Corrección:** ambas modalidades reutilizan las mismas tarjetas Nottas de selección (stateGlyph, stateCopy, stateIndicator SVG y colores semánticos), con símbolos distintos para Pendiente, En proceso, En espera y Realizada. El selector Responsable se presenta en la hoja inferior existente con iniciales, rol y check vectorial, y deja de usar un menú incrustado improvisado. El control segmentado y chips superiores emplean tokens Design System 1.3, superficies discretas y estados de tema claro/oscuro.
- **Rótulos:** Estado de la tarea, Herramientas de la tarea y subtítulo coherente con la modalidad; los eventos conservan los suyos.
- **Alcance:** solo HTML/CSS/JS de interfaz Android, sin cambiar payload, normalización, recordatorios, revisión, sincronización, Cloudflare ni el modelo de fechas. Versión 0.27.133, versionCode 214. **Publicación verificada:** GitHub Actions 46459917563 completó correctamente la validación del JavaScript, compilación Android, firma privada y publicación. Release v0.27.133 incluye Nottas-v0.27.133.apk (3.176.708 bytes), SHA-256 1cbe52688f72b783959e6fd4788746b0a49e992b08dd275db1a8044fcbf94d5c, commit 358841961f81a435a05bb8e9f4db7d5abffaed05. Disponible para Obtainium; comprobación visual en teléfono pendiente.


## Android 0.27.132 — Modalidades Evento y Tarea (30/11/2026)

- Modalidad itemKind=event|task en la entidad existente. Todo registro previo conserva event por defecto y el circuito Propuesta → Agendada → Realizada, Diferida/Cancelada.
- Tarea: estados workStatus=pending|in_progress|waiting|done (Pendiente, En proceso, En espera y Realizada). Fecha límite opcional; responsable por assignedTo, con selección de miembros. Las tareas no requieren fecha/hora de agenda para confirmarse.
- Conservación: recordatorios múltiples y nativos con fecha (09:00 sin hora), subtareas, listas, notas enriquecidas, categorías, etiquetas, repetición, prioridad, revisión del director, historial de deshacer, espacios, offline y sincronización. Una tarea puede iniciar un evento vinculado.
- Compatibilidad: campos opcionales JSON sin migración D1. Backend separa modalidades y no aplica validaciones de agenda a tareas. Worker desplegado correctamente por Actions 46456058566. Rama web feature/nottas-web-initial con modalidad y estados actualizados; publicación web aún no verificada.
- Versión Android 0.27.132, versionCode 213. **Publicación confirmada:** GitHub Actions 46457343412 terminó completed/success; validación JavaScript, compilación Gradle, firma privada verificada y GitHub Release v0.27.132 con Nottas-v0.27.132.apk (3.176.708 bytes), SHA-256 2cd9a1b75d3174c1147565c1bbc0fcf4133548e917fa2175ebe0598d58e9981c, commit 015273718e04b31b9ace5bd4b301c1042c14098c. Disponible en Obtainium. Pruebas físicas aún pendientes.


## Android 0.27.131 — Mensajes a ancho completo (30/11/2026)

- **Solicitud:** eliminar las franjas laterales del panel «Mensajes al jefe» / «Mensajes al asistente» en ambos temas.
- **Cambio:** se elimina el padding lateral de #assistantNoticeOverlay y el límite de ancho de 520 px; .assistantNoticeSheet ocupa el 100 % del ancho disponible, sin margin lateral y con esquinas superiores redondeadas. Se conservan 14 px de padding interior y el comportamiento del teclado e historial.
- **Alcance:** solo CSS Android en nottas.html; sin cambios en mensajería, estado, FCM, sincronización, backend o web. Versión 0.27.131, versionCode 212.
- **Validación:** inspección de selectores y reglas CSS. **Publicación confirmada:** GitHub Actions `46452678058` completó correctamente compilación, firma privada verificada y publicación. Release `v0.27.131` contiene `Nottas-v0.27.131.apk` (3.172.612 bytes), SHA-256 `8a734365d0eaf32ccb154a82a2151d5f5d2fb44e4598ab8377118b33a4fba4a1`, commit `f61912fb93a09657ee7353d033e7536616f62b55`. Disponible para Obtainium; prueba visual en dispositivo pendiente.


## Android 0.27.130 — Unificar el fondo del panel de mensajes en tema oscuro (30/11/2026)

- **Error reproducible a partir de las 4 capturas del usuario:** en claro el panel tiene fondo uniforme; en oscuro aparecen franjas negras alrededor de la cabecera, separadores y compositor, simulando recorte y pérdida de ancho en director y asistente. Causa exacta: regla global `html[data-theme="dark"] .sheet{background:#000}` frente a `html[data-theme="dark"] .assistantNoticeComposer,.assistantNoticePresetsBlock{background:#1c1c1e}`.
- **Corrección mínima:** unificar **únicamente** el fondo de `#assistantNoticeOverlay .assistantNoticeSheet` en modo oscuro a `#1c1c1e` (incluida la clase `.sheetExpanded`). El contenedor, cabecera, espacio entre secciones, área de mensajes rápidos y formulario quedan visualmente continuos; conserva divisores tenues intencionales.
- **No cambiar geometría:** se conserva íntegra la disposición y altura comprobable de las capturas en modo claro de 0.27.129; ninguna modificación en ancho, padding, altura, teclado, historial, gestos, botones o mensajes rápidos.
- **Regresión evitada:** el cambio está limitado a 394 caracteres de CSS y no modifica JavaScript (sintaxis verificada), autenticación, envío, FCM, menciones, roles, notas/tareas, cursor local-first, sincronización, backend o interfaz web.
- **Publicación confirmada:** Android `0.27.130`, `versionCode 211`, GitHub Actions `46450781260` terminó `completed/success`; pasos de compilación Android, firma privada y publicación en Obtainium completados. Release `v0.27.130` contiene APK `Nottas-v0.27.130.apk` (3.172.612 bytes), SHA-256 `ba4881da12b18723248e29c9fa5a0a87910408012c7d99a11a793b875b3cd230`, apuntando al commit `dfb351785533d406bf29feb35621b87dc8f8ccd3`. **Prueba visual real pendiente** con cuatro combinaciones (asistente/director; oscuro/claro) y teclado abierto/cerrado.


## Android 0.27.129 — Ventana de mensajes adaptable (30/11/2026)

- **Problema visual reportado:** en el espacio del asistente, «Mensajes al jefe» queda cortada por abajo (campo de escritura/Enviar) o se extiende hasta los bordes, especialmente con el teclado abierto. La hoja actual mezcla altura de pantalla casi completa con reglas distintas al plegar historial y teclado.
- **Corrección de presentación:** la hoja «Mensajes» se limita a `min(520px, ancho disponible)`, conserva márgenes de 12 px y esquinas redondeadas completas; cuando el historial está oculto toma solo la altura del contenido y deja de ocupar espacio vacío; al expandirlo, el historial tiene scroll propio. Los mensajes rápidos se desplazan internamente si no caben; cabecera, campo de texto, contador y botón Enviar permanecen visibles.
- **Viewport y teclado:** máximo de altura derivado de `--vv-height` y `safe-area-inset-bottom`, reducción de tamaño del bloque de mensajes rápidos con IME; textos largos y títulos no fuerzan anchura horizontal. La presentación aplica por igual a «Mensajes al jefe» y «Mensajes al asistente».
- **Alcance controlado:** únicamente reglas CSS del componente existente en `app/src/main/assets/nottas.html`; no se alteran gestos de edición, persistencia, payload de mensajes, menciones @, roles, Firebase, Worker, API, sincronización, HTML/JS de las funciones ni la web.
- **Publicación confirmada:** Android `0.27.129`, `versionCode 210`, GitHub Actions `46446781008` terminó `completed/success`; compilación, firma con clave habitual y Release `v0.27.129` verificadas. Asset `Nottas-v0.27.129.apk` (3.172.612 bytes), SHA-256 `aaf5d766c79eb5f98782252648dfa56e6e0e02804537eea77f1f864deed7b7c8`, mismo commit `0a54e531fad73b7caef9ac3ab3cbf425c71cb8bd`. Obtainium dispone de la nueva versión. **Pendiente prueba visual real en Android**, con teclado abierto/cerrado, pantalla estrecha, director y asistente; GitHub Actions no verifica el aspecto visual.


## Android 0.27.128 — corrección de apertura de Google Docs (30/11/2026)

- **Incidencia real en Android:** el visor mostraba «Invalid redirect value. Use "follow" or "manual"» al abrir un Google Docs ya autorizado. Causa: las llamadas del Worker a Google Docs API usaban `redirect:"error"`, incompatible con la fecha de compatibilidad vigente del Worker de Cloudflare. No era un problema del usuario ni requería volver a conectar Google.
- **Corrección de servidor:** las lecturas `documents.get` y los comentarios `documents.batchUpdate` usan una sola función `fetchGoogleDocsNoRedirect()`, con `redirect:"manual"` y rechazo explícito de respuestas HTTP 3xx. Así no se reenvía el bearer token a destinos de redirección. Las excepciones internas ya no se exponen literalmente en la respuesta al cliente.
- **Regresión cubierta:** pruebas automatizadas simulan acceso 200 y redirección 302, comprueban que el modo es `manual` y que una redirección nunca se sigue. No se modifican OAuth, D1, secretos, permisos, tareas, notas, FCM, WebSocket ni la sincronización.
- **Publicación confirmada:** Worker Cloudflare corregido desplegado (GitHub Actions `46443098244`, `completed/success`, con comprobaciones de health, OAuth Calendar y Firebase). CI de backend y sincronización `46442972591` completada con éxito. Android `0.27.128` / `versionCode 209` publicado con firma privada verificable en Release `v0.27.128`, APK `Nottas-v0.27.128.apk`, SHA-256 `aae217473e3abd05759e318d73afb47d84293ea6b0c1ad4a7de7013db5695f0a`; workflow `46443098376` finalizó con éxito. Como la corrección es exclusivamente del servidor, también debería funcionar en `0.27.127` sin actualización. **Prueba real de reapertura y comentarios pendientes**; no afirmar que el documento personal ya se pudo leer.


## Android 0.27.127 — Visor integrado de Google Docs (30/11/2026)

- **Android + web (código):** enlaces HTTPS `docs.google.com/document/d/ID` abren un visor Nottas a pantalla completa con vista estructurada de párrafos, títulos, formatos básicos, listas y tablas. En Android se conserva el documento abierto dentro de la app; «Abrir en Google Docs» utiliza el navegador del sistema exclusivamente como alternativa para editar o consultar elementos complejos.
- **Comentarios auténticos de Google Docs:** lectura de hilos con autores/respuestas y estados; selección de un párrafo y creación de comentario anclado, respuestas, resolución/reapertura. API oficial Docs v1 (`documents.get` con `commentsViewMode=COMMENTS_VIEW_MODE_INCLUDED` y `SUGGESTIONS_INLINE`; `documents.batchUpdate` con `insertComment`/`addCommentReply`). La vista es **simplificada, no pixel-perfect**; imágenes complejas pueden requerir abrir Docs.
- **OAuth por usuario, independiente de Calendar:** rutas `/v1/docs/connection|connect|disconnect`, `/v1/docs/documents/{id}` y `.../comments`; callback pública `/v1/docs/oauth/callback` con PKCE y state de un solo uso (10 min). Utiliza el client ID/secret existente de Google Cloud pero solicita **únicamente** `openid email https://www.googleapis.com/auth/documents` para Docs. No modifica ni amplía la conexión de `calendario@losroblesenlinea.com.ve`.
- **Protecciones de privacidad:** refresh token AES-GCM cifrado en D1, por `user_id`, nunca entregado a la app, PDF ni copias persistidas en Nottas. Google verifica los permisos de cada cuenta; Nottas solo acepta IDs de Google Docs y operaciones de comentario, nunca edición de texto completo. Tablas D1 independientes `google_document_connections` y `google_document_oauth_states` autoinicializadas en primer acceso (DDL reproducido en schema.sql).
- **Sin cambio en sincronización:** no se modifican `items`, `changes`, cursor, notas/tareas, WebSocket, FCM, Google Calendar ni los flujos local-first. Los enlaces permanecen como texto/HTML normal en notas y tareas. No se guarda ni comparte el contenido consultado con otros usuarios.
- **Preparación externa obligatoria antes de autorizar:** habilitar Google Docs API en el proyecto OAuth de Google Calendar, añadir redirect URI `https://nottas-assistant-api.losrobles.workers.dev/v1/docs/oauth/callback`, registrar el alcance `https://www.googleapis.com/auth/documents` en la pantalla de consentimiento y, si está en modo pruebas, añadir los correos de los usuarios permitidos. Instrucciones completas en `GOOGLE_DOCS_SETUP.md`. El propio usuario conecta su cuenta desde Nottas.
- **Publicación confirmada (30/11/2026):** Android `0.27.127` (`versionCode 208`), GitHub Actions `46439377196` completado exitosamente; compilación, firma verificada y APK firmada `Nottas-v0.27.127.apk` (3.17 MB) publicada en Release `v0.27.127`, SHA-256 `93f9cdc105130ef5d9b8e00609419f27b8cd6eda1b9e1b8f21efcaf362216ec5`. Worker backend desplegado exitosamente (GitHub Actions `46439377163`); CI `46438995960` completada sin errores. Web de previsualización `nottas-web-preview` publicada en Cloudflare y verificada por lectura posterior de Worker: `/` y `/index.html` incluyen assets nuevos; `/stable` y `/classic`, login y WSS conservados. Archivos web versionados en `feature/nottas-web-initial` (`0a56108b`). **QA de OAuth real, documentos privados, comentarios y sincronización física pendiente**; configuración del propietario en `GOOGLE_DOCS_SETUP.md` obligatoria.


## Android 0.27.126 — revisión de trabajos, referencias @ y propuestas completas (30/11/2026)

- **Revisión independiente de la agenda:** tareas compartidas pueden activar «Requiere revisión», enviar el trabajo al director, aprobarlo o solicitar correcciones con comentario e historial auditable. Nueva pestaña «Por revisar» en la bandeja del director; contador integrado con los avisos existentes.
- **Notificación confiable:** cada transición aceptada en el servidor genera un mensaje persistente a su destinatario y un push de tipo `assistant_notice`. Si Firebase falla, el cambio sigue guardado y el mensaje permanece disponible. No hay polling ni canales paralelos.
- **Referencias @:** autocompletado de tareas y notas del mismo espacio en los mensajes; editor muestra @Título, almacena `[[task|note:id|título]]` con ID estable dentro de la columna `body` existente, valida en servidor que el destino existe en el espacio, renderiza vínculo y abre el elemento con regreso a la conversación.
- **Propuestas incompletas:** Confirmar exige fecha real y hora válida; formulario ligero solicita solo los campos ausentes. Se validan los accesos desde bandeja, estado de tarjeta y editor. El Worker preserva propuestas incompletas frente a clientes anteriores.
- **Sin migración:** los campos `reviewRequired`, `reviewStatus`, `reviewComment`, `reviewRequestedBy` y `reviewHistory` forman parte del JSON de tareas que ya se sincroniza. El Worker conserva esos campos cuando un cliente antiguo no los envía y asigna autoría/hora del historial en servidor. La respuesta aceptada solo actualiza los campos de colaboración de la revisión exacta enviada, sin sobreescribir contenido local nuevo.
- **Protecciones:** las decisiones sobre trabajos pendientes solo puede tomarlas el director; la app usa los permisos de espacios compartidos; las referencias se validan en backend; no se tocan las estructuras D1, cursores, FCM base, WSS, auth, recordatorios, persistencia de notas ni respaldos.
- **Versiones previstas:** Android `0.27.126` / `versionCode 207`; Worker del mismo commit. Pruebas automáticas de transición y aprobación de agenda agregadas. Comprobar Actions + APK firmada en Release para Obtainium; pruebas físicas entre dos dispositivos y web en nube pendientes.


## Android 0.27.125 — selección nativa en editor continuo (22/11/2026)

- Editor de notas y descripción de tareas con **un único host contenteditable** por documento, sin campos editables independientes por bloque. Permite selección nativa de varios párrafos, viñetas, números y casillas con menú Android o teclado.
- Eliminada la barra negra de «Seleccionar texto / Seleccionar todo / Copiar / Editar» y el modo temporal de lectura. Diseño, casillas, estructura, orden y Undo/Redo existentes conservados.
- Manejo de selección multibloque, cortar, copiar, pegar, reemplazar, Enter y retroceso a través del modelo de bloques; formato multibloque limitado por seguridad.
- Sin cambios en esquema, almacenamiento offline, sincronización, API, FCM, WSS, D1, web o alarmas. Android **0.27.125**, `versionCode 206`.
- **Pruebas reales pendientes** con Gboard/IME, listas anidadas, historial y sincronización. **Publicación para Obtainium pendiente de comprobación**.


## Android 0.27.124 — selección continua y historial de notas (22/11/2026)

- Notas: barra inferior con SVG «Seleccionar texto», «Deshacer» y «Rehacer». El modo de selección ofrece documento temporal de lectura con selección nativa entre párrafos, viñetas, numeraciones y contenido de casillas; acciones Seleccionar todo, Copiar y Editar. Sin cambiar bloques persistidos.
- Descripción de tareas: botón «Seleccionar texto» y misma vista temporal de selección/copia; historial existente de tareas no se altera.
- Historial de notas independiente: hasta 80 snapshots en memoria, agrupación de tecleo a 420 ms, deshacer/rehacer formato, tipos, casillas, estructura y operaciones de jerarquía. Cierra y reabre sin guardar el historial.
- No se alteraron sincronización, almacenamiento, backend ni web. Android 0.27.124 / code 205 publicada y firmada: Actions `45053903156` completado con éxito y APK `Nottas-v0.27.124.apk` en Releases/Obtainium. Validación física pendiente.


## Web — editor con lienzo continuo (20/11/2026)

- Publicado en `nottas-web-preview`: superficies sin tarjetas anidadas en contenido y subtareas; controles existentes y cabecera plegable conservados. Sin cambios Android ni versión APK.
- Subtareas y completadas sin scroll propio de altura 30vh; un solo scroll en editor. «Ir al final» lleva al botón de añadir, que permanece en el flujo del documento. Se preserva la clase `hidden` del grupo de subtareas al editar notas.
- Verificación del Worker confirma nuevos assets, 15 rutas y respaldos `/stable`/`/classic`; QA navegador real y sincronización con Android pendientes.


## Android 0.27.123 — Actualizador integrado (20/11/2026)

- Portado patrón de Rosario con aviso en Nottas, comprobación única al abrir contra GitHub Releases oficial y búsqueda manual en Acerca de Nottas.
- Descarga nativa restringida a `Nottas-vX.Y.Z.apk`, progreso mediante DownloadManager e instalación solicitada explícitamente al sistema, sin instalación silenciosa. Permiso de fuentes desconocidas según Android.
- Nuevos assets JS/CSS, APIs de puente nativo y permiso Android. No modifica sincronización, datos locales ni servicios en segundo plano. Obtainium sigue funcionando.
- Android v0.27.123 / code 204 en main. Build, firma y publicación confirmados en Actions `44773567260`: APK `Nottas-v0.27.123.apk` en Release `v0.27.123` para Obtainium. Prueba física de actualización preservando datos pendiente.


## Android 0.27.122 — Centro de atrasadas (20/11/2026)

- Panel local de vencidas con contador rojo en encabezado; indicador independiente de campana «Por agendar», sin mezclas de estado.
- Apertura opcional al iniciar/volver visible, solo sin otros modales ni teclado. Cierre 4 h, recordatorio en 1 h y novedades reactivan aviso; contador persiste. Acciones Completar y abrir tarea para reprogramarla, reutilizando funciones existentes. Lógica local-first sin conexión.
- Filtros de fechas vencidas, excluyendo propuestas sin confirmar y completadas; fechas sin hora solo pasan al día siguiente; sin alterar backend/sync.
- Código en main, Android 0.27.122 / 203. Pendientes verificar APK en GitHub Releases, comportamiento real de desbloqueo, solapamiento con director y estados offline.


## Android 0.27.121 · Corrección del orden cronológico y posición de Deshacer (20/11/2026)

- Deshacer se ubica en las acciones del encabezado (encendido/apagado, notificaciones y Ajustes), no en barra de búsqueda inferior. Icono lineal coherente con la cabecera.
- Orden temporal relativo al momento actual: futuras primero (ascendentes para Próximas; descendentes para Lejanas), vencidas a continuación (más recientes primero) y sin fecha al final. La vista agrupada usa el mismo comparador.
- Versión 0.27.121 / code 202 en `main`. Pendiente verificar Actions y APK en Releases para Obtainium; pruebas físicas pendientes.


## 20/11/2026 · Nottas 0.27.120: enlaces, orden y deshacer

- Android: enlaces HTTP(S) seguros en contenido enriquecido, «null» corregido y orden cronológico ajustado, sin fecha al final ni prioridad oculta de fijadas.
- Deshacer en barra inferior disponible para tareas completadas, destacadas/fijadas y enviadas a papelera, con historial reciente en memoria.
- Web: enlaces clicables en descripción, bloques ricos y filas de subtareas; Cloudflare actualizado, respaldos conservados.
- APK 0.27.120 (201) publicada en GitHub Release `v0.27.120`; firmado y publicado confirmado en Actions `44731883933`, aunque el run general se canceló después por nuevos pushes. Pruebas en dispositivos pendientes.


## v0.27.119 · Subtareas y foco (12/11/2026)

- Corregida flecha «Ir al final» en Android/Web con SVG de trazo Nottas.
- Web: solo la lista de pendientes tiene scroll limitado a 30vh/300px; el botón «+ Añadir subtarea» ya no pertenece al área con overflow. Se mantiene scroll independiente de marcadas.
- Android: con título no hay autofoco; sin título (tarea o nota, nueva o existente), enfoca título salvo llamada especializada `autoFocus:false`. La web sigue criterio equivalente.
- Publicado Worker web, preservando `/stable`, `/classic` y sincronización; APK Android 0.27.119 / 200 compilada, firmada y publicada en GitHub Releases mediante Actions `43275668042`; pruebas en dispositivo pendientes.


## Seguridad de datos Android y navegación de subtareas (12/11/2026)

- Código Android en `main` con versión 0.27.118 / 199: cambios locales pendientes no son sustituidos por snapshots ni respuestas remotas; en conflicto la revisión local se eleva y se reintenta. Confirmación de subida coteja revisión y `updatedAt` enviados.
- Botón subtareas de ancho total, atajo «Ir al final» tras desplegar; no levantar teclado de tarea/nota al abrir, excepto nota existente sin título.
- Web de previsualización en Cloudflare actualizada con controles equivalentes, archivos principales y respaldos conservados. Pendientes pruebas de navegador y reconexión de datos real.
- GitHub Actions `43272639018`: compilación, firma y publicación correctas; APK `Nottas-v0.27.118.apk` disponible en Releases/Obtainium. Prueba en dispositivo pendiente.


## Ajustes visuales y desplazamiento del editor web (12/11/2026)

- Cambios en rama `feature/nottas-web-initial`: subtareas con scroll interno contenido; barra de formato con selección activa visible; flecha del menú de bloques alineada; área de texto sin aspecto de tarjeta.
- Código subido a GitHub; pendiente publicación Cloudflare y verificación real de mouse, selección de texto y scroll táctil. Android, D1 y WebSocket sin modificar.


Última actualización: 10 de noviembre de 2026 · sincronización bidireccional Android ↔ Web confirmada por el usuario; Android v0.27.117.

**Reanudación entre chats:** comenzar por [CONTINUIDAD.md](CONTINUIDAD.md), que resume el estado operativo y el próximo paso. Este archivo conserva el detalle técnico e histórico.

## Nottas Web — correcciones de editor y jerarquías (12/11/2026)

- Web publicada 14:16 UTC en `nottas-web-preview`: eliminado el selector de tipo inerte durante edición; el `select#type` sigue oculto para distinguir el flujo de creación.
- Menú Nottas propio de siete formatos reemplaza `select` nativo; sombras HTML de tarjetas, diálogos y menús retiradas conforme al Design System.
- Subtareas: sin truncamiento visual a profundidad 12, conservación de campos `{...n}` al normalizar nodos, agrupación de marcadas sin esconder hijos pendientes, textos multilínea de altura automática.
- Test simulado pasó con lista de 69 (31 marcadas y 38 pendientes) y árbol profundo 69/69. Se verificaron sintaxis, DOM, SVG, despliegue y presencia de WSS/sesión sin polling. **Pendiente** confirmación visual en navegador y consistencia con Android.
- No se modificaron API, backend, D1 ni APK; sigue `/stable` como respaldo.

## Nottas Web — paridad visual y de interacción (12/11/2026)

- **Publicación web confirmada:** Worker `nottas-web-preview` actualizado 12/11/2026 13:45 UTC. El backend y la APK no cambiaron; `/stable` mantiene respaldo funcional.
- Tarjetas y editor usan tarjeta fija de subtareas desplegable con un clic, contador de avance y «Elementos marcados» al final con su propia flecha; jerarquía de subtareas original preservada.
- Editor reorganizado en título, chips compactos, notas, subtareas y ajustes secundarios colapsados en «Más opciones». Se añade `web/nottas-float.js` para calendario propio, rueda de hora/minutos, recordatorios múltiples, categoría, estado, prioridad, recurrencia y etiquetas desde tarjeta o borrador del editor.
- Sincronización por FCM/WSS y sesión persistente preservadas; sin polling. Verificación realizada: código JS válido, DOM/SVG íntegros, publicación inspeccionada; pendientes pruebas de UI real y Android bidireccional de estas acciones.

## Nottas Web — categorías nativas y controles de toque (12/11/2026)

- Se publicó en `nottas-web-preview` una mejora de frontend: íconos `ns-event-*`, colores y emoji de categorías idénticos a Android en tarjetas y selector del editor; sin iconos genéricos si existe recurso de categoría.
- Captura rápida en tareas nuevas: sugerencia de fecha/hora escrita en título (`mañana 2p`, `430p`, días y fechas concretas), al aplicar rellena horario y quita las palabras interpretadas. Atajos Hoy/Mañana/Pasado mañana, cuatro horas, botones `showPicker` con fallback del sistema, y resumen interactivo de recordatorios.
- Los chips de fecha/hora, categoría, prioridad, estado, etiquetas y alertas abren el campo de edición. Los checks ahora reflejan inmediatamente el cambio aceptado por `/v1/sync` y revierten el cambio al recibir error/conflicto, informándolo.
- La publicación está en `feature/nottas-web-initial`, con `web/nottas-schedule.js` y `web/nottas-categories.js`, conservando `/stable` y `/classic`. Ninguna modificación en APK, API, D1, FCM ni WSS; sesión persistente intacta y sin polling.
- QA sintaxis/DOM/iconografía, análisis de fechas/horas y simulación de completar/rollback correctos; verificación de archivos publicados en Cloudflare. **Pendiente prueba humana**: clicks reales, sincronización hacia Android, alarmas y hora de cierre según navegador.

## Nottas Web — editor y navegación de espacios mejorados (10/11/2026)

- En `nottas-web-preview` se reemplazó el selector Personal/Oficina de apariencia defectuosa por menú personalizado; se conservan el espacio y la sesión en almacenamiento local.
- Tarjetas ahora permiten completar tareas y marcar casillas/subtareas; muestran prioridad, categoría, estado, horarios y recordatorios. Editor nuevo en `web/nottas-editor.js` maneja bloques ricos y checklist de notas/tareas, subtareas recursivas editables y sus completados, fechas/horas, recurrencia, múltiples recordatorios, categorías/etiquetas, prioridad y estado de reuniones/propuestas. Desde Calendario se puede «Agendar» una tarea con fecha preseleccionada.
- Se reutilizan exactamente los esquemas de entidades Android; campos no tocados preservados mediante copia del `payload`. No se actualizó el código Android, no se modificó backend ni D1, ni se creó APK.
- Se preservan sin variación WSS, FCM, token y sesión; `refresh` incluye `category` en el mismo snapshot; sin polling. Respaldo operativo `/stable` (con assets previos), además de `/classic`.
- Verificación: sintaxis y referencias DOM/SVG, preservación textual del canal WSS y peticiones, despliegue e inspección de Cloudflare realizados. Pendiente validación end-to-end y visual real, especialmente edición de subtareas, hora de cierre, etiquetas/categorías y permisos de jefe/asistente.

## Sesión de Nottas Web que se conserva al recargar — 10/11/2026

- Publicada la persistencia opcional de la sesión previamente vinculada: `localStorage` para «Mantener sesión iniciada» (predeterminado) o `sessionStorage` si se desactiva; validación `/v1/me` y reanudación del WebSocket al abrir. El control se encuentra también en Ajustes → Datos y respaldo.
- Backend PR #12 añade revocación del token individual (`POST /v1/auth/logout`) y clasificación de nuevos dispositivos Web, manteniendo Android y los tokens de los otros dispositivos intactos. GitHub Actions prueba `42930298365` y deploy `42930374923` exitosos, código vivo comprobado.
- Cliente frontend redeplegado en `nottas-web-preview`, con respaldo anterior `/classic` y sin cambiar funciones críticas ni el canal FCM/WSS (verificación textual y JS).
- Pendiente prueba de usuario: recarga, cierre/reapertura, desconexión, logout y sincronización posterior. Se ha confirmado el despliegue, **no** estas pruebas de navegador.
- Sin nueva APK ni cambio de esquema D1.

## Nottas Web — capa gráfica Android adaptada a escritorio (10/11/2026)

- Rediseño publicado en `nottas-web-preview.losrobles.workers.dev`, con respaldo visual original en `/classic`. Código bajo `feature/nottas-web-initial` (no fusionado a `main`).
- Identidad reproducida desde archivos reales de Android: wordmark SVG, 31 símbolos `ns-*` y glifos laterales, tokens del Design System 1.3, geometría, checks, tarjetas, dark mode, sidebar, encabezados y Ajustes.
- Navegación Inicio/Tareas/Notas/Calendario/Equipo/Ajustes; filtros Hoy/Pendientes/Destacadas/Completadas, espacios de cuenta, notas/tareas, tarjetas de checklist y calendario visual Día/Semana/Mes/Agenda de **tareas internas con fecha**.
- Apariencia web configurable localmente; notificaciones, respaldo, colaboración avanzada y funciones Android-only claramente indicadas y no simuladas.
- Conserva funciones originales `request`, `refresh`, `connect`, `save`, `push`, `remove` y WSS, comprobadas por comparación literal con baseline `53093c9`; no polling, ni cambios en Android/backend/D1. No hay APK nueva.
- QA: validación estática JS, referencias DOM/SVG, despliegue y assets inspeccionados en Cloudflare. **Pendiente:** inspección visual real y verificación funcional en ambos dispositivos después del rediseño, incluidos los dos temas.

## ESTADO ACTUAL — sincronización Android ↔ Web confirmada (10/11/2026)

- **Confirmación funcional del usuario:** los cambios de Nottas Android y Nottas Web ahora aparecen automáticamente en el otro dispositivo. Tras reportes de fallos de creación y eliminación, el usuario confirmó que la implementación WebSocket final funciona («Ahora sí»). No atribuir esta confirmación a CI solamente.
- **Arquitectura de referencia que no debe romperse:** Android recibe FCM `sync` para todos los miembros activos, **incluido el autor** (PR #10); la web recibe invalidaciones `sync` por WebSocket autenticado WSS y Durable Object `SYNC_HUB` hibernable (PR #11), y consulta `/v1/sync?full=1` al recibirlas. No hay polling de 8 s o 1,5 s.
- **Ubicación:** backend `main:cloudflare/assistant/src/index.js` y `wrangler.toml`; web `feature/nottas-web-initial:web/index.html` desplegada en `nottas-web-preview.losrobles.workers.dev`. Interfaz web basada en `0305339`, con escucha WSS, sin añadir de nuevo los editores experimentales revertidos.
- **Pruebas vs. publicación:** CI `42905553337` y deploy `42905627037` correctos; despliegue web verificado; funcionamiento en los dispositivos del usuario confirmado. Siguen pendientes pruebas de desconexión prolongada, carga, multiusuario y todos los permisos de oficina. Android sin APK nueva (v0.27.117).
- **Protección de regresión:** cada intervención de sincronización requiere comprobar crear/eliminar notas y tareas en ambas direcciones, sin acción manual de actualización. Mantener los canales FCM y WSS separados en implementación y compatibles con `/v1/sync`.

## Avisos de sincronización Android → Web — 10/11/2026

- Backend PR #11 integrado: WebSocket WSS autenticado por sesión, un Durable Object SQLite hibernable por cuenta, publicación de señales `sync` a los navegadores por cada escritura aceptada; Android conserva el FCM ya probado.
- Cliente web experimental basado estrictamente en `0305339`: solo agrega socket, escucha y refresco cuando llega señal, sin polling, además de reconexión/refresh al volver la pestaña. Despliegue de backend `42905627037` y previsualización web confirmado; CI `42905553337` exitoso.
- Pendiente validación de sincronización en navegador real y Android para altas/bajas de notas/tareas; no está verificada la latencia. Sin nueva APK ni migración D1.

## Corrección FCM same-account desplegada — 10/11/2026

- PR #10 fusionado: `pushWorkspaceSync` incluye al autor en miembros activos; corrige aviso nulo para Personal y omitido para dispositivos propios en Oficina. PR #9 había omitido esta función concreta.
- Tests específicos de alta/baja en Personal/Oficina y suite Worker aprobados (Actions `42903491020`); publicación del Worker confirmada (Actions `42903588121`) y código de Cloudflare verificado. Pendiente validar Android físico.
- Sin cambios de frontend, D1 o APK. Se preserva `web/index.html` de `0305339`. La web base **no hace polling**.

## Nottas Web — versión base vigente restaurada (10 de noviembre)

- Se restauró el contenido de `web/index.html` de commit `0305339` (blob `c45d98d9`) en la rama experimental y se volvió a publicar en `nottas-web-preview` por solicitud explícita del usuario. La reversión anterior a `46429cac` era incorrecta: corresponde a una versión posterior.
- La base vigente **no usa polling**, tampoco Web Push: sincroniza al entrar, refrescar manualmente y después de guardar. La sesión está en memoria y la edición es la básica original.
- Worker API de `main` posterior a PR #9 permanece vigente sin modificación en esta reversión. Android, D1 y APK tampoco cambiaron. Las pruebas end-to-end de latencia y bajas están pendientes.
- Los detalles del apartado histórico de Nottas Web siguiente describen implementaciones **ya revertidas**, no capacidades actuales.

## Nottas Web experimental — 10 de noviembre

**Reversión de regresión (10-11):** Web Worker `nottas-web-preview` restaurado al código de commit `46429cac`, tras reportes de que Web→Android dejó de actualizar instantáneamente. Retirados sondeo web de 1,5 s y aplicación optimista de escrituras; vuelve sondeo web de 8 s. El backend FCM y la APK no se modificaron. Pendiente validar en Android y diagnosticar las bajas. 



- **Ajuste de latencia en previsualización (10-11):** web refresca deltas cada 1,5 s (antes 8 s), evita pisar cambios por respuestas en vuelo y refleja inmediatamente operaciones confirmadas por POST. Publicado en Worker de prueba separado, no en Android. No se ha demostrado todavía sincronización instantánea Android→web; no existe push web, solo comprobaciones periódicas.


- PR #8 (rama `feature/nottas-web-initial`, **sin fusionar**) implementa vista web independiente en `web/index.html` y previsualización en Cloudflare Worker `nottas-web-preview`.
- Separación visible Personal / Oficina, navegación de notas/tareas/papelera, búsqueda, representación de subtareas y bloques checklist anidados, edición básica de subtareas y casillas de notas, fecha/hora y guardado mediante API /v1/sync. Polling incremental 8 segundos en pestaña visible, reconciliación completa periódica, refresco al foco y después de guardar.
- La vinculación de cuenta usa clave temporal de Android y sesión solo de pestaña (`sessionStorage`). Contenido enriquecido no se sobrescribe desde la web; todavía no tiene editor enriquecido completo.
- PR #9 fusionado a `main` y Worker publicado con éxito por GitHub Actions run 42862252735: notificaciones FCM de cambios compartidos y personales alcanzan también a dispositivos de la misma cuenta. La sincronización real web↔Android **no está verificada**.
- No hay cambio de Gradle, APK, datos locales ni base D1. Necesarias pruebas funcionales y de roles antes de considerar Nottas Web estable.

## Cambios v0.27.117 — tarjeta persistente y selección estable de hora

- La única tarjeta-resumen de subtareas se mantiene visible si existen elementos, **tanto abierta como cerrada**, y conmuta el listado al pulsarla. El acceso de la barra de herramientas también alterna el listado; se conserva debajo de la descripción y sin crear tarjetas duplicadas.
- Corregido el cierre involuntario del selector al cambiar entre **hora de inicio** y **hora de fin**: el controlador global ya no trata esos botones como toques fuera del panel. Tocar de nuevo la hora ya activa continúa cerrándolo.
- En la rueda de hora/minutos, tocar un valor distinto lo aplica **inmediatamente**, sin esperar a terminar un scroll animado. Los scrolls programáticos no disparan confirmaciones tardías.
- Tocar el valor central aún ofrece edición numérica; si el campo no tenía hora guardada, se confirma primero el valor visible para evitar discrepancias con el teclado. Enfoque numérico sin desplazar el encabezado.
- Sin cambios de modelo de datos, alarmas ni Cloudflare. **Confirmadas** compilación, firma y Release de v0.27.117 con APK. **Pendiente:** validar gestos, rueda y teclado en Android real, incluida actualización desde Obtainium.

## Cambios v0.27.116 — editor y consistencia visual

- Subtareas existentes: se mantiene **una sola** tarjeta de resumen, la de estilo Design System 1.3. Se oculta el botón de subtareas redundante en las herramientas cuando ya hay elementos; al entrar en ellas se muestra la lista editable.
- Selector de fecha/hora en tareas diferidas o reprogramadas: eliminado el desplazamiento automático de paneles que recortaba título y controles superiores. Cada apertura del selector devuelve el scroll del editor al inicio; el contenido inferior puede quedar fuera del viewport y se alcanza desplazándose.
- Notas existentes con título: se abren sin enfocar el contenido ni elevar el teclado. Notas nuevas y notas sin título mantienen el enfoque de edición.
- Indicador de refresco por gesto: nuevo SVG equilibrado, trazo 1.8 con terminaciones redondeadas y caja de 20 px acorde al sistema de iconos.
- Cambio local del editor HTML/CSS sin modificaciones de datos, Cloudflare ni alarmas. **Confirmada** compilación y firma de APK y publicación de `v0.27.116` en GitHub Releases; **pendiente** prueba real en Android de los cuatro escenarios y actualización por Obtainium.

## Cambios v0.27.115 — subtareas, diferidas y alarmas de equipo

- El editor abre tareas con subtareas contraídas y muestra una tarjeta-resumen con progreso y número de elementos; tocarla abre la lista de subtareas.
- «Añadir subtarea» queda antes de «Elementos marcados», ahora separado al final del bloque.
- Las herramientas de formato marcan visualmente negrita, cursiva, subrayado y tachado activos según la selección del texto, incluidas opciones accesibles aria-pressed.
- Se corrigió la transición Diferida → Agendada/Propuesta: al diferir se conserva la preferencia de recordatorios sin activarlos, se abre automáticamente fecha y después hora; al agendar se recuperan avisos predeterminados cuando faltan. La propuesta vuelve a ser seleccionable tras un diferimiento.
- El estado de propuesta y solicitud de nueva fecha tiene prioridad visual frente al estado diferido; la bandeja del director incluye cambios solicitados y notificaciones de diferimientos.
- El Worker envía mensajes compactos sync_task con secuencia del servidor para actualizar los recordatorios Android en segundo plano. FirebaseMessagingService actualiza el planificador nativo sin requerir WebView visible; la sincronización completa sigue conciliando datos al regresar a la app.
- El Worker activo en Cloudflare ya contiene los nuevos envíos sync_task; la app requiere actualización a v0.27.115. No cambia la base de datos ni el esquema local.
- Pendiente validación entre dos dispositivos (director pantalla apagada/encendida, propuesta → agendada, desfases FCM, fecha/hora, cambios de red) y compilación firmada/Obtainium.

## Cambios v0.27.114 — vencimiento por hora

- Tareas sin hora final vencen al llegar a la hora inicial, no al acabar el día. Si hay hora final, se toma esa; si faltan ambas, se espera al inicio del día siguiente.
- Los intervalos de varios días vencen en la última jornada, según la hora final o al terminar el último día si no se fijó ninguna.
- Actualización del borde y el metadato de fecha a cada cambio de minuto, sin reconstruir la lista; revisión al volver de segundo plano.
- Calendario local utiliza el mismo criterio temporal; mantiene por separado una duración visual de 60 minutos cuando no hay hora final.
- Sin cambios de esquema, alarmas, servicios ni estados de verificación. Pendiente prueba en Android y confirmación de Release firmada.

## Cambios v0.27.113 — unificación visual y depuración editorial

- Nuevo archivo local `app/src/main/assets/design-system.css` cargado después de los estilos históricos y compartido con el catálogo `componentes.html`.
- Tokens de colores (claro/oscuro), radios, superficies, tipografía, separación y geometría de encabezados aplicados transversalmente a listas de notas/tareas, filas del calendario, propuestas, paneles de equipo y Ajustes.
- Checks de calendario, notas y subtareas normalizados a diseño circular azul, manteniendo su lógica y gestos existentes. Editor de tareas: ejes visuales comunes de volver/check/título/estrella.
- Eliminados más de 40 textos redundantes o instructivos de Ajustes, navegación lateral, filtros, ayudas del editor y vistas compartidas. Permanecen las advertencias y estados necesarios.
- Catálogo visual sincronizado con los tokens de producción y actualizado a Design System 1.3. `DESIGN_SYSTEM.md` incorpora norma editorial de textos breves y excepciones funcionales de layout.
- Queda pendiente validar visualmente en Android, especialmente tema oscuro, controles pequeños, desplazamientos y apertura de recordatorios; no hay cambios de datos, sincronización ni servicios.

## Cambios v0.27.112 — Design System 1.2

- En Ajustes → Acerca de Nottas → Componentes: ruedas de hora más ligeras, sin recuadro azul; resumen simplificado, calendario mensual con mes/año pulsables y rueda secundaria de mes/día/año.
- En el editor real de tareas/eventos: selector de hora con selección visual tenue, fecha mensual con título «Noviembre 2026» y nueva selección detallada de mes/día/año mediante ruedas, aplicada solo al pulsar «Listo» y utilizando las validaciones existentes.
- En el calendario principal se normaliza el encabezado de Mes/Agenda sin «de» (por ejemplo, «Noviembre 2026»).
- En recordatorios Android, se normaliza la geometría del encabezado: altura 56 dp, objetivo de flecha 44 dp, separación 8 dp, wordmark con alineación óptica, margen de contenido común.
- DESIGN_SYSTEM.md amplía el catálogo a 14 familias, incluida posición y alineación. No se han cambiado respaldos, datos ni sincronización.
- Publicación: GitHub Actions compila y firma para Obtainium. Pendiente validación visual/funcional en dispositivo.

## Cambios v0.27.111 — selectores de hora y fecha en el laboratorio

- El catálogo «Componentes de Nottas» incorpora una rueda de horas/minutos con scroll-snap y edición directa del valor central, además de un selector mensual de fecha con navegación, «Hoy» y selección de día.
- Se añaden botones de muestra para Día/Semana/Mes/Agenda, exclusivamente como referencia gráfica. Las vistas de calendario reales y los selectores de producción no se modifican.
- Todo es local y demostrativo: no cambia eventos, alarmas, ajustes de tema, sincronización ni datos de usuario.
- Pendiente verificar en Android el desplazamiento, edición, selector mensual, adaptación a pantallas estrechas, temas, navegación y publicación firmada por Obtainium.

## Cambios v0.27.110 — catálogo de componentes (fase 1)

- Nueva pantalla de laboratorio en Ajustes → Acerca de Nottas → Componentes de Nottas. Muestra seis familias: tipografía, iconografía, botones, checks/switches/filtros, tarjetas y colores/superficies.
- Vista previa clara/oscura y controles demostrativos independientes de las preferencias y datos reales. Archivo local `app/src/main/assets/componentes.html`; no utiliza CDN, servicios de red ni bibliotecas externas.
- Navegación de retorno desde la flecha de Ajustes y Back de Android hacia «Acerca de Nottas». Mantiene intactos los formularios operativos y los recordatorios nativos.
- Nueva especificación `DESIGN_SYSTEM.md` con inventario de 13 familias, propuestas de tokens, licencias candidatas y plan de adopción progresiva.
- La tipografía Inter y la biblioteca Lucide siguen en evaluación: NO se han incorporado sus archivos ni migrado los componentes de producción.
- Pendiente validar en Android el iframe de la galería, scroll, controles interactivos, temas, vuelta atrás, y confirmar APK firmada/Obtainium.

## Cambios v0.27.109 — cambio directo de Propuesta y recordatorios desde tarjeta

- Tocar «Propuesta» confirma directamente a «Agendada», sin abrir las opciones de estado. Tocar «Agendada» abre el menú habitual con Realizada, Diferida y otros estados. Funciona en tarjetas y en el editor del espacio compartido autorizado.
- Se registra la aceptación en el historial, se conserva el resto del evento y se sincroniza el estado confirmado.
- El metadato de recordatorio en la tarjeta abre un panel de edición rápida, consistente con los de fecha, hora y categoría. Permite elegir múltiples avisos, quitarlos o usar «Sin aviso», y ofrece acceso al editor completo para alertas personalizadas.
- La configuración se guarda en `reminders`/`reminder` y activa la sincronización con las alarmas nativas. No modifica Cloudflare ni el esquema de datos.
- Pendiente comprobar en ambos roles, la lista de recordatorios y Obtenerium.

## Cambios v0.27.108 — wordmark monocromático en recordatorios

- El encabezado nativo de recordatorios individuales y múltiples aplica al mismo wordmark original el tratamiento monocromático de Ajustes → «Acerca de»: negro y opacidad del 78 %, en lugar de los degradados azul y naranja.
- Se conserva el tamaño discreto, la alineación del chevrón, el área táctil y la acción de volver de v0.27.107. No se alteran recordatorios ni sincronización.
- Pendiente validar visualmente el resultado en Android (individual y apilado). APK firmada mediante GitHub Actions para Obtainium.

## Cambios v0.27.107 — identidad visual en el encabezado de recordatorios

- Las pantallas nativas de recordatorio individual y recordatorios apilados sustituyen el texto «Nottas» por el mismo wordmark vectorial de la barra lateral (`nottas_wordmark.svg`), conservando su diseño, las dos T estilizadas y sus colores. Se entrega como recurso Android VectorDrawable, sin WebView adicional.
- La flecha tipográfica anterior se sustituye por un chevrón vectorial uniforme, alineado verticalmente con el wordmark, con área táctil de 44 dp.
- Se centraliza el encabezado en una función nativa compartida por las dos modalidades, manteniendo la acción de volver sin completar ni posponer recordatorios.
- La marca se presenta discretamente con un tamaño equivalente al encabezado anterior; no se modifican las acciones de recordatorio.
- Pendiente comprobar la representación y proporciones del vector y el retorno en Android con la APK instalada.

## Cambios v0.27.106 — degradado translúcido bajo la búsqueda y el dock

- Se añade una capa decorativa de desenfoque de fondo detrás de la búsqueda, los botones flotantes y la barra inferior: el contenido de la lista continúa siendo perceptible, pero suavizado.
- El efecto utiliza `backdrop-filter` con degradado de transparencia desde la parte superior y tintes diferentes para los temas claro y oscuro; no desenfoca la búsqueda ni los iconos.
- La capa no captura pulsaciones ni gestos (`pointer-events:none`) y queda debajo de los controles interactivos; se adapta al espacio mayor del dock inferior.
- Se desactiva en la papelera y cuando se usa el teclado para evitar tapar resultados durante la edición. Hay un degradado alternativo para Android WebView sin compatibilidad con blur.
- Pendiente inspección visual en Android: buscar, desplazarse bajo el dock, abrir el calendario, tema oscuro, modo teclado y papelera.

## Cambios v0.27.105 — protección contra recordatorios fantasma

- Corregido el caso real «Test» en Oficina (evento rechazado con recordatorios aún activos): los eventos rechazados, cancelados, pendientes de aprobación, diferidos, realizados, no realizados, eliminados o completados no programan alarmas.
- La WebView entrega a Android el conjunto de tareas elegibles y las alarmas con identificador de tarea, espacio de trabajo y ocurrencia. El planificador nativo verifica esas condiciones de nuevo, incluso si recibe datos antiguos.
- Cada actualización local o sincronización remota reprograma las alarmas, cancela las obsoletas y retira notificaciones ya visibles correspondientes a eventos invalidados. Los snoozes solo sobreviven si su evento y su fecha siguen activos.
- El receptor de Android comprueba la vigencia del evento tanto al reclamar una alarma como justo antes de mostrar una notificación; la actividad a pantalla completa también valida sus acciones.
- La búsqueda de tareas incluye coincidencias rechazadas/canceladas en «Otras coincidencias» sin mostrarlas en los filtros normales. Se conserva el historial remoto y la evidencia en Cloudflare.
- Se añaden metadatos de espacio y estado a los registros nativos y una lista local limitada de notificaciones emitidas para su invalidación.
- Pendiente prueba en ambos teléfonos y sincronización al iniciar tras la actualización; un teléfono desconectado no puede conocer cambios remotos hasta sincronizar.

## Cambios v0.27.104 — simetría de controles, gesto de recordatorios e interruptores azules

- Captura rápida: el botón «Elegir» ocupa el ancho flexible disponible hasta el borde derecho, alineado con calendario y recordatorio de la fila superior. Ajustes de separación y tamaño para pantallas estrechas.
- Hoja «Recordatorio» y otros selectores de opciones: el handle ahora dispone de área táctil ampliada y admite deslizamiento hacia abajo para cerrar. La hoja sigue al dedo durante el gesto; al soltar completa el cierre o vuelve a su posición si no alcanza el umbral. El gesto hacia arriba no realiza ninguna acción. El selector es dinámico y no estaba incluido en el controlador de las hojas normales.
- Diseño consistente: se sustituyó el verde de los interruptores grandes y pequeños por azul de Nottas (con adaptación al tema oscuro) en toda la aplicación, incluido el selector de hora.
- Sin cambios de sincronización, modelo de datos ni servicios externos. Pendiente prueba en Android antes de considerar cerradas las incidencias.

## Cambios v0.27.103 — reconstrucción del selector de rueda y controles simétricos

- Corrección estructural de las ruedas: alturas, rellenos y ventana visible coherentes con el centrado de filas de 48 px. El valor central deja de duplicarse porque se elimina el botón superpuesto que interceptaba los gestos.
- El elemento de la rueda seleccionado se resalta en su propia posición; leer el desplazamiento en cada fotograma y ajustar a la fila más cercana al terminar evita saltos, selecciones tardías y desajustes con la hora guardada. Un toque en el valor central permite escribir directamente la hora o los minutos.
- Estilo general del selector: handle más pequeño y consistente, espaciado del encabezado, selector y sección de recordatorios, realce suave de la fila seleccionada y compatibilidad con modo oscuro.
- El botón «Elegir hora» usa un chevrón SVG del sistema en vez del carácter tipográfico desalineado.
- Calendario y recordatorio de captura rápida comparten caja cuadrada, color, borde, radio y tamaño de icono; el número de recordatorios pasa a una insignia superpuesta que no desplaza la campana.
- Pendiente comprobar en Android los gestos rápidos, la inercia, la edición numérica y el guardado de la hora. El cambio reutiliza el componente existente y no altera los servicios compartidos.

## Cambios v0.27.102 — captura rápida: iconos, calendario, rueda y categorías inteligentes

- Alineados el icono de recordatorios y el botón nuevo de calendario en la misma fila y con el mismo tamaño.
- Nuevo acceso a la agenda/calendario existente desde captura rápida, con vistas y eventos intactos. Al cerrar el calendario se recupera el borrador de captura sin cambiar el título, recordatorios, fecha, hora o categoría; al abrir un evento se mantiene el retorno al calendario.
- Captura rápida reconoce automáticamente nombres de categorías disponibles en el texto, como «Consejo Directivo»; selecciona la categoría sin extraer ni modificar esas palabras. Prioriza coincidencias completas y nombres más largos, y no anula una selección manual. Al quitar la coincidencia vuelve a «Ninguna» si no hubo selección manual.
- Sustituido el control nativo Android de hora por un botón que abre la rueda existente de Nottas (horas y minutos con desplazamiento). La rueda conserva sus ajustes de recordatorio sin modificar el editor de tareas.
- Pendiente comprobación Android: teclado, alineación, categorías, rueda y retorno tras abrir/cerrar calendario. Sin cambios de esquema ni Cloudflare.

## Cambios v0.27.101 — categorías visibles y horarios abreviados

- Captura rápida: el selector de categorías se muestra como carrusel horizontal de iconos con sus nombres, inmediatamente bajo el título. El desplegable antiguo no ocupa espacio mientras el teclado está abierto. La categoría seleccionada queda resaltada; el carrusel puede desplazarse lateralmente.
- Reconocimiento de hora: se aceptan 2p, 2a, 430p, 430a, 02p, 02a, 0430p, 0430a y otras variantes equivalentes con AM/PM implícito. Las horas se validan y convierten a formato 24 horas, respetando los marcadores en línea.
- Categoría «Acto presencial» con icono lineal de presentador y atril, diferenciada de «Actividad». Se añade a los espacios compartidos existentes con una migración independiente, sin repetir las categorías previas.
- Pendiente validación visual con teclado físico/táctil Android; no hay cambios en servicios Cloudflare.
- APK de Android firmada y distribuida mediante el flujo habitual de GitHub Actions para Obtainium.

## Cambios v0.27.100 — marcadores temporales integrados en el título

- Captura rápida: el campo de texto admite píldoras de fecha y hora en línea. «Test mañana» se representa como «Test [mañana]» dentro del propio campo, no en una segunda fila.
- Reconocer un marcador conserva los espacios circundantes durante la edición; al guardar o ampliar la captura se normalizan y recortan, de modo que el título queda en «Test».
- Pulsar la X o Backspace/Eliminar junto a una píldora restaura en su posición la palabra editable. Si el texto rechazado se borra o modifica, al reescribirlo se vuelve a sugerir.
- El nuevo campo respeta composición IME, inserción de texto plano y foco de teclado de Android WebView; queda pendiente comprobarlo en dispositivos reales.
- Nueva versión distribuible mediante APK firmada por GitHub Actions y Obtainium.

## Cambios v0.27.99 — marcadores rápidos y gesto visible de descarte

- Captura rápida: el título muestra únicamente el texto de la tarea; las expresiones interpretadas como fecha u hora se extraen y aparecen como píldoras inmediatamente debajo del campo, sin duplicarse.
- Quitar una píldora recupera las palabras en el título. La supresión deja de ser permanente: al editar o borrar la palabra y volver a escribirla, el marcador se ofrece de nuevo.
- Backspace sobre una píldora situada al final recupera la expresión para editarla con el teclado.
- Bandeja de propuestas: cada aviso señala visualmente el deslizamiento; el desplazamiento horizontal mueve la tarjeta en tiempo real y conduce al diálogo de opciones de descarte, sin abrir accidentalmente el evento.
- La acción de descarte mantiene la distinción entre ocultar el aviso local y rechazar la propuesta compartida. Sin cambios en Cloudflare ni Firebase.
- APK firmada vía GitHub Actions para actualización mediante Obtainium. Requiere verificación manual en Android.

## Cambios v0.27.98 — cierre de interacción de la bandeja

- Añadido «Revisar después» explícito al pie de la bandeja. Cierra sin confirmar, rechazar ni eliminar pendientes, conservando el aviso persistente.
- Corregido el evento táctil de descarte: un swipe horizontal abre únicamente el menú de opciones y suprime el clic sintético que podía abrir el evento por error.
- No se modifica Firebase, Cloudflare ni el esquema de persistencia.

## Cambios v0.27.97 — subtareas, captura rápida y decisiones del director

- Editor: los círculos de subtareas se centran verticalmente respecto del texto, incluso si ocupa varias líneas.
- Captura rápida: los indicadores detectados de fecha/hora aparecen como píldoras removibles. La primera pulsación de Backspace sobre el texto al final desactiva el reconocimiento y conserva las palabras. El descarte de interpretación se recuerda durante esa captura.
- Dirección: X y swipe en tarjetas de propuestas abren un menú que separa ocultar solo el aviso en ese dispositivo de rechazar el evento compartido.
- Dirección: propuestas en bandeja cuentan con botones Confirmar/Rechazar. El estado compartido sale inmediatamente de pendientes al resolverse.
- Rechazados/cancelados no aparecen en listas activas, Calendario ni Agenda; permanecen en los registros sincronizados para historial.
- Notificación persistente Android: conserva el contador ya existente y ahora abre directamente la bandeja mediante intent seguro consumido una sola vez. Al abrir Nottas, el director revisa pendientes en un panel que también admite varias propuestas y «revisar después».
- Sin nuevas credenciales ni modificaciones del sistema de push bidireccional ya reparado; validación de experiencia en teléfono pendiente.

## Cambios v0.27.96 — datos públicos Firebase centralizados

- Recuperados los cuatro valores públicos del proyecto Firebase Android original de Nottas (Project ID, Sender ID, App ID y clave de cliente) de la configuración existente, sin regenerar proyecto ni alterar identidades.
- Configurados en Cloudflare Worker mediante las variables públicas FIREBASE_* del archivo wrangler.toml; no se incluye la clave privada del servicio FCM.
- /v1/client-config entrega la configuración común a ambos teléfonos. v0.27.95 incorporó reintentos automáticos al abrir Nottas, que esta versión conserva.
- El flujo de despliegue verifica que los valores públicos estén completos; pendiente prueba real de llegada de eventos y mensajes en el director.
- No se toca la sesión, Workspace Oficina, tareas ni ajustes de cuenta existentes.

## Cambios v0.27.95 — configuración automática de Firebase

- Detectado en captura del director: «Push no configurado» con formulario vacío, por lo que la sincronización Cloudflare funciona pero ese teléfono carece de recepción FCM.
- Identificado fallo local: autoconfiguración intentada solo una vez y silenciosamente abandonada cuando el Worker no suministraba los cuatro valores públicos.
- El cliente ahora inicia configuración desde el arranque normal, vuelve a revisar el estado nativo tras configurarse y reintenta cada 15 segundos únicamente mientras carezca de Firebase y la app esté visible; no hace polling de tareas.
- La interfaz distingue falta de configuración pública del Worker de la espera normal del token; no solicita crear una identidad nueva.
- El despliegue GitHub Actions ahora verifica el endpoint público Firebase sin publicar ninguno de los valores y advierte si faltan. Si el Worker no los tiene, el servidor debe configurarse una sola vez; el cliente por sí solo no puede inventarlos.
- Pendiente: verificar valores públicos de Worker y recepción automática en el director en dispositivo real.

## Cambios v0.27.94 — recuperación del token FCM rechazado

- Localizada debilidad: el servidor aceptaba el registro de un token Firebase sin comprobar que FCM aún lo reconociera. Aunque Firebase lo rechazara, Android podía volver a registrar el mismo token local obsoleto indefinidamente.
- Todo registro FCM realiza una comprobación real mediante la misma cuenta Firebase y envío que las llamadas, los mensajes y la sincronización. Si el token es definitivamente inválido (404/410 o UNREGISTERED), el servidor lo desactiva y responde con un código específico.
- Android elimina el token rechazado, solicita uno nuevo y registra el nuevo token automáticamente. Se conserva la identidad del usuario, el espacio Oficina, los permisos y los datos.
- Al reconocer un token nuevo, el Worker envía inmediatamente una señal sync a todos los espacios autorizados de la cuenta, además del mensaje reciente pendiente no leído, para recuperar cambios que quedaron sin aviso cuando el destinatario no tenía token.
- La verificación se realiza en primer plano y no usa sondeo cada 15 segundos. Los tokens registrados y válidos no provocan reenvíos de mensajes antiguos.
- Se retiró la pantalla pasiva «Respuesta guardada, aviso no confirmado» tras la confirmación de guardado; el receptor recibe el aviso recuperado cuando restablece su registro FCM.
- Nuevas pruebas de registro de token válido, inválido, error de servidor y registro repetido sin duplicaciones.
- Pendiente validación en ambos teléfonos de recepción instantánea; una aceptación de FCM no es una garantía física de entrega ni de apertura de pantalla completa bajo restricciones de Android.

## Cambios v0.27.93 — FCM simétrico y autorreparación del destinatario

- Confirmada discrepancia de código: las llamadas limpian tokens FCM inválidos; los avisos generales de sincronización los ignoraban y descartaban sus errores.
- El Worker usa la misma ruta para llamadas, avisos, mensajes y cambios. Informa intentos y aceptaciones FCM (no confirma que el sistema haya mostrado una pantalla).
- Se verifica y renueva la asociación token-dispositivo-cuenta al volver a primer plano; se revisa periódicamente (solo en primer plano, mínimo 2 minutos) sin polling de contenido de 15 s.
- Mensajes de estado diferencian correctamente guardado en la nube y aceptación del aviso por Firebase.
- Pruebas automatizadas de envío asistente→director añadidas. Sigue pendiente prueba real en director con permisos Android, FCM y conectividad.
- No se borra el espacio Oficina, no se cambian identidades ni se limpian datos.

## Cambios v0.27.92 — sincronización de eliminaciones y respuestas

- La sincronización completa en Cloudflare ahora incluye bajas de tareas/notas, filtrando por espacio y comprobando que el snapshot esté completo.
- El cliente protege eliminaciones locales pendientes contra copias remotas antiguas; no se borran datos ni cuentas durante la migración.
- Las respuestas Android distinguen «guardada» de «push aceptado». Se agrega recuperación de notificaciones recientes no leídas mientras la aplicación está visible.
- Dependencia: confirmar despliegue del Worker en GitHub Actions; la cuenta Cloudflare conectada a esta conversación no expone la D1 de Nottas.
- Pendientes pruebas reales en ambos teléfonos, especialmente recepción de avisos con la aplicación en segundo plano.

## Cambios v0.27.91 — recuperación de sincronía y lista

- La ordenación distingue fecha programada, creación y modificación; se preservan las preferencias existentes y se adopta «próximas primero» para nuevas configuraciones.
- Se añadió reintento de fallos con backoff, conciliación en primer plano cada 75 s como respaldo de FCM y actualización al deslizar hacia abajo.
- Los cambios locales pendientes se conservan hasta confirmación remota. No se reintroduce polling cada 15 s ni consultas en segundo plano.
- Requiere prueba en ambos teléfonos, con Firebase disponible/ausente, red intermitente y cambios simultáneos.

## Cambios v0.27.90 — espaciado del logotipo en Acerca de

- Reducido de 12 a 4 px el margen inferior del ícono azul para acercar el logotipo monocromático «Nottas» sin cambiar sus dimensiones ni el subtítulo.
- La corrección se limita a «Acerca de»; íconos, marca lateral, notificaciones, datos y funciones sin modificaciones.
- APK firmada mediante GitHub Actions para distribución desde Releases por Obtainium; revisión visual en Android pendiente.

## Cambios v0.27.89 — marca de la barra lateral y Acerca de

- La marca lateral usa el vector de las dos «t» actualizado en azul y naranja, alineadas con la N sin sobresalir, manteniendo letras oscuras.
- Acerca de Nottas: logotipo secundario monocromático reducido; se eliminan fondos negros bajo el ícono azul y se recorta el borde exterior al presentarlo.
- Ícono principal Android y recurso de notificaciones preservados; APK se publica mediante GitHub Actions, pendiente revisión visual en dispositivo.

## Cambios v0.27.88 — símbolo de notificaciones

- Nuevo vector monocromático de las dos «t», trazado a partir del recurso aprobado y conservando los huecos del check y calendario.
- Se mantiene `ic_nottas_status` para notificaciones Android/Firebase y acceso rápido, sin tocar el ícono principal.
- Se ha solicitado publicación de APK 0.27.88 mediante GitHub Actions; comprobar su resultado y la actualización desde Obtainium.

## Ajuste de configuración del equipo — 1 de noviembre de 2026

- La pantalla «Equipo de trabajo» conserva el lenguaje visual de Nottas, con separación uniforme entre sus tarjetas y controles más compactos.
- «Calendarios» pasa a la sección propia «Integraciones», fuera de los detalles e integrantes del equipo; conserva el panel y las acciones existentes de Google Calendar.
- La sección «Integraciones» solo se muestra al seleccionar un espacio, manteniendo estado de conexión y notificaciones.
- Commit inicial del cambio: `b0ebb478de7756b32e9b1c7541f33755f256fb37`. Pendiente validación visual en Android; no se ha confirmado APK publicada.

## Fuente de referencia

- Repositorio: `barccelo/nottas`, rama `main`.
- Versión del código Android: **0.27.117** (`versionCode 198`), confirmada en Gradle, GitHub Actions y APK firmada en Releases el 5 de noviembre de 2026.
- La publicación de la APK firmada depende del resultado de GitHub Actions; la versión del código no demuestra por sí sola que la APK esté disponible.
- Arquitectura: aplicación Android con interfaz WebView local-first; datos y copias locales; integración optativa de espacios compartidos y calendario mediante Cloudflare.

## Funcionalidades implementadas (visión general)

- Tareas y notas con categorías, etiquetas, búsqueda, prioridades, subtareas y edición enriquecida.
- Fechas, recurrencia, recordatorios, calendario (día, semana, mes y agenda), eventos multidía y Google Calendar en modo consulta.
- Captura rápida, gestos, presentación al encender/desbloquear, horarios de trabajo, temas claro/oscuro, importación y exportación JSON.
- Espacio compartido de dirección y asistencia: propuestas y estados de reuniones, sincronización, mensajes y avisos a pantalla completa, llamadas y notificaciones.

## Cambios v0.27.77 — orden estable entre notas y subtareas

- Corregida la posición de «Notas / descripción» al activar la herramienta Subtareas desde los íconos compactos.
- Tanto en la vista compacta como con «Mostrar todas las herramientas», la descripción permanece antes de la lista de subtareas.
- Se conserva un único contenedor de subtareas: no se recrean nodos, se cambia contenido ni se altera el guardado o los checks.
- Pendiente verificar la interfaz en Android, con subtareas colapsadas y expandidas, y comprobar la publicación de la APK.

## Cambios v0.27.76 — ícono principal de la aplicación

- Sustituido el ícono de inicio por el nuevo diseño azul con la N plegada, calendario, lista y check proporcionado por el usuario.
- Se retiró el blanco exterior; el nuevo WebP 512 × 512 mantiene transparencias en las esquinas y colores del diseño.
- No se modifica el ícono de la barra de notificaciones, el Manifest ni el nombre del recurso utilizado por Android.
- Publicación por GitHub Actions pendiente de verificación.

## Cambios v0.27.75 — checks circulares y alineación del título

- El campo editable del título queda alineado verticalmente con el botón circular de completar, sin mover el botón Atrás ni la estrella de su fila.
- Se aplica un diseño circular único de 22 px, borde fino y marca azul a las casillas de tareas, subtareas, listas enriquecidas, Agenda, calendario, selección múltiple y configuraciones con casillas.
- Se conservan los interruptores deslizantes (iosSwitch y miniSwitch) y todos los manejadores originales de cada casilla; no hay cambios en los estados guardados ni en sincronización.
- El check circular del editor mantiene su área táctil y utiliza el color azul común cuando está marcado.
- Pendiente verificar visualmente el resultado en Android en modo claro/oscuro, con títulos de una o varias líneas y casillas dentro de eventos de calendario.

## Cambios v0.27.74 — densidad, espacio e iconografía

- Día y Semana: la cuadrícula se estira hasta el borde inferior disponible; la escala por hora se calcula según espacio útil, con scroll cuando corresponde.
- Papelera: icono Restaurar rediseñado con flecha de retorno y geometría de toque consistente.
- Editor de tareas: se suprime el margen inferior fijo de 110 px en subtareas y el padding de 110 px en bloques para quitar el hueco entre lista y descripción.
- Elementos marcados y selección de fechas: sustituidos símbolos genéricos por SVG vectoriales (check, chevron y calendario).
- Menor espacio superior en calendario y editor, sin cambiar los insets de Android del sistema.
- Pendiente verificación en Android (pantallas diferentes, teclado y horario laboral).

## Cambios v0.27.73 — editor, navegación y calendario

- Editor: Atrás, check, título y estrella comparten fila compacta; las notas recuperan su estructura normal al cambiar de modo.
- Android + WebView: se sincroniza el cierre del teclado con el foco para que Atrás no se consuma una segunda vez.
- Ojito de calendario: visibilidad por fuente solo temporal en memoria, pulsación prolongada para mostrar un calendario y enlace directo a su configuración; no se alteran suscripciones/selecciones remotas.
- Se eliminan dos leyendas informativas redundantes del calendario y se conserva únicamente estado de carga/error cuando procede.
- Hojas y paneles: arrastre por encabezado y zonas no interactivas con umbral antes de capturar el gesto.
- Bloques horarios cortos con altura mínima de 38 px; títulos con más líneas cuando queda altura aprovechable.
- Pendiente probar en dispositivos reales y comprobar que la APK firmada llegue a Releases/Obtainium.

## Cambios v0.27.72 — búsqueda y calendario

- Papelera: cuadro de búsqueda bajo su cabecera y filtrado funcional en notas y tareas eliminadas.
- Búsquedas en el espacio activo: coincidencias de filtro primero, después coincidencias de otros filtros, sin alterar la selección actual.
- Calendario: escala de 40 px/h sin estiramiento por horas laborales; eventos finalizados aparecen grisados, pero no quedan marcados como realizados.
- Día: carriles individuales para todos los solapamientos, con scroll horizontal; Semana mantiene indicadores de colores con lista desplegable.
- El código superó revisión sintáctica y pruebas lógicas; falta validar la experiencia visual en Android.

## Cambios v0.27.71 — distribución conjunta de eventos simultáneos

- Día: eventos locales y de Google Calendar se colocan lado a lado cuando coinciden; si concurren tres o más, un bloque muestra dos vistas previas y un contador, que abre la hoja de detalles.
- Semana: se sustituyen los bloques superpuestos por indicadores de franjas cromáticas con contador interactivo; los bloques no solapados no cambian.
- El cálculo se comparte entre ambas vistas e incluye solapamientos parciales, recorte de horarios laborales y separación de finales que coinciden exactamente con nuevos comienzos.
- Se reutiliza la lista de eventos y su navegación nativa, sin alterar los datos o los permisos de Google Calendar.
- Pendiente validación en Android y comprobación de APK firmada.

## Cambios v0.27.70 — corrección del contorno del icono principal

- Corregido el margen blanco cuadrado del icono Android del lanzador. El recurso ahora utiliza únicamente el cuadro azul redondeado de la imagen original, con **transparencia real en las esquinas externas** y sin lienzo blanco.
- Se preservan exactamente la composición de la «N», el listado, el calendario y el check de la identidad aprobada; WebP RGBA optimizado 256 × 256.
- Sin modificaciones al icono «tt» monocromático de notificaciones ni a las funcionalidades o datos.
- Pendiente comprobar el renderizado tras actualizar ambos dispositivos mediante Obtainium.

## Cambios v0.27.69 — identidad visual de Android

- **Icono principal:** la «N» azul original, con lista, check y calendario, se instala como recurso gráfico del lanzador y también en los accesos directos.
- **Icono de notificaciones:** el símbolo «tt» de la segunda imagen se transforma en una silueta vectorial blanca con fondos transparentes, tal como exige Android para la barra de estado. Conserva el check y el calendario.
- Todas las notificaciones (asistente, propuestas, recordatorios y servicio persistente), el acceso rápido y las notificaciones predeterminadas de Firebase usan «tt».
- No hay cambios a notas, tareas, eventos ni sincronización; solo recursos visuales de Android.
- Pendiente probar el icono del lanzador y las notificaciones en ambos dispositivos.

## Cambios v0.27.68 — botones separados y coherencia gráfica

- Se restaura en la barra superior de Tareas el botón independiente **Agrupar por fecha y hora**, con su icono original de reloj y líneas. Activa/desactiva la agrupación con un solo toque, sin abrir otro menú.
- **Filtrar y ordenar** mantiene su propio botón adicional, inmediatamente después del botón de agrupación y antes de Pendientes; ambos tienen estados visuales independientes y ajustes para pantallas estrechas.
- Selector de estados de eventos rediseñado con iconos, matices cromáticos apropiados, descripciones, grupos «Seguimiento del evento» y «Gestión de la propuesta», indicador de selección y confirmación de cancelación sin perder el diseño.
- La hoja Filtrar y ordenar incorpora encabezado contextual, iconos en filtros y opciones de ordenación, elementos compactos con jerarquía y señal visual de la selección. Se conservan los cinco criterios de ordenación y la persistencia de preferencias.
- Se revisaron los estilos claro/oscuro y el JavaScript embebido superó una comprobación de sintaxis; siguen pendientes pruebas visuales y táctiles en Android.

## Cambios v0.27.67 — menú lateral, filtros y navegación Atrás

- **Barra lateral:** la cabecera ya no comparte el scroll de categorías, etiquetas y espacios. Tiene una cabecera anclada, contenido central desplazable y pie fijo con Papelera y Ajustes; al abrir se muestra desde el comienzo.
- **Iconos:** Ajustes reutiliza el SVG del botón principal y Papelera el símbolo común. Los accesos del pie se presentan como tarjetas diferenciadas, con tema claro y oscuro.
- **Filtrar y ordenar:** botón a la izquierda de Pendientes. Incluye filtros Pendientes, Todas, Hoy, Destacadas, Completadas y orden por fecha reciente (predeterminado), fecha antigua, última modificación, prioridad o título A–Z. La preferencia se guarda en la interfaz local.
- **Agrupar:** la agrupación por fecha/hora se incorpora al nuevo panel y solo se habilita en ordenaciones cronológicas; respeta el sentido ascendente o descendente.
- **Atrás en Android:** Apariencia, Alertas, Respaldo y demás subpáginas vuelven a Ajustes antes de cerrar esa pantalla. Desde las opciones de equipo, Atrás recupera Ajustes cuando se llegó desde allí. La nueva hoja de filtros se cierra antes de navegar por debajo.
- **Revisión técnica:** el JavaScript embebido ha pasado comprobación sintáctica; las pruebas táctiles reales deben hacerse en Android tras la publicación.

## Cambios v0.27.66 — todos los estados y pulsación prolongada

- **Diferida**: evento aplazado, pendiente de nueva fecha; conserva la intención de realizarse.
- **No realizada**: el evento no tuvo lugar, se cierra sin marcarlo realizado y mantiene fecha, categoría e historial. No equivale a cancelada ni se envía a Papelera.
- El selector inferior muestra siempre: Agendada, Realizada, No realizada, Diferida, Cancelada, Propuesta, Solicitar nueva fecha y Rechazada.
- El check del editor abre esa misma lista al mantenerlo presionado en eventos nuevos y antiguos de Oficina, incluso si su marca histórica de seguimiento estaba desactivada.
- El estado No realizada se guarda y sincroniza con Cloudflare; deja de figurar en Pendientes y de generar recordatorios, pero sigue visible en Todas y en el historial.
- Los cambios incluyen Worker + Android. Pendiente comprobar la operación en los dos dispositivos.

## Cambios v0.27.65 — navegación lateral y estados compartidos

- Barra lateral más compacta, agrupada y con iconos consistentes, incluidas categorías con sus colores y tema oscuro.
- En Tareas: deslizamiento de izquierda a derecha sobre el fondo abre la barra; desde el borde izquierdo también sobre una tarjeta. El gesto normal sobre una tarjeta sigue editándola; el gesto inverso permanece para Notas. Desde la barra, deslizar a la izquierda la cierra.
- El estado dentro del formulario de evento a pantalla completa abre exactamente la misma hoja inferior que la tarjeta.
- Director y asistente autorizados pueden cambiar aprobación y seguimiento de cualquier evento compartido, no solo eventos propios.
- El servidor deja de revertir cambios de estado y cambios de horario de eventos compartidos realizados por el asistente.
- Se conserva la confirmación adicional antes de cancelar y la autorización para acceder al espacio. No se amplían permisos de administración del espacio (como eliminarlo).
- Requiere verificar la APK y el despliegue del Worker en GitHub Actions.

## Corrección v0.27.64 — eliminación de categorías entre dispositivos

- El botón Eliminar selecciona por **ID y workspaceId**, no solo por ID (históricamente podía haber IDs duplicados entre Personal y Oficina).
- La sincronización deja de mover una categoría entre espacios solo porque coincida su ID.
- El Worker conserva y devuelve las categorías eliminadas en las instantáneas completas, de forma que el otro teléfono conozca los borrados.
- Las categorías borradas tienen prioridad sobre versiones antiguas, incluso si las otras versiones estaban editadas o procedían de respaldos.
- Se consulta una instantánea completa una vez al abrir la aplicación y hay conexión, evitando consultas completas continuas.
- Cambios tanto en la APK como en el Worker desplegable con GitHub Actions. No se borran automáticamente categorías por nombre.

## Cambios de v0.27.63: estados, iconos y borrado de categorías

- La tarjeta muestra un único estado principal: «Realizada», «Diferida», «Cancelada» o «Pendiente de verificar» sustituyen «Agendada» cuando corresponde; las propuestas y solicitudes de cambios mantienen prioridad.
- Los iconos de las categorías en las tarjetas recuperan su color propio.
- La selección entre categorías generales y de eventos del mismo nombre conserva el ID escogido.
- La sincronización interpreta correctamente fechas ISO y milisegundos. Las eliminaciones de categorías locales pendientes no se revierten al recibir copias antiguas, y pueden reintentarse ante conflictos remotos.
- Cambios implementados en código; las interacciones y recuperación de datos requieren comprobación en Android.

## Incidencia más reciente: categorías invisibles

**Corregida en el código de 0.27.62; pendiente de validación en dispositivos.**

La función `normalize(raw)` descartaba `workspaceId`, `createdBy` y `updatedBy` al reconstruir las categorías guardadas. Después asignaba a las categorías sin `workspaceId` el espacio personal. Por eso una categoría compartida podía desaparecer de la vista de «Oficina» tras recargar la app, aunque siguiera existiendo como registro local.

La corrección:
- Conserva los metadatos de espacio y autor al normalizar.
- Reasigna categorías antiguas solo cuando los identificadores o las tareas/notas relacionadas permiten identificar el espacio sin ambigüedad.
- Reconcilia una categoría de la nube por su ID sin crear una copia innecesaria por un antiguo espacio local incorrecto.
- Ejecuta una sincronización completa de recuperación una sola vez tras instalar esta versión y sincronizar correctamente con el servidor.

**Precaución:** si una categoría antigua carece de referencias suficientes y no existe en la nube, no se fuerza una asignación adivinada. No borrar datos ni reinstalar sin respaldo. Los datos compartidos requieren comprobar que la cuenta tiene acceso al espacio correcto.

## Continuación inmediata

1. Actualizar ambos teléfonos a v0.27.77 tras verificar la publicación de la APK firmada en Obtainium.
2. Comprobar categorías en «Personal» y «Oficina», incluidos los ajustes y el selector de cada evento.
3. Sincronizar desde ambos dispositivos; cerrar y reabrir la aplicación para comprobar persistencia.
4. Verificar que las categorías existentes conservan nombres, colores, iconos y asociaciones de tareas/eventos.
5. Si quedan categorías invisibles, examinar una copia de seguridad o la sincronización antes de modificar registros.

## Regla de publicación

Toda nueva versión deberá actualizar este archivo, `PENDIENTES.md` y `CHANGELOG.md` en el mismo conjunto de cambios del código. La APK solo se considera publicada tras verificar el resultado de GitHub Actions.


## Actualización 0.27.79
El controlador de jerarquía permite sangría horizontal por swipe (derecha para anidar, izquierda para subir de nivel). Mantiene pulsación larga para arrastrar y controles del menú; verificar en Android tras publicación en Obtainium.

## Actualización 0.27.80 — controlador de subtareas
Corregido el fallo de 0.27.79: el gesto estaba asociado al menú de tres puntos a la derecha y no capturaba confiablemente el dedo. Ahora las subtareas tienen asa de seis puntos a la izquierda, swipe horizontal con vista previa y captura, pulsación prolongada vertical para ordenar; sin botón + por fila. Selección múltiple disponible desde «Opciones de subtareas > Seleccionar elementos > Acciones». Sintaxis JavaScript validada; pendiente prueba en Android y confirmar APK publicada en Releases para Obtainium.

## Actualización 0.27.81 — simplificación de control de listas

- Subtareas: únicamente asa izquierda + check + texto. Tap en asa abre las opciones de esa fila, swipe horizontal cambia sangría y movimiento vertical desde asa reubica la fila sin esperar pulsación prolongada. Pulsación prolongada sigue habilitada.
- Los tres puntos ya no se repiten por fila. Menús generales de descripción y subtareas usan la misma iconografía, en los encabezados; descripción controla el bloque enfocado.
- Se mantienen jerarquías, selección múltiple, menús contextual/general y deshacer. Pendiente prueba de interacción Android y confirmar publicación firmada en Releases para Obtainium.

## 0.27.82 — Encabezados de fechas en vista cronológica
- El filtro «Pendientes» con una única tarea mostraba la hora pero no el día; en «Todas» con varios días sí aparecía.
- Causa: condición `dayCounts.size>1` ocultaba todo encabezado de fecha si solo había un grupo.
- Corregido para mostrar siempre el día en modo cronológico, incluidos «Hoy», «Sin fecha» y un único evento pendiente. No altera agrupaciones por hora ni la tarjeta de tarea.
- Pendiente validar APK firmada y comportamiento en teléfono.

## 0.27.83 — Acceso de nuevos integrantes (2-11-2026)
- En «Equipo de trabajo» → equipo seleccionado, el administrador dispone de «Invitar a una persona», código y «Copiar código». Tras crear un equipo se expande esa sección automáticamente.
- Integrantes sin rol de administrador ven una explicación de permisos, sin acceso al código reservado al creador/director.
- Si falta un código en respuesta del servidor, se ofrece recuperar el dato mediante GET /v1/workspaces para la cuenta autenticada.
- Se separa explícitamente invitación de recuperación de cuenta; formulario de creación no se cierra ante error de servidor.
- Pendiente validar en dispositivos distintos y confirmar release firmada v0.27.83.

## 0.27.84 — Equipo de trabajo y diagnóstico
- UI: tarjetas principales más separadas; la invitación de «Oficina» ya no es una subtarjeta gris, sus filas comparten el diseño y las divisiones de Nottas.
- Acceso a Soporte/diagnóstico corregido: antes estaba oculto por CSS. Panel reordenado en sincronización, recuperación, gestión avanzada y opciones técnicas plegadas. El botón de comprobación llama a /v1/me con la sesión existente.
- Campo de código de recuperación de dueño se oculta si la cuenta ya es dueña; recuperación, ocultar espacio, eliminación definitiva con confirmaciones, notificaciones y compatibilidad permanecen funcionalmente disponibles.
- Pendiente comprobar diseño, desplazamiento y funciones en teléfono Android. No se cambian datos ni esquemas del Worker.

## v0.27.85 — Identidad visual en barra lateral y Acerca de Nottas
- Se añadió el asset SVG nottas_wordmark.svg, usando las letras de la imagen aportada y el icono exacto de dos Ts de ic_nottas_status.xml en lugar de las Ts originales.
- Barra lateral: logo gráfico en vez de título de texto, subtítulo «Espacios y organización» sin cambio.
- Acerca de Nottas: icono del launcher ic_nottas_launcher.webp cargado del recurso Android y mostrado en escala de grises; fallback vectorial local. El nombre se muestra como el wordmark.
- No se tocaron los recursos de icono de launcher/notificación. Pendiente confirmar WebView en Android, diseño vertical y modo oscuro. Obtener APK firmada en Releases.

## 0.27.86 — Corrección de marca en Acerca de Nottas
- Icono cuadrado: el mismo launcher de la aplicación, a todo color, sin filtro grayscale.
- Logo de texto inferior: monocromático (negro en claro, blanco en oscuro), con dos T del icono de notificaciones. El wordmark de la barra lateral conserva sus colores.
- Sin cambio de recursos Android de iconos, de usuarios o de datos. Validación visual pendiente en Android y publicación vía Obtainium.

## 0.27.87 — Vista cronológica de tareas
- En agrupación por fecha/hora: «Sin fecha» aparece al principio, luego siguen los días en el orden cronológico seleccionado. El cambio es del comparador usado por la vista agrupada, no del orden general.
- Espacios compactados con clase específica `taskChronologicalList` (gap 5 px, margen superior del grupo día 9 px, del grupo hora 0). La clase se elimina al ver notas para evitar estilos residuales.
- Pendiente prueba en Android, incluido modo oscuro, fechas múltiples, grupos con y sin hora.
