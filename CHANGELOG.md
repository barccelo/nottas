# Historial de cambios de Nottas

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


## Nottas Android 0.27.124 — Selección de documento y Undo/Redo de notas (22/11/2026)

- Nuevos controles de deshacer y rehacer en editor de notas, con historial por nota durante la sesión, capturas de texto/formato/estructura, hasta 80 estados y agrupación de escritura.
- Nuevo modo de documento seleccionable en notas y descripciones de tareas. Permite seleccionar entre bloques y copiar desde vista temporal de solo lectura, con «Seleccionar todo» y «Editar» para volver a los campos originales.
- Conserva intactos elementos estructurados y checkboxes al salir del modo selección; no cambia el motor de datos ni la sincronización.
- Android `0.27.124`, `versionCode 205`; build y firma confirmados (Actions `45053903156`) y APK en Release `v0.27.124` para Obtainium; pruebas físicas pendientes.


## Nottas Web — editor continuo tipo documento (20/11/2026)

- Rediseño visual puntual del editor: bloques y subtareas integrados en una superficie sin tarjetas anidadas, conservando los controles Nottas y plegado.
- Corregido el recorte visual de subtareas causado por el scroll interno con límite de altura; el formulario completo desplaza la lista y el botón de añadir queda en el flujo.
- «Ir al final» desplaza hasta «Añadir subtarea». Corregido el selector de visibilidad para que notas sin subtareas mantengan la sección oculta.
- Cambios publicados y verificados por lectura del Worker `nottas-web-preview`, respaldos `/stable` y `/classic` intactos. Android/Obtainium/FCM/WSS/D1 sin modificación. QA real pendiente.


## Nottas Android 0.27.123 — Actualizaciones dentro de la app (20/11/2026)

- Nottas detecta nuevas versiones oficiales desde GitHub Releases al abrir; no consulta continuamente ni requiere conexión para utilizar la app.
- Nuevo aviso con descarga voluntaria de APK firmada y botón Instalar que solicita confirmación en Android; validación estricta de URL/tag en el puente nativo.
- «Buscar actualizaciones» disponible en Ajustes → Acerca de Nottas; estados de descarga y error de conexión.
- Integración aislada de `nottas-updates.js/.css`, `NottasWeb.kt` y manifest. Sin cambios de sincronización, datos, FCM/WSS ni funcionamiento de Obtainium.
- Versión `0.27.123`, `versionCode 204`; firma y publicación verificadas en GitHub Actions `44773567260` y Release `v0.27.123`; instalación real pendiente.


## Nottas Android 0.27.122 — Centro de tareas atrasadas (20/11/2026)

- Nuevo indicador rojo local para tareas vencidas y panel flotante discreto, distinto de la bandeja «Por agendar».
- Aviso al entrar/desbloquear solo si no hay otro panel activo; recordatorio en 1 h, cierre temporal 4 h y resurgimiento por nuevas tareas vencidas. Configuración del aviso solo en `localStorage`.
- Detección de vencimientos por fecha/hora y rango multidiario; acciones completar y abrir tarea existente para reprogramar.
- No se modificaron datos ni sync FCM/WSS/API/D1 ni la web. Android 0.27.122 / versionCode 203; Release y pruebas reales por confirmar.


## Nottas 0.27.121 (20/11/2026)

- Botón global Deshacer movido de la barra inferior a las acciones del encabezado, con icono de retorno lineal Nottas y conservando el historial reciente de acciones.
- Orden por fecha relativo al instante actual: primero próximas fechas, luego vencidas, finalmente sin fecha. «Próximas primero» ascendente y «Lejanas primero» descendente dentro de futuras. Vencidas ordenadas por proximidad al presente; sin anteponer octubre cuando se piden las próximas de noviembre.
- Vista agrupada reutiliza el comparador temporal, con descripciones aclaradas. Sin cambios de sincronización ni API.
- Versión Android 0.27.121 / versionCode 202; APK firmada y publicación Obtainium por verificar.


## Nottas 0.27.120 / Web — enlaces, orden y deshacer (20/11/2026)

- Enlaces HTTP(S) seguros en contenido enriquecido y subtareas, con previsualizaciones clicables en web.
- Eliminado literal null del selector de orden; descripciones de opciones y corrección del orden cronológico, sin anteponer fijadas ni tareas sin fecha.
- Barra inferior Android con Deshacer para completar, fijar/destacar y enviar a papelera (historial reciente, sin persistencia).
- Web actualizada y publicada en Cloudflare, conservando respaldo y sync existente.
- Android 0.27.120, versionCode 201; APK firmada y publicada en Release `v0.27.120` desde el commit de versión `128f384c`. Acciones firma/publicación exitosas en run `44731883933` (run cancelado posteriormente); pruebas físicas pendientes.


## Nottas Android v0.27.119 / Web — subtareas y teclado (12/11/2026)

- Flecha SVG de trazo Nottas para «Ir al final» en ambas plataformas.
- Web: lista de pendientes con scroll propio limitado a 30vh/300px; botón «Añadir subtarea» fuera del scroll, accesible bajo la lista; destino del salto corregido; publicado en Cloudflare conservando respaldos.
- Android: tarea o nota con título abre sin teclado; título vacío recibe foco al abrir, tanto en nuevos elementos como existentes (conservando llamadas especiales sin autofoco).
- `versionName 0.27.119`, `versionCode 200`; CI `43275668042`, APK firmada disponible en Release `v0.27.119` para Obtainium. Prueba física pendiente.


## Android v0.27.118 / Web — protección offline y editor (12/11/2026)

- Guardado sincronizado: el contenido local marcado como pendiente prevalece sobre snapshots remotos hasta obtener confirmación de la revisión enviada; los conflictos incrementan la revisión y mantienen el contenido para reintento, sin borrar por un fallo de red.
- Android: añadir subtarea a ancho completo; botón contextual para saltar al final; teclado cerrado al abrir editor nuevo, salvo nota existente sin título.
- Web: botón ancho y salto al final en subtareas; apertura sin enfoque automático; Worker publicado conservando `/stable` y `/classic`.
- Gradle 0.27.118 (`versionCode 199`); APK firmada publicada y verificada en GitHub Release `v0.27.118` mediante Actions `43272639018`; prueba offline real pendiente.


## Nottas Web — desplazamiento y editor enriquecido (12/11/2026)

- Subtareas del editor con área de desplazamiento propia y límite que no propaga el gesto al formulario principal.
- Controles B/I/U/S con estado activo según la selección del contenido, `aria-pressed` y tratamiento azul.
- Flecha del selector de bloques redibujada y alineada; superficie editable sin bordes ni tarjeta artificial.
- Commit en rama experimental; pendiente despliegue Cloudflare y prueba funcional con navegador. Sin cambios Android/API/D1.


## Nottas Web — selector, subtareas completas y superficies planas — 12 de noviembre de 2026

- El selector deshabilitado «Tipo/Tarea» deja de aparecer al editar; tipos nuevos siguen definidos por los botones de creación.
- El editor de bloques usa menú propio de Nottas para Texto, Título, Subtítulo, Casilla, Viñeta, Número y Cita, sin `select` nativo.
- Eliminado truncamiento a 12 niveles de subtareas, con validación simulada de 69 nodos; los elementos marcados se agrupan únicamente si sus hijos también lo están. Se conservan metadatos originales y se muestran textos completos multilínea.
- Diseño de tarjetas, diálogos, paneles y menús sin las sombras HTML tradicionales. FCM/WSS, sesión, backend y APK intactos.
- Actualizado Worker de Cloudflare con copia anterior `/stable`; pendiente revisión visual/funcional real.

## Nottas Web — tarjetas y formularios al estilo Android — 12 de noviembre de 2026

- Tarjeta de subtareas plegable siempre visible con contador, tanto en la lista como en el editor; «Elementos marcados» al final, ocultables por su chevrón. Se conserva el árbol de subtareas.
- Editor rediseñado: título, chips de metadatos, descripción/bloques y subtareas primero, «Más opciones» para el formulario completo.
- Nuevo módulo `web/nottas-float.js`: selector de fecha propio, ruedas de hora y minutos, selección de alertas múltiples, categorías, estado, prioridad, repetición y etiquetas. Guardado directo desde tarjeta; editor actualiza borrador sin servidor hasta Guardar.
- CSS ajustado a tokens, espacios, radios, iconos y botones de Android. Tarjetas de escritorio más legibles. Web desplegada con backups `/stable` y `/classic`.
- Sin modificaciones en FCM, WebSocket, autenticación, D1, backend ni APK; sin polling. QA estático y despliegue confirmados, pruebas reales de navegador/dispositivo pendientes.

## Nottas Web — iconografía real y captura de fechas/horas — 12 de noviembre de 2026

- Restaurados íconos/colores/emojis de categorías conforme a `categorySymbolHtml()` de Android y selector visual de categorías; nuevos módulos `nottas-categories.js` y `nottas-schedule.js`.
- Reconocimiento de fecha y hora en título nuevo (`mañana 2p`, `430p`, fechas y días), con sugerencia de aplicación, accesos rápidos y selectores de fecha/hora nativos activables por botones.
- Interacción directa en chips de tarjetas (fecha, hora, recordatorios, categoría, estado, prioridad, etiquetas); resumen y limpiar alertas. Checks de tarea/subtareas con respuesta optimista, rollback y aviso cuando el servidor rechaza o existe conflicto.
- Web publicada en Cloudflare, conservando versiones de respaldo `/stable` y `/classic`, sin cambios backend, D1, APK ni FCM/WSS y sin polling. Sintaxis, referencias y pruebas aisladas correctas; interacción real con cuenta/Android pendiente de verificar.

## Nottas Web — mejoras del editor y selector de espacios — 10 de noviembre de 2026

- Sustituido selector nativo Personal/Oficina que mostraba una franja blanca por menú propio accesible, con roles, iconos y selección.
- Editor por bloques y formato de texto; casillas clicables en tarjetas, checklist de notas, subtareas y subtareas anidadas editables, botones para añadir/quitar/reordenar y mostrar progreso.
- Campos para fecha/hora inicial y final, recurrencia, recordatorios múltiples, prioridad, lugar, etiquetas/categorías, estados de reunión y aprobación de propuestas para dueño del espacio; opción Agendar en calendario desde fecha seleccionada.
- Se consumen categorías existentes en el mismo snapshot de sincronización, sin peticiones extra. Preservado el modelo Android; mismo WebSocket/FCM y sesión persistente; sin polling ni cambios Android/API/D1.
- Publicado Worker web en Cloudflare, con versiones respaldadas `/stable` y `/classic`. Verificados estáticamente JS/DOM/SVG y archivos publicados; falta test en dispositivos reales de cambios, horarios y permisos.

## Nottas Web — sesión recordada en el navegador — 10 de noviembre de 2026

- Nottas Web deja de perder la sesión por recargar: reutiliza el token ya emitido y recupera los espacios autorizados, manteniendo la sincronización FCM/WSS sin sondeo.
- Nueva opción «Mantener sesión iniciada en este navegador» activada por defecto en la vinculación y configurable en Ajustes → Datos y respaldo. Al activarla se conserva la sesión en `localStorage` hasta salir o revocarla; al desactivarla, solo en `sessionStorage` de pestaña.
- PR backend #12 introduce `POST /v1/auth/logout` para revocar el token del navegador sin desconectar Android; nuevos clientes `web-*` quedan registrados como tipo `web`. El backend y la web se desplegaron y verificaron; CI `42930298365`, deploy `42930374923`.
- Se mantienen sin cambios guardar, eliminar, actualizar y WebSocket, sin introducir polling ni APK nueva. Falta confirmar el flujo de sesión en un navegador real.

## Nottas Web — identidad gráfica de Android adaptada — 10 de noviembre de 2026

- Rediseño web publicado con el wordmark, el sprite de iconos `ns-*`, colores, checks, tarjetas, tipografía, navegación y jerarquía extraídos de `DESIGN_SYSTEM.md` 1.3 y los assets Android.
- Vistas Inicio, Notas/Tareas y filtros, Papelera, Calendario Día/Semana/Mes/Agenda (datos internos con fecha), espacios de Equipo y secciones de Ajustes; tema local claro/oscuro, diseño responsivo de escritorio a móvil.
- El backend FCM/WSS, el cliente de sincronización y la APK permanecen intactos. No se añadió polling; versión anterior accesible en `/classic`.
- Verificación: código JavaScript, IDs, símbolos y recursos comprobados, Worker web publicado y verificado. Pendiente test visual y de funcionamiento en navegador real posterior al rediseño. No implica paridad completa con todos los ajustes y capacidades de Android.

## Sincronización Android ↔ Web confirmada — 10 de noviembre de 2026

- **Validación de usuario:** tras las correcciones FCM del PR #10 y WebSocket del PR #11, el usuario confirma que los cambios aparecen automáticamente en ambos sentidos; antes solo Web → Android respondía sin refresco manual.
- **Arquitectura estabilizada:** Android recibe notificaciones FCM `sync`, incluyendo al autor; Nottas Web recibe avisos `sync` mediante WSS con subprotocolo de sesión, Durable Object SQLite hibernable `SYNC_HUB` y refresco reactivo `/v1/sync?full=1`. No hay polling periódico. La señal no incluye contenido de usuario.
- **Conservar:** backend de `main`, web de `feature/nottas-web-initial` desplegada en `nottas-web-preview`; basada en interfaz `0305339` y ampliada únicamente para escuchar WebSocket. Pruebas CI/deploy aprobadas; confirmación de uso real recibida. Se mantiene Android v0.27.117, sin nueva APK por esta intervención.
- **Prevención:** verificar altas/bajas de notas/tareas en los dos sentidos antes de tocar sincronización. Casos de desconexión, multiusuario y conflictos aún no validados de forma exhaustiva.

## Nottas Web: recepción en tiempo real desde Android — 10 de noviembre de 2026

- Agregado WebSocket autenticado `/v1/realtime` y Durable Object SQLite hibernable que envía avisos vacíos de invalidación por usuario después de escrituras de notas/tareas. Conexiones restringidas al origen de Nottas Web y a sesiones existentes.
- Cliente web experimental basado en `0305339`: escucha eventos y actualiza al recibirlos, al reconectar o al recuperar la pestaña. Sin polling cada segundo; permanece el refresco manual.
- Backend PR #11: pruebas exitosas `42905553337`, despliegue `42905627037`; Worker web actualizado en Cloudflare. El comportamiento end-to-end **aún necesita validación real**. No hay APK nueva, ni cambio D1, ni modificación Android.

## Corrección de notificaciones FCM para la misma cuenta — 10 de noviembre de 2026

- Solucionada regresión de backend: `pushWorkspaceSync` excluía al autor de cambios, por lo que la misma cuenta no recibía el aviso de sincronización en Android. La corrección incluye al autor para espacios Personal y Oficina.
- PR #10 fusionado; pruebas de creación/eliminación de notas/tareas y suite previa correctas (Actions `42903491020`); Worker desplegado (Actions `42903588121`) y código publicado verificado.
- Se conserva Nottas Web exactamente en versión `0305339`; sin cambios Android, nueva APK ni migración D1. Pendiente validación en dispositivo físico.

## Reversión Nottas Web a versión seleccionada — 10 de noviembre de 2026

- Restaurado `web/index.html` al contenido exacto de `0305339` (blob `c45d98d9`), el cliente web que estaba publicado cuando se explicó «Acceder desde otro teléfono». Se había restaurado erróneamente una revisión posterior (`46429cac`).
- Desplegado el Worker de previsualización Cloudflare con éxito; se retiraron interfaces y refrescos automáticos agregados después de la versión base. **Estado vigente: sin polling web automático.**
- Backend y Android sin modificaciones en esta reversión. Se mantiene pendiente demostrar entrega correcta de avisos FCM y eliminaciones en ambos sentidos. Historial posterior describe versiones **no vigentes**.

## Nottas Web experimental y sincronización — 10 de noviembre de 2026 (sin nueva APK)

- **Reversión correctiva (10/11):** retirados los cambios web de sondeo cada 1,5 s y actualización optimista por regresión de sincronización informada; redeploy de versión anterior confirmada por usuario, sin tocar Android ni backend. Retorna 8 s en web. Falta prueba posterior de extremo a extremo.


- 10/11: la previsualización Nottas Web reduce el refresco automático de 8 a 1,5 segundos en primer plano; aplica inmediatamente altas/bajas confirmadas, descarta respuestas antiguas y gestiona pausas por errores. La web sigue mediante sondeo incremental; no dispone aún de push. Sin nuevo Android ni APK.


- Backend Worker: corregido aviso de cambios FCM para dispositivos del mismo usuario, en espacios personales y compartidos; PR #9 fusionado, CI/despliegue run 42862252735 exitoso.
- Nottas Web permanece en rama `feature/nottas-web-initial`: interfaz experimental accesible mediante Worker de previsualización, navegación Personal/Oficina, listas y subtareas, controles de edición y refresco incremental.
- **No forma parte de una APK nueva ni constituye versión web estable:** pendientes pruebas de navegador, Android y sincronización end-to-end.

## 0.27.117 — 5 de noviembre de 2026

- La tarjeta única de subtareas permanece visible y permite expandir/contraer sin desaparecer; herramientas sincronizadas con el mismo estado.
- Cambio de hora inicial a final dentro del selector sin cierre accidental por el control general de toque exterior.
- El toque sobre una hora/minuto aplica la selección de inmediato, sin esperar al scroll; edición numérica central conserva valor visible y foco estable.
- Cambios de interacción de la interfaz local; sin migraciones, alarmas ni backend. Compilación, firma y APK en Releases confirmadas para Obtainium; validación manual Android pendiente.

## 0.27.116 — 5 de noviembre de 2026

- Se evita el doble resumen de subtareas: una sola tarjeta contraída, con el aspecto del Design System; el acceso de herramientas no duplica el componente.
- Los selectores integrados de fecha y hora preservan la visibilidad del encabezado y parte superior al abrirse, especialmente al diferir o reprogramar.
- Notas con título existentes se abren sin teclado automático; nuevas o sin título conservan entrada directa.
- Nuevo icono del indicador «Actualizar» mediante SVG de dos flechas con alineación y grosor uniformes.
- Sin cambios de esquema, backend, alertas ni datos. APK compilada y firmada, publicada en GitHub Releases para Obtainium; quedan pendientes las pruebas manuales en Android.

## Documentación — 5 de noviembre de 2026 (sin nueva versión de la app)

- Se crea `CONTINUIDAD.md` como ficha operativa compacta para retomar el proyecto entre chats: versión, último cambio, validaciones y siguiente paso.
- Se enlaza el protocolo desde `README.md`, `ESTADO.md`, `PENDIENTES.md` y `DESIGN_SYSTEM.md` y se corrige la referencia antigua de versión en `ESTADO.md`.
- Cambio exclusivamente documental: no modifica APK, versión de Android, Cloudflare ni publicación en Obtainium.

## 0.27.115 — 5 de noviembre de 2026

- Tareas con subtareas se abren con tarjeta resumen colapsada, que se expande al tocar.
- «Añadir subtarea» se ubica por encima de «Elementos marcados». El listado completado conserva sus controles de edición y selección.
- Las herramientas de texto muestran estado visual activo según la selección.
- Mejoras al flujo de tareas diferidas: selector automático de nueva fecha y posterior hora, transiciones de estado sin bloqueos, repropuesta y recuperación de recordatorios al agendar.
- Solicitudes de nueva fecha se incluyen en la bandeja del director; el servidor emite señales específicas para propuesta/reprogramación.
- Notificaciones FCM de actualización de una tarea programan o cancelan alarmas en Android nativo con pantalla apagada, sin esperar a abrir la aplicación; reconciliación completa al retomar.
- Sin cambios de esquema local o D1. Pendiente prueba cruzada en dos teléfonos y validación de instalación vía Obtainium.

## 0.27.114 — 4 de noviembre de 2026

- Vencimiento por hora: con fin explícito se usa el fin; sin fin se usa la hora inicial; sin horas, el día siguiente.
- Para tareas de varias jornadas se utiliza la fecha final y su hora de fin, o la medianoche siguiente si no se definió.
- Borde rojo y texto de fecha se actualizan al cambiar el minuto y al volver al primer plano, sin reconstruir tarjetas ni interrumpir gestos.
- El calendario ya no añade una hora ficticia para determinar el pasado; esa duración se conserva solo para dibujar bloques sin fin.
- Se respetan los estados de completado, «Pendiente de verificar» y la sincronización. Sin migraciones de datos.
- Android versionCode 195; publicación firmada por Actions para Obtainium.

## 0.27.113 — 3 de noviembre de 2026

- Integración transversal de Nottas Design System 1.3: tokens y estilo compartido (`design-system.css`) para tarjetas, listas, calendario, propuestas, paneles, navegación y ajustes.
- Tarjetas con geometría unificada, jerarquía tipográfica coherente, rellenos y separación normalizados, preservando el layout especial de la cuadrícula temporal y los gestos.
- Checks circulares consistentes en tareas, notas, subtareas y filas de calendario; controles de encabezado y filtros más uniformes.
- Eliminación de textos explicativos repetitivos en Ajustes, navegación, formularios, filtros y ayudas. Se mantienen restricciones, estados y advertencias útiles.
- Catálogo de Componentes vinculado a los tokens de producción, y `DESIGN_SYSTEM.md` ampliado con regla editorial de concisión y pruebas de compatibilidad.
- Sin cambios del esquema de datos, la nube ni la sincronización. Pendiente validación visual de dispositivo Android.

## 0.27.112 — 3 de noviembre de 2026

- Nottas Design System 1.2: ruedas de hora más ligeras, menor carga visual, selección por tipografía y contraste sin recuadro azul.
- Calendario del catálogo con encabezado de mes/año pulsable y selector secundario por ruedas para mes/día/año, con desplazamiento y toque.
- Editor de tareas/eventos: nuevo selector detallado en el mes de la fecha, confirmación «Listo» con validación existente y formato de mes/año sin «de».
- Encabezados del calendario Mes/Agenda con formato limpio «Noviembre 2026».
- Encabezados nativos de recordatorios alineados en altura, márgenes, espaciado y centro óptico del wordmark.
- Documentadas las reglas de posicionamiento, eje y simetría en `DESIGN_SYSTEM.md`. Sin cambios de esquema de datos, sincronización ni servicios.

## 0.27.111 — 3 de noviembre de 2026

- Catálogo ampliado con prototipo de selector de hora: ruedas independientes, scroll-snap vertical, entrada numérica del valor central y reinicio a 09:30.
- Selector de fecha mensual con navegación, selección y acción «Hoy».
- Muestra de botones para las vistas Día, Semana, Mes y Agenda, sin cambiar las vistas reales del calendario.
- Ambos selectores son locales, demostrativos y aislados de los eventos, recordatorios, sincronización y preferencias de Nottas. Pendiente validar en Android y confirmar publicación por Obtainium.

## 0.27.110 — 3 de noviembre de 2026

- Añadido laboratorio de componentes en Ajustes → Acerca de Nottas, con seis familias de referencia: tipografía, iconos, botones, selección, tarjetas y colores.
- Vista previa de modo claro y oscuro, con demostraciones interactivas aisladas del estado de la aplicación. No modifica datos ni introduce dependencias de red.
- Enlace de navegación con retorno a «Acerca de Nottas», incluido Back Android.
- Nuevo documento `DESIGN_SYSTEM.md`: catálogo de componentes, reglas propuestas, bibliotecas candidatas y plan de implementación gradual.
- Los componentes de producción permanecen intactos. Pendiente validación en dispositivos y publicación firmada por GitHub Actions para Obtainium.

## 0.27.109 — 2 de noviembre de 2026

- Un toque en Propuesta cambia inmediatamente a Agendada; desde Agendada aparece la lista habitual de estados. Disponible en tarjeta y editor.
- El recordatorio de la tarjeta se convierte en un control pulsable con selección de múltiples alertas y acceso al editor completo.
- Conservar el historial, los datos del evento y los mecanismos existentes de sincronización y alarmas.
- Publicación de APK firmada para Obtainium.


## 0.27.108 — 2 de noviembre de 2026

- El wordmark de los recordatorios usa el tratamiento monocromático negro con opacidad 78 % de Ajustes → «Acerca de», sin alterar el trazado original de las letras.
- Se conserva el chevrón y la disposición compartida del encabezado de recordatorios.
- Versión Android incrementada y APK firmada mediante el flujo de publicación para Obtainium.


## 0.27.107 — 2 de noviembre de 2026

- Reemplazado el encabezado de texto de los recordatorios por el wordmark vectorial de la barra lateral, con las T originales y sus tonos.
- Flecha de regreso sustituida por chevrón vectorial uniforme y correctamente alineado.
- Encabezado compartido entre recordatorio individual y pantalla de recordatorios múltiples, sin modificar acciones ni comportamiento.
- Versión incrementada y distribución mediante GitHub Actions para Obtainium.


## 0.27.106 — 2 de noviembre de 2026

- Nueva superficie translúcida con desenfoque progresivo detrás de la barra de búsqueda y el dock inferior.
- Se preserva la visibilidad parcial de las tarjetas al fondo sin perder contraste ni interactividad de los botones.
- Ajustes para temas claro y oscuro; la capa se desactiva en modo teclado y papelera, con alternativa en WebView sin soporte de blur.
- Actualización de versión Android y distribución de APK firmada para Obtainium.


## 0.27.105 — 2 de noviembre de 2026

- Solucionado el origen de los recordatorios fantasma: eventos ocultos por rechazo, cancelación o estado final dejan de programar avisos en Android.
- Verificación de elegibilidad duplicada en la interfaz y en el servicio nativo, con identificadores de evento/espacio/ocurrencia.
- Al sincronizar se eliminan alarmas y notificaciones obsoletas; posposiciones solo válidas si el evento sigue activo.
- Protección contra alarmas desactualizadas justo antes de mostrar la notificación y al actuar desde la pantalla completa.
- Búsqueda extendida a registros rechazados/cancelados, únicamente bajo otras coincidencias; no se borran ni alteran datos de Cloudflare.
- Publicación de APK mediante GitHub Actions para Obtainium.


## 0.27.104 — 2 de noviembre de 2026

- Botón «Elegir» extendido hasta el borde derecho de la fila de hora, alineándolo visualmente con la fila de fecha y recordatorios.
- Handle funcional en selectores de opciones dinámicos, incluida la hoja «Recordatorio»: arrastrar hacia abajo para cerrar, con desplazamiento visible y retorno cuando no se completa el gesto.
- Interruptores grandes y pequeños unificados en azul, también para tema oscuro; eliminado el verde heredado en controles de hora.
- Incremento de versión y publicación automática de APK firmada para Obtainium.


## 0.27.103 — 2 de noviembre de 2026

- Corrección del selector de horas/minutos: tamaño real de ventana y centrado, eliminación de superposición de números, selección fluida con seguimiento y ajuste final al detener el desplazamiento.
- El toque en el número seleccionado abre la edición directa y el deslizamiento sigue siendo accesible desde toda la rueda.
- Pulido del handle, espaciado, fila seleccionada y tema oscuro.
- Sustitución del glifo de flecha de la hora por chevrón vectorial.
- Calendario y campana unificados en dimensiones, fondo, borde y centrado, con contador flotante.
- APK de Android actualizada para publicación firmada mediante GitHub Actions y Obtainium.


## 0.27.102 — 2 de noviembre de 2026

- Alineados los botones de recordatorio y nuevo calendario en la captura rápida.
- El botón Calendario abre las vistas y eventos existentes sin perder el borrador al regresar.
- Detección automática de nombres de categorías escritos en el título, sin retirar las palabras y respetando selección manual.
- El selector de hora nativo de Android se sustituye por la rueda de horas/minutos de Nottas, reutilizando sus controles.
- Versión Android incrementada para generar y publicar la APK firmada en GitHub Releases mediante Obtainium.


## 0.27.101 — 2 de noviembre de 2026

- Sustitución del selector de categorías de captura rápida por carrusel horizontal de iconos siempre accesible debajo del título.
- Detección de horas abreviadas con a/p y ceros iniciales, incluidas 2p/2a, 430p/430a, 02p/02a y 0430p/0430a.
- Nueva categoría «Acto presencial», con icono lineal de persona frente a atril y migración para espacios compartidos existentes.
- Incremento de versión Android y publicación automatizada de APK firmada para Obtainium.


## 0.27.100 — 2 de noviembre de 2026

- El editor de captura rápida representa marcadores de fecha y hora como píldoras intercaladas dentro del campo de texto.
- Los espacios se conservan durante la edición y se eliminan al guardar o ampliar el título.
- Tocar la X o usar retroceso junto al marcador lo transforma en la palabra original y permite reactivar el reconocimiento tras editar o reescribir.
- Soporte de composición de teclado Android, pegado de texto plano y publicación automática de APK firmada mediante Obtainium.


## 0.27.99 — 2 de noviembre de 2026

- Los marcadores de fecha y hora de captura rápida se extraen del texto y se representan como píldoras junto al campo de título. Quitar un marcador restaura sus palabras y reescribirlas vuelve a activar el reconocimiento.
- Las propuestas muestran pista de deslizamiento y responden visualmente al gesto antes de abrir las opciones de descarte, sin disparar la apertura del evento.
- Nueva versión de Android para publicación automática de APK firmada y actualización vía Obtainium.


## 0.27.98 — 2 de noviembre de 2026

- Pulido final de la bandeja de propuestas: botón visible «Revisar después» y protección contra el clic accidental del evento tras deslizar su tarjeta.
- Mantiene los siete cambios de v0.27.97 y no altera los servicios de Firebase/Cloudflare.
- Pendiente prueba manual en ambos teléfonos.


## 0.27.97 — 2 de noviembre de 2026

- Corregida la alineación vertical de subtareas y sus círculos de selección en el editor.
- Reconocimiento de fecha y hora en captura rápida mediante píldoras removibles; X o Backspace desactivan el reconocimiento sin borrar el texto literal durante la sesión de captura.
- Bandeja del director con X y swipe para decidir entre ocultar solo un aviso local o rechazar el evento compartido.
- Confirmar y Rechazar directamente en cada propuesta; salida inmediata de pendientes y las vistas activas en caso de rechazo/cancelación, sin borrar el historial de la tarea.
- Pantalla de revisión de pendientes al abrir Nottas, con propuestas múltiples y opción de cerrar para revisar después; campanita y aviso persistente se mantienen.
- La notificación persistente existente en Android incorpora apertura profunda hacia la bandeja (y conserva el contador sin generar avisos duplicados).
- Se respeta la infraestructura de sincronización FCM y Cloudflare vigente. Requiere validación visual y entre los dos teléfonos.


## 0.27.96 — 2 de noviembre de 2026

- Solucionado el bloqueo de configuración del receptor: el Worker ahora publica los cuatro parámetros públicos originales del proyecto Firebase Android Nottas desde su configuración de despliegue. Se utiliza el mismo proyecto y emisores en ambos roles.
- Conservado el mecanismo de arranque y reintento introducido en 0.27.95; Nottas configura Firebase por sí sola al recibir los datos públicos del servidor, sin registrar una cuenta nueva.
- Los secretos de servicio Firebase no se copian al repositorio ni al cliente; las credenciales privadas permanecen en Cloudflare.
- La publicación verifica que /v1/client-config devuelve una configuración Android completa. Pendiente comprobación física de la recepción inmediata en ambos dispositivos.


## 0.27.95 — 2 de noviembre de 2026

- Corregida la autoconfiguración Firebase del teléfono receptor: antes una respuesta incompleta del Worker desactivaba permanentemente nuevos intentos de instalación en la sesión.
- Ahora se verifica Firebase nativo al entrar, reintenta la configuración pública durante la visualización cuando falta y pasa a registrar el token sin necesitar entrar a la pantalla Asistente.
- Las comprobaciones de configuración se detienen automáticamente al inicializar Firebase. No se modifican tareas, sincronización, cuentas, permisos ni calendarios.
- La pantalla Asistente explica si el Worker carece de los cuatro valores públicos para que no se confunda el problema con una falla de sincronización.
- GitHub Actions comprueba la disponibilidad de esos valores sin revelar contenido. El servidor sigue necesitando que estén configurados; no se generan datos falsos de Firebase.


## 0.27.94 — 2 de noviembre de 2026

- El registro de Firebase se valida con envío real FCM; los tokens caducados ya no pueden registrarse como si fueran funcionales.
- Si FCM devuelve UNREGISTERED/404/410, el cliente Android invalida su caché nativa de token, solicita uno nuevo y lo registra automáticamente.
- Recuperación automática al reestablecerse el token: push inmediato de sincronización a los espacios autorizados y reenvío del mensaje reciente no leído, sin duplicar entradas persistentes.
- El registro vigente no reenvía mensajes viejos en cada comprobación. La misma infraestructura Firebase se usa para director y asistente, sin rutas diferenciadas.
- Retirada la confirmación pasiva de «respuesta guardada sin entrega» cuando el servidor confirmó la persistencia; el aviso queda pendiente de recuperación automática.
- Añadidas cuatro pruebas para registros válidos, tokens rechazados, fallos de credenciales y supresión de reenvíos redundantes. Ningún dato local, membresía o cuenta se borra.


## 0.27.93 — 2 de noviembre de 2026

- Unificada la entrega de avisos FCM de tareas/eventos, respuestas y mensajes con la misma rutina probada de llamadas. Antes la sincronización genérica silenciaba rechazos y mantenía tokens de dispositivos definitivamente inválidos.
- El Worker deshabilita tokens FCM rechazados de forma definitiva (404/410), conserva otros dispositivos del usuario y devuelve conteos de intentos y aceptaciones por espacio sin exponer tokens.
- Nueva comprobación autenticada GET /v1/devices/push-status, limitada al propio dispositivo y sin datos confidenciales.
- Android/WebView vuelve a registrar y verificar el token actual al entrar a primer plano; si la aplicación sigue visible repite la verificación como máximo cada 2 minutos, sin sondeos de tareas cada 15 segundos ni tareas de fondo.
- Al sincronizar cambios compartidos, el cliente informa una sola vez cuando no se confirmó ningún aviso FCM para un destinatario activo, evitando confundir «guardado» con «aviso aceptado».
- Pruebas de regresión: respuesta de llamada asistente→director con token obsoleto, respuesta a mensajes dirigida al director y consulta de estado de registro sin revelar el token.
- La aceptación de FCM no garantiza por sí misma visualización inmediata en Android; pendiente verificación real en ambos teléfonos y comprobación de notificaciones del sistema.


## 0.27.92 — 2 de noviembre de 2026

- Cloudflare Worker: la sincronización completa incluye las tareas y notas eliminadas (lápidas) en cada espacio autorizado. El límite se aplica por espacio y no se acepta un snapshot incompleto.
- Cliente: las eliminaciones pendientes de tareas, notas y categorías ya no son reemplazadas por copias antiguas; una baja explícita puede resolver conflictos de revisiones.
- Mensajes: las respuestas desde la pantalla completa distinguen entre guardado confirmado y notificación push aceptada. Si el push no fue aceptado, se informa sin afirmar una entrega inexistente.
- Recuperación de avisos: si Nottas está visible, revisa mensajes recientes no leídos tras sincronizar y puede mostrar los avisos perdidos por Firebase. Sin consultas adicionales en segundo plano; Android puede restringir pantalla completa fuera de la aplicación.
- Sin borrado de datos, sin cambio de cuentas ni restablecimiento de espacio. Pendiente validación de los dos sentidos en dispositivos reales y despliegue efectivo del Worker y APK.


## 0.27.91 — 2 de noviembre de 2026

- Ordenar tareas distingue fecha programada próxima/lejana, creación reciente y última modificación. Nuevas configuraciones usan «Fecha programada: próximas primero»; se respeta el orden ya guardado de los usuarios existentes.
- Añadido criterio «Creadas recientemente» independiente de «Modificadas recientemente». La agrupación cronológica conserva exclusivamente los criterios de fecha programada.
- Sincronización de Oficina robustecida: los fallos transitorios se reintentan automáticamente con esperas progresivas de 4 a 60 segundos y cambios pendientes conservados.
- Introducida conciliación de respaldo mientras la app está visible, cada 75 segundos, cuando no hay una sincronización en curso, para recuperar eventos perdidos por notificaciones FCM; push sigue siendo el mecanismo inmediato y no hay polling en segundo plano.
- Deslizar hacia abajo desde el inicio de la lista de tareas o notas fuerza una sincronización completa (primero sube los pendientes). Muestra progreso y resultado sin interceptar swipes horizontales ni pulsaciones de controles.
- Sin cambios de Cloudflare Worker, Firebase, iconografía ni estructura persistida. Pendiente probar los dos sentidos de sincronización en Android.


## 0.27.90 — 2 de noviembre de 2026

- «Acerca de Nottas»: reducido el margen inferior del ícono azul de 12 px a 4 px para compactar la composición y acercar el nombre monocromático.
- Se mantienen los tamaños, el centrado, los colores y el espacio del subtítulo; sin cambios en el ícono de inicio, la barra lateral ni el recurso de notificaciones.
- Actualización exclusiva de presentación, sin cambios en datos, sincronización o permisos. Pendiente validación visual en Android.

## 0.27.89 — 2 de noviembre de 2026

- Logotipo de la barra lateral ajustado a la nueva referencia: las dos «t» azul y naranja utilizan el vector monocromático actualizado, reproducido en sus colores propios y alineado a la altura de la N (sin sobresalir). Las letras N, o, a y s permanecen oscuras, con fondo transparente.
- En «Acerca de Nottas», el texto del logotipo se reduce a 132 px, monocromático y de presencia más discreta, conservando los detalles del check y del calendario.
- Corregido el borde oscuro alrededor de la imagen azul en «Acerca de Nottas»: el fondo oscuro de la capa inferior deja de transparentarse; se oculta el recurso alternativo al cargar el original y se recortan los píxeles exteriores del recurso al mostrarlo.
- Sin cambios en el ícono del lanzador ni en el ícono del sistema de notificaciones; no se modifican datos ni permisos.
- Nueva versión para publicación firmada por GitHub Actions y actualización desde Obtainium. Pendiente comprobación visual en teléfonos y ambos temas.

## 0.27.88 — 2 de noviembre de 2026

- Reemplazado el recurso vectorial `ic_nottas_status.xml` por la silueta monocromática de las dos «t» aprobadas (azul y naranja en el original), conservando como espacios transparentes el check, el calendario y sus seis casillas.
- Todas las notificaciones, accesos rápidos y Firebase continúan referenciando el mismo recurso Android; el ícono principal de la aplicación no se modifica.
- Actualizada la versión para generar la APK firmada mediante GitHub Actions y distribuirla desde GitHub Releases a Obtainium.
- Pendiente verificación visual en Android a escala real de la barra de estado.

## 0.27.87 — 2 de noviembre de 2026

- Vista de tareas agrupadas por fecha y hora: las tareas y eventos sin fecha se muestran en primer lugar bajo «Sin fecha», antes de los grupos fechados.
- Se mantiene el orden ascendente o descendente elegido entre los grupos con fecha y se conserva la agrupación interna por horas.
- Reducción de márgenes acumulados entre los encabezados de fecha y hora: separación vertical del listado cronológico reducida a 5 px; fecha y hora quedan más próximos a sus tarjetas.
- El ajuste de espaciado se aplica únicamente a la vista cronológica; al cambiar a notas vuelve el espaciado normal.
- Sin alteraciones del contenido, permisos, calendario ni almacenamiento. Pendiente validación visual en Android.

## 0.27.86 — 2 de noviembre de 2026

- Ajustada la sección «Acerca de Nottas» según el diseño aprobado: el icono cuadrado reproduce el icono principal de la aplicación con todos sus colores originales, sin tratamiento monocromático.
- Únicamente el logotipo «Nottas» que aparece debajo es monocromático, usando las dos T del vector del icono de notificaciones ya incorporadas en el wordmark.
- Texto negro en tema claro y blanco en tema oscuro. El logotipo a color de la barra lateral permanece intacto, también en modo oscuro.
- Pendiente comprobación visual del recurso Android en el dispositivo después de actualizar desde Obtainium.

## 0.27.85 — 2 de noviembre de 2026

- Nueva marca gráfica en el encabezado de la barra lateral: el texto «Nottas» se sustituye por un logotipo SVG sin fondo, conservando «Espacios y organización» debajo.
- El logotipo reutiliza los contornos de las letras «No» y «as» de la imagen de referencia, con las dos T centrales sustituidas por el vector original ic_nottas_status.xml del icono de notificaciones; se mantiene la diferenciación azul/naranja en la marca.
- «Acerca de Nottas»: se sustituye la N genérica por la imagen del icono actual de la aplicación en Android con filtro monocromático, con una N vectorial de respaldo si WebView no pudiera cargar el recurso.
- El título «Nottas» de «Acerca de» adopta el mismo logotipo, con ajuste responsive y modo oscuro. No se modifica el icono principal ni el icono de notificaciones del sistema.
- Pendiente validar que el icono Android se renderice correctamente en WebView y que el logotipo conserve legibilidad en teléfonos y modo oscuro.

## 0.27.84 — 2 de noviembre de 2026

- Ajuste de «Equipo de trabajo» para evitar tarjetas pegadas: separación uniforme de 19 px entre las tarjetas principales, radios y márgenes consistentes.
- «Oficina»: se elimina la subtarjeta gris de invitación, pasando el código y «Copiar» a una fila integrada; miembros en filas compactas con divisores y alineación coherente.
- «Soporte y diagnóstico» vuelve a ser accesible (una regla anterior lo mantenía oculto). Se reorganiza en sincronización, recuperación de espacios, administración avanzada y configuración técnica plegable.
- Añadido «Comprobar conexión» mediante la sesión vigente y respuesta del servidor. Oculto el campo para reclamar propiedad cuando el usuario ya es dueño del espacio.
- Mantiene las funciones previas de sincronización, recuperación administrativa, ocultar y eliminar espacios, llamadas, push, Google Calendar y compatibilidad de equipos sin cambiar roles ni datos.
- Comprobaciones de estructura HTML y sintaxis JavaScript completas; pendiente inspección visual y prueba de flujo en Android.

## 0.27.83 — 2 de noviembre de 2026

- Invitaciones a equipos: acción explícita «Invitar a una persona» para el administrador en los detalles del espacio; al crear un equipo nuevo se despliega el código de invitación para copiarlo.
- Integrantes sin permiso de administración reciben una explicación en vez de una sección de invitación ausente. Las claves de recuperación y acceso a cuenta siguen separadas.
- Si el servidor no devuelve el código, la interfaz permite actualizarlo consultando la membresía autorizada. No se muestra el código a otras cuentas.
- El formulario para crear equipos solo se cierra cuando el servidor confirma que creó el espacio; los errores no se ocultan.
- Sin cambios en el esquema de datos ni en los permisos del Worker. Pendiente prueba en Android con dos cuentas y publicación de APK firmada para Obtainium.

## 0.27.82 — 1 de noviembre de 2026

- Corregido el agrupador cronológico de tareas: el encabezado de día se muestra siempre que la agrupación por fecha y hora está habilitada, incluso con una única tarea o un solo día en el filtro «Pendientes».
- La línea de hora, el contador de tareas y la opción «Sin fecha» se mantienen sin alterar el orden ni el filtrado.
- Corrección motivada por el video `889466.mp4`; pendiente comprobación visual en Android y publicación de APK firmada para Obtainium.

## 0.27.81 — 1 de noviembre de 2026

- Editor de tareas más compacto y coherente: sin botones «⋯» repetidos a la derecha de cada subtarea. El controlador izquierdo concentra tres acciones: tap para opciones, swipe horizontal para sangrar/desangrar y desplazamiento vertical sobre él para reordenar (también pulsación prolongada).
- Corregido el bloqueo anterior: el movimiento vertical del asa ya no se interpreta como un scroll inerte; el resto de la lista sigue desplazándose normalmente.
- Menús de las secciones «Notas / descripción» y «Subtareas» normalizados: mismo icono horizontal y ubicación en sus encabezados, sin iconos adicionales al final de cada línea descriptiva. El menú de descripción actúa sobre el bloque de texto enfocado (o el primero).
- Se conservan añadir subtarea, opciones contextuales, selección múltiple, jerarquía, acciones por lotes y historial de deshacer. Validada sintaxis de JavaScript; falta prueba de gestos, visual y accesibilidad sobre Android.

## 0.27.80 — 1 de noviembre de 2026

- Corrección de la interacción real de subtareas: controlador de seis puntos a la izquierda con captura de puntero desde el primer toque. Deslizar a la derecha anida bajo el elemento anterior; a la izquierda sube un nivel. Pulsación prolongada para reordenar.
- El botón + redundante desaparece de cada fila. El botón «+ Añadir subtarea» y la acción de añadir elementos internos desde el menú permanecen.
- Selección múltiple con menú «Acciones»: copiar, sangrar, quitar sangría, mover arriba/abajo y completar o devolver a pendientes, manteniendo historial para deshacer.
- Tab y Mayús+Tab también cambian nivel al usar teclado físico. Se conserva la iconografía y apariencia de Nottas.
- Validación de sintaxis JavaScript correcta; pendiente validación táctil y visual en Android.



## 0.27.79 — 1 de noviembre de 2026

- Deslizar horizontalmente el controlador de un subelemento hacia la derecha lo subordina al elemento anterior; hacia la izquierda reduce su nivel.
- Se mantienen pulsación larga para reordenar, el menú de jerarquía, las subtareas anidadas y el historial para deshacer.
- Pendiente comprobar gestos táctiles en Android. La selección múltiple para mover grupos continúa pendiente.


Los cambios de código y la publicación de la APK deben verificarse por separado.

## Ajuste de interfaz — 1 de noviembre de 2026 (sin cambio de versión)

- Separación visual consistente entre tarjetas en «Equipo de trabajo» y ajuste de tamaños, espaciado y jerarquía de controles.
- «Calendarios» se mueve desde los detalles de Oficina a un apartado visible de «Integraciones», conservando los controles y estados de Google Calendar y notificaciones.
- Se mantiene la estética propia de Nottas: «Apple-like» se entiende como pulido y claridad, no como copiar iOS. Pendiente comprobar la pantalla en Android y el proceso de publicación.

## 0.27.77 — 1 de noviembre de 2026

- El editor de tareas ya no traslada el contenedor de subtareas al panel compacto: «Notas / descripción» se mantiene por encima de las subtareas en todos los modos de herramientas.
- Se preserva la misma instancia del editor de subtareas (texto, casillas, jerarquía y foco) al cambiar de vista, evitando efectos secundarios sobre datos y estado.
- Verificada sintaxis de JavaScript; pendientes comprobación visual en Android y publicación de APK firmada.

## 0.27.76 — 31 de octubre de 2026

- Nuevo ícono principal de Nottas: se utiliza la ilustración suministrada de la N formada por cinta y lista de tareas, con calendario y check; fondo azul con diseño intacto.
- Eliminado el fondo blanco externo mediante máscara de transparencia y recorte optimizado a 512 × 512 en WebP RGBA, sin bordes blancos cuadrados.
- Sustituido únicamente `app/src/main/res/drawable-nodpi/ic_nottas_launcher.webp`; el ícono monocromático `ic_nottas_status.xml` para la barra de estado y notificaciones permanece sin cambios.
- Conservados `AndroidManifest.xml` y los identificadores actuales de ícono y paquete para que la sustitución funcione como actualización normal.
- Pendiente confirmar la compilación y publicación de la APK firmada en GitHub Releases / Obtainium.

## 0.27.75 — 31 de octubre de 2026

- Centrado vertical del campo editable de título respecto al check de completar en la cabecera del editor de tareas y eventos, conservando la flecha Atrás y la estrella en su posición.
- Unificación del lenguaje visual de todas las casillas de verificación: círculos con borde gris y estado marcado azul, siguiendo el aspecto de la lista principal.
- Incluye checkboxes de subtareas, listas de notas, Agenda, tarjetas de calendario, selección múltiple, casillas de recordatorios y configuración de Google Calendar.
- Los interruptores de activación/desactivación permanecen intactos y los checkboxes conservan su lógica de estado y persistencia.
- Revisión de sintaxis JavaScript. Pendiente prueba visual y táctil en Android, además de confirmar la compilación y la publicación de la APK firmada.

## 0.27.74 — 31 de octubre de 2026

- Día y Semana aprovechan toda la altura disponible de la hoja, sin un espacio muerto bajo la cuadrícula; el desplazamiento vertical se conserva cuando las horas exceden el alto de la pantalla.
- Escala horaria adaptable al alto disponible: se mantiene un mínimo legible en vista de 24 horas y crecen las filas cuando el intervalo laboral es corto; los eventos mantienen fecha y duración originales.
- Icono de restauración de Papelera redibujado como flecha de retorno estilizada, con superficie de toque y estados coherentes.
- Eliminados el margen inferior heredado de 110 px en subtareas y el padding de 110 px del editor de bloques de tareas; descripción y casillas quedan más próximas.
- «Elementos marcados» usa un check circular y un chevron vectorial en lugar del símbolo genérico; iconos de calendario vectoriales en los campos de fecha de inicio y fin.
- Reducidos la separación superior, alto del handle y márgenes del encabezado de Calendario, y el padding superior duplicado de los editores de tareas/notas.
- Validación: sintaxis JS y escenarios de escala 24 h / 9 h; pendiente prueba visual en Android y comprobación de compilación/publicación APK.

## 0.27.73 — 30 de octubre de 2026

- Cabecera del editor de tareas y eventos compactada en una sola fila real: Atrás, completar, título editable y estrella. Se recolocan los mismos controles, sin duplicados; las notas conservan su cabecera original.
- Corregido el retroceso fantasma tras cerrar el teclado Android: el host notifica la ocultación a la WebView y el manejador web ya no consume Atrás por foco residual sin teclado.
- Ocultado el texto normal de contador/solo lectura de Google Calendar sobre la cuadrícula y el texto de conteo/límite/propietario del panel del ojito; los errores de conexión y estados de carga relevantes siguen visibles.
- El ojito ya solo filtra temporalmente fuentes Google en la vista: ocultar/mostrar con toque, pulsación prolongada para ver exclusivamente una fuente y «Mostrar todos» para salir del modo solitario. No cambia calendarios activos ni llama al endpoint de selección; calendarios inactivos se administran solo desde Ajustes.
- Añadido acceso «Administrar calendarios de Google» desde el panel del ojo hacia Ajustes → Equipo de trabajo → Google Calendar.
- Los paneles pueden arrastrarse desde el encabezado y superficies no interactivas además del handle, con umbral de movimiento vertical para no cancelar los toques precisos.
- Los eventos de 30 minutos o menos reciben altura táctil mínima y distribución que tiene en cuenta dicha altura; los títulos de eventos largos usan un número dinámico de líneas proporcional al espacio realmente disponible, incluido Google Calendar.
- Sintaxis JavaScript comprobada; pendiente comprobar compilación, publicación y gestos/maquetación en Android.

## 0.27.72 — 30 de octubre de 2026

- **Papelera:** la búsqueda filtra por texto entre tareas y notas eliminadas, y el campo aparece inmediatamente después del encabezado, sin desalineaciones con las acciones inferiores.
- **Búsqueda en Tareas y Notas:** muestra primero coincidencias del filtro activo y después «Otras coincidencias», incluidas completadas o pertenecientes a otra categoría/fecha; mantiene intacto el filtro elegido y limita resultados al espacio actual.
- **Calendario más compacto:** escala temporal de 40 px por hora en Día y Semana, sin ampliar artificialmente las horas laborales.
- **Eventos anteriores:** color gris y opacidad atenuada para eventos que terminaron, también en listas y puntos del mes; su estado de realizado/no realizado no cambia.
- **Vista Día:** cada evento simultáneo ocupa un carril propio (sin ocultar el tercero tras un indicador); se habilita desplazamiento horizontal cuando falta espacio. Semana conserva los grupos cromáticos compactos.
- Validación de sintaxis completa del JavaScript y pruebas lógicas de búsquedas, solapamientos y fuentes ocultas; pendiente prueba visual/táctil en Android y verificación de la APK firmada.

## 0.27.71 — 30 de octubre de 2026

- Unificación del cálculo de colisiones entre eventos de Nottas y Google Calendar en las vistas Día y Semana; se elimina la prioridad visual involuntaria de Google Calendar.
- En Día, eventos simultáneos ocupan columnas paralelas (hasta dos). Con tres o más solapamientos reales, aparecen dos vistas previas coloreadas, contador y acceso a la lista completa.
- En Semana, los solapamientos se representan mediante franjas de los colores de origen y contador interactivo, conservando las tarjetas individuales cuando no existe colisión.
- La lista reutiliza la hoja de eventos con nombre, hora, origen y acceso individual; Google Calendar sigue siendo de solo lectura y Nottas mantiene edición, completar, mover y redimensionar donde se muestran tarjetas individuales.
- Se contemplan solapamientos parciales y eventos que cruzan los límites del horario laboral visible. Pendiente verificar fidelidad gráfica, tacto y compilación en Android.

## 0.27.70 — 30 de octubre de 2026

- Eliminado el fondo blanco cuadrado que rodeaba el icono de la aplicación en Android; el símbolo azul queda recortado con esquinas exteriores transparentes.
- Reemplazado exclusivamente el WebP del lanzador (256 × 256 con canal alfa), conservando intacto el símbolo de notificaciones «tt» y el comportamiento de Nottas.
- Pendiente verificación visual en Android tras actualizar la APK.

## 0.27.69 — 30 de octubre de 2026

- Nuevo icono del lanzador: diseño «N» azul suministrado por el usuario, como imagen WebP optimizada.
- Nuevo recurso monocromático «tt» para la barra de notificaciones, vectorizado desde la segunda imagen y con check/calendario transparentes.
- Sustitución de iconos pequeños en mensajes, llamadas del asistente, notificaciones del director, recordatorios y servicio persistente.
- Ajustes rápidos y Firebase usan «tt»; los accesos directos usan la nueva «N».
- Pendiente validación visual en Android.

## 0.27.68 — 30 de octubre de 2026

- Restaurado el botón de agrupación rápida por fecha y hora, separado del botón adicional para Filtrar y ordenar.
- Los dos botones mantienen estados activos independientes y dimensiones adaptadas a pantallas estrechas.
- Selector de estado de evento: iconos, colores semánticos, textos descriptivos, grupos de opciones e indicador de selección; conserva todas las acciones y el segundo toque de cancelación.
- Hoja Filtrar y ordenar: introducción con icono, iconos de filtros y ordenación, tarjetas compactas, marcas de selección y estilo claro/oscuro.
- Preferencias de ordenación y agrupación continúan guardándose. Comprobación sintáctica de JavaScript satisfactoria; pendiente prueba táctil en dispositivos.

## 0.27.67 — 30 de octubre de 2026

- Corregida la superposición de la cabecera de navegación mediante cabecera fija, contenido desplazable independiente y accesos a Papelera/Ajustes anclados.
- Icono de Ajustes reutilizado de la barra principal; icono de Papelera unificado con el símbolo de la aplicación; accesos inferiores con identidad gráfica y variantes claro/oscuro.
- Nuevo panel «Filtrar y ordenar» junto a Pendientes: filtros rápidos y cinco órdenes, predeterminando fecha más reciente primero.
- La ordenación se conserva entre aperturas; agrupación cronológica integrada al panel y coherente con el sentido de orden elegido.
- Atrás en subapartados de Configuración vuelve primero a Configuración. Corrección equivalente al volver desde ajustes del equipo y al cerrar el nuevo selector de filtros.
- JavaScript validado sintácticamente; pruebas de interacción Android pendientes.

## 0.27.66 — 30 de octubre de 2026

- Añadido **No realizada** como estado de cierre independiente de Diferida, Cancelada y Realizada; mantiene los datos y el historial.
- Selector de estados con las ocho acciones visibles en cualquier situación, dentro y fuera del editor.
- Pulsación prolongada del check de nuevos eventos y eventos heredados sin marca de seguimiento abre el mismo selector.
- No realizada queda fuera de Pendientes y sin nuevos recordatorios; su chip usa icono y color neutros.
- El Worker admite y conserva No realizada y restituye el seguimiento a los eventos del espacio compartido.
- Cambios en código pendientes de validación manual en los dos teléfonos.

## 0.27.65 — 30 de octubre de 2026

- Barra lateral rediseñada: agrupación compacta, iconos para filtros y navegación, categorías con iconografía propia y estilos claros/oscuros.
- Deslizamiento desde la izquierda en Tareas para abrir navegación, incluido el borde de las tarjetas sin sustituir su gesto normal de edición; deslizamiento inverso para cerrar.
- En el editor a pantalla completa, el estado es pulsable y abre la misma hoja de selección disponible en las tarjetas.
- El asistente y el director autorizados pueden modificar los estados y el seguimiento de eventos del espacio, independientemente del creador; el Worker conserva los cambios.
- Cambio de fecha/hora del asistente sin degradación automática del evento a propuesta.
- Pendiente de verificar experiencia en dispositivos; despliegue de Worker y APK mediante GitHub Actions.

## 0.27.64 — 30 de octubre de 2026

- Eliminación inequívoca de categorías por ID y espacio, incluso con registros históricos duplicados.
- Eliminada la reasignación automática por ID de categorías remotas al espacio incorrecto.
- Cloudflare: las instantáneas completas incluyen categorías borradas; bloqueado el resurgimiento por datos antiguos de otros dispositivos.
- Los borrados explícitos de categorías prevalecen ante revisiones antiguas; normalización de fechas ISO en el Worker.
- Sincronización completa inicial una vez por apertura para recuperar borrados omitidos.
- Requiere publicar APK y desplegar Worker. La comprobación en ambos dispositivos sigue pendiente.

## 0.27.63 — 30 de octubre de 2026

- Tarjetas de eventos: mostrar solo un estado principal; las reuniones realizadas, diferidas o canceladas no conservan a la vez la etiqueta «Agendada».
- Corregida la pérdida de color en los iconos de categorías dentro de las tarjetas.
- Corregida la selección de categorías con el mismo nombre en ámbitos diferentes mediante preservación del ID.
- Corregidas las comparaciones de fechas ISO frente a marcas de tiempo numéricas en la sincronización.
- Protegidas las eliminaciones locales pendientes de categorías frente a instantáneas remotas antiguas, y reintentos de borrado frente a conflictos remotos.
- Pendiente de validar en dispositivos. La APK se publica mediante GitHub Actions.

## 0.27.62 — 30 de octubre de 2026

- Se preservan el espacio (`workspaceId`) y la autoría de las categorías al normalizar los datos guardados.
- Recuperación prudente de categorías antes reasignadas a Personal cuando el ID o las tareas/notas permiten establecer el espacio correcto.
- Reconciliación con las categorías de la nube mediante su ID y sincronización completa inicial de recuperación.
- Documentación de continuidad de proyecto: `ESTADO.md`, `PENDIENTES.md` y `CHANGELOG.md`.
- Pendiente: probar la recuperación en los dos teléfonos y verificar la APK firmada.

## 0.27.61

- Edición directa de fecha, hora, categoría y estado desde tarjetas.
- Selector vertical de categorías en dos columnas y cierre del teclado.

## 0.27.60

- Categorías de eventos compartidos, iconos y personalización mediante emojis.

## 0.27.59

- Gesto de deslizamiento del tirador de Captura rápida hacia el editor completo.

## 0.27.58

- Reorganización de Ajustes y mejoras de iconografía.

## Procedimiento de publicación

Actualizar este historial, `ESTADO.md` y `PENDIENTES.md` con cada versión y mantener `CONTINUIDAD.md` como ficha actualizada de reanudación; registrar solo cambios confirmados y distinguir los pendientes de validación.
