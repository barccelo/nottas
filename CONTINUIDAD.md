# Continuidad operativa de Nottas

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


## Android 0.27.124 — selección de documento y deshacer/rehacer en notas (22/11/2026)

- **Problema confirmado:** `noteBlocksHtml` representaba cada elemento (párrafo, viñeta, número, check) como su propio `.richText[contenteditable=true]`. Android WebView seleccionaba texto dentro de un bloque, sin poder prolongar la selección nativa entre varios campos de edición.
- **Solución conservadora implementada:** modo **Seleccionar texto** en la barra inferior de notas y en la cabecera de «Notas / descripción» de las tareas. Renderiza una **vista temporal de documento continua, de solo lectura**, a partir de los `editorNoteBlocks` / `editorTaskBlocks` vigentes: viñetas, numeraciones, marcas de casillas, formato, jerarquía y saltos entre párrafos. Permite usar la selección nativa de Android entre líneas y botones «Seleccionar todo», «Copiar» y «Editar». Al salir, vuelve el editor original y NO altera nodos, estructura ni datos sincronizados. Deliberadamente NO convierte los campos `contenteditable` existentes en un host compartido porque eso rompería los controladores de entrada y selección específicos por bloque, cambios de tipo y estructura.
- **Undo/redo de notas:** controles SVG propios de Nottas, análogos a los ya existentes para tareas; historial efímero por sesión con hasta 80 estados (`noteUndoStack`, `noteRedoStack`), capturando título enriquecido, bloques y casillas, jerarquía y tipo, categoría, etiquetas y fijado. Cambios de texto se agrupan con debounce 420 ms; operaciones de formato y estructura realizan commits antes/después. `openNote` reinicia y `closeEditor` limpia el historial. Historial aislado de tareas y del deshacer global.
- **Compatibilidad:** No se cambia el esquema local, `state.notes`, normalización, guardado offline, FCM, WebSocket, API/D1, `NottasWeb.kt`, ni la web. Persistencia existente `persistOpenNote` y sincronización continúan iguales. Las vistas de selección solo reflejan contenido, nunca guardan.
- **Alcance preciso:** selección continua **en modo de lectura**, no selección/edición multibloque simultánea directamente sobre campos originales; ese futuro cambio del motor debe abordarse con pruebas específicas de IME, cortar/pegar, casillas y jerarquías. Validar en dispositivo la copia, selección por arrastre y recuperación por undo/redo, conservando guardado en modo avión.
- Versión Android preparada: **0.27.124**, `versionCode 205`. Publicación **confirmada**: GitHub Actions `45053903156` terminó correctamente; pasos de compilación, firma y publicación exitosos. Release pública `v0.27.124` contiene APK firmada `Nottas-v0.27.124.apk` (3.16 MB) para Obtainium. Pruebas reales de selección/Undo/Redo pendientes. No afirmar pruebas visuales ni físicas sin ejecutarlas.


## Web: editor continuo y corrección del recorte de subtareas — 20/11/2026

- Rama web `feature/nottas-web-initial`: commits `1b669bb`, `556b3bb`, `5e12ba3`. Intervención solo en `web/nottas-editor.js` y `web/nottas-ui.css`; `index.html`, esquemas, estado, sync, API/FCM/WSS, Android y Obtainium no cambian.
- **Editor tipo documento:** los bloques de contenido y las subtareas comparten superficie, sin tarjetas anidadas, contornos gruesos ni fondos de cuadro. El título y los chips conservan su tratamiento Nottas; botones de formato, bloque, casilla, arrastre lógico y controles de subtareas siguen presentes. La sección de subtareas conserva cabecera plegable y contador, pero deja de ser tarjeta enmarcada.
- **Bug de elemento parcialmente visible al final:** el listado `#editSubtasks` tenía `max-height:min(30vh,300px)` y `overflow-y:auto`, causando una fila recortada en la orilla inferior. Se eliminó el viewport interno: el desplazamiento ocurre en el formulario principal del editor; completadas y botón «Añadir subtarea» siguen en el flujo del documento. «Ir al final» usa `scrollIntoView()` del botón de añadir, no el scroll interno eliminado. Se conservó el ocultamiento de subtareas en notas con selector `.hidden` específico.
- **Publicado:** Worker Cloudflare `nottas-web-preview` actualizado con JS y CSS; inspección posterior de 15 rutas confirma assets activos y respaldos `/stable` y `/classic` intactos. **QA real pendiente**: revisar tarea de 73 subtareas, llegar al final, añadir, reordenar, marcar/desmarcar, plegar completadas y guardar/reabrir. No afirmar pruebas visuales ni bidireccionales hasta ejecutarlas.


## Android 0.27.123 — Actualización integrada según Rosario (20/11/2026)

- Implementado comprobador nativo opcional de actualizaciones. Fuente exclusiva: `GET https://api.github.com/repos/barccelo/nottas/releases/latest`; exige tag semántico oficial `vX.Y.Z`, Release no borrador ni prerelease, y asset publicado `Nottas-vX.Y.Z.apk` con URL exacta del repositorio. Compara con `NottasNative.appVersion()` y solo muestra oferta para versión superior.
- Nuevos archivos exclusivamente Android `app/src/main/assets/nottas-updates.js` y `.css`. Al abrir ejecuta una sola consulta HTTP con timeout (9 s), no sondeo de versiones continuo; ofrece «Más tarde», «Descargar actualización» e «Instalar». Consulta manual desde Ajustes → Acerca de Nottas → Buscar actualizaciones; comunica versión actual o fallo de red.
- `NottasWeb.NativeBridge` ofrece `downloadUpdate`, `getDownloadedUpdateVersion`, `getUpdateDownloadStatus` e `installDownloadedUpdate`. El código nativo valida rigurosamente la URL oficial, utiliza DownloadManager en el almacenamiento propio de Nottas, reanuda el estado de descarga y abre únicamente el instalador del sistema tras permiso de fuentes desconocidas y confirmación del usuario. Se añadió permiso `REQUEST_INSTALL_PACKAGES` al manifest. No es actualización silenciosa.
- **Límite de regresión:** no tocar `state`, tareas, notas, copias, FCM, WebSocket, D1, API ni el mecanismo de Obtainium. Nuevo código encapsulado en bridge y assets, la app funciona aunque GitHub no responda. Se conserva firma CI de Releases para actualizaciones sobre instalación existente.
- Versión incrementada a 0.27.123 / versionCode 204. **Publicación confirmada:** GitHub Actions `44773567260` terminó con éxito (compilación, firma y publicación). Release `v0.27.123` contiene `Nottas-v0.27.123.apk` (3.16 MB) para Obtainium. Pendiente prueba real de detección de versión, descarga, permiso de instalación y actualización sin pérdida de datos.


## Android 0.27.122 — Centro local de tareas atrasadas (20/11/2026)

- Se añadió exclusivamente a `app/src/main/assets/nottas.html` un aviso local de tareas vencidas. **No se modificaron FCM, WebSocket, D1, API, endpoints, contratos de entidades ni lógica de sincronización.** El centro de «Por agendar» del director permanece intacto; la nueva entrada con contador rojo y panel `overdueAttentionOverlay` es independiente.
- Calcula los atrasos desde `state.tasks` en memoria, sin red y sin campos nuevos en las tareas. Excluye completadas, eliminadas, rechazadas/canceladas, propuestas sin confirmar y reuniones diferidas o realizadas (que conserva la bandeja existente). Tarea con día pero sin hora se considera atrasada desde el día siguiente; con hora, al exceder esa hora; tareas de varios días respetan su fecha de cierre y días completados.
- Acciones: completar una tarea de un día mediante `completeTask()` existente; abrir editor en el espacio correspondiente para reprogramar, sin cambio automático de fecha; acceder a «Por agendar» cuando existe rol director. Tareas de varios días se abren en editor, sin completar toda la serie accidentalmente.
- Badge persistente mientras haya atrasadas; popup al entrar o reanudar si no hay ningún otro modal/teclado; cierre pospone aviso 4 h, «Recordar en 1 hora» 1 h. Preferencia de aviso aislada en `localStorage` bajo `nottas_overdue_attention_v1`, nunca en `state.preferences` ni en sincronización. La firma de la lista permite mostrar novedades sin esperar 4 h. Actualización en renders y cambio de minuto.
- Publicación Android 0.27.122 / code 203, rama main; confirmar ejecución Actions, firma y APK en Release para Obtainium. QA pendiente: desbloqueo real, cierres y snooze, fecha sin hora, franja multidiaria, offline y no solapamiento con bandeja del director. **Sin modificación web** (el gesto de desbloqueo es nativo).


## Android 0.27.121 — Deshacer en encabezado y cronología relativa (20/11/2026)

- Se trasladó `#globalUndoBtn` desde `#bottomDock` a `.headerActions`, junto al botón de encender/apagar y Ajustes. Icono redibujado con flecha de retorno de trazo y proporciones equivalentes a otros SVG del encabezado, sin tarjeta ni fondo añadido. Se conserva el historial global de 12 acciones.
- `sortTasks` y `sortTasksByDateTime` comparten comparador cronológico relativo al instante actual: futuras/hoy primero, vencidas después, sin fecha al final. **Próximas primero** ordena próximas ascendentes; **Lejanas primero** ordena próximas descendentes. Las vencidas se muestran de más recientes a más antiguas, nunca encabezan la lista por ser fechas pasadas. Sin cambio de persistencia ni esquema de tareas.
- En vista agrupada se respeta el mismo comparador y las etiquetas/días pueden reaparecer al pasar de futuras a vencidas del mismo día (sigue siendo una cronología estricta). Se actualizaron explicaciones del panel.
- `app/build.gradle.kts`: Android 0.27.121 / versionCode 202. Publicación vía workflow `bootstrap.yml` (firma y Release Obtenerium), pendiente confirmación a la hora de documentar. Pruebas de fechas límite y dispositivo físico pendientes; backend y web sin cambios.


## Enlaces, ordenamiento y deshacer — 20/11/2026 · Android 0.27.120

- Android: URLs HTTP(S) convertidas en enlaces seguros en nota, descripción y subtareas; sin modificar esquema ni permitir protocolos peligrosos.
- Corregido «null» en panel de orden (se anexaba un nodo nulo al título); criterios cronológicos cuentan con subtítulos explicativos y las tareas destacadas no adelantan a las demás cuando el usuario elige un orden específico. Sin fecha al final.
- Botón Deshacer en barra inferior para completar, fijar/destacar y enviar a papelera; pila reciente de 12 acciones en memoria. El historial de edición de tarea sigue independiente. Pendientes pruebas reales y ampliar cobertura.
- Web: enlaces clicables en editor, vista previa y subtareas. Publicado Worker de Cloudflare; /stable y /classic conservados, sin alterar FCM/WSS.
- Android 0.27.120 / versionCode 201 publicada: Release `v0.27.120` con APK firmada (`Nottas-v0.27.120.apk`, 3.15 MB), generada por Actions `44731883933` (pasos de compilación, firma y publicación correctos; ejecución global posteriormente cancelada por un push documental). El tag apunta al commit de versión `128f384c` que ya incluye el cambio funcional. Instalación/prueba física pendientes.


## Ajustes de subtareas y foco — 12/11/2026 (v0.27.119)

- **AW:** «Ir al final» conserva el gesto y usa flecha vectorial con trazo Nottas, no carácter tipográfico; Android `nottas.html` y web `index.html` + `nottas-ui.css`.
- **Web:** `#editSubtasks` desplaza solamente las filas (máximo 30vh/300px); `#editSubtaskContent` no recorta el pie, y el botón de agregar permanece después de la lista visible. El salto apunta al scroll del listado, no al contenedor exterior. Se conservan los «Elementos marcados» independientes.
- **Android:** títulos vacíos de tarea o nota (nuevas o existentes) reciben foco; con título abren sin teclado; las llamadas especializadas que pasan `autoFocus:false` conservan esa excepción. Web replica foco según título.
- **Entrega:** frontend publicado en Worker `nottas-web-preview` (15 rutas y `/stable`/`/classic` conservados). Android subió a `0.27.119`, `versionCode 200`, **APK firmada confirmada** en Release `v0.27.119` mediante Actions `43275668042` (compilación, firma y publicación correctas). Prueba física de teclado pendiente. Sin cambios FCM/WSS/backend.


## Corrección preventiva de pérdida de datos y mejoras del editor — 12/11/2026

- **Android 0.27.118 (versionCode 199):** `assistantApplyRemoteChange` conserva siempre notas/tareas/categorías `syncState=pending` ante snapshots remotos y conflictos, eleva revisión para reintentar cuando el servidor rechaza el cambio; `assistantMarkAccepted` solo confirma una versión que coincida con la revisión efectivamente enviada. Esto evita sobrescribir ediciones offline o recientes con respuestas antiguas. El guardado local y backup nativo continúan independientes de la red. La causa reportada no está reproducida físicamente: verificar con modo avión, edición, reconexión y versiones concurrentes.
- **Android editor:** «+ Añadir subtarea» ancho total; botón contextual «Ir al final ↓» visible al desplegar lista existente; nuevas tareas/notas sin enfoque inicial automático, salvo nota existente sin título. La captura rápida conserva su enfoque cuando el usuario la abre expresamente.
- **Web experimental:** equivalentes de botón ancho, «Ir al final» dentro de la lista desplazable y apertura del editor sin foco automático (nota existente sin título sigue enfocada). Publicado en Worker `nottas-web-preview`, con `/stable` y `/classic` preservados; no se tocó backend FCM/WSS.
- **Entrega:** cambios y versión registrados en `main`; GitHub Actions publica por push tras firma. **Publicación confirmada:** GitHub Actions `43272639018` compiló y verificó firma correctamente; Release `v0.27.118` publicada con `Nottas-v0.27.118.apk` (3.15 MB) para Obtainium. Pruebas físicas de instalación y reconexión offline pendientes.


## Ajustes web de edición — 12/11/2026

- En `feature/nottas-web-initial`: scroll contenido en `#editSubtaskContent` (overscroll contain), indicador activo del formato B/I/U/S según selección, chevrón del tipo de bloque integrado al botón y editor de texto sin superficie de tarjeta. Commits `af63c52` y `b79959b`.
- **Publicado en Cloudflare**: Worker `nottas-web-preview` actualizado mediante API y verificado por lectura del script desplegado (15 rutas, assets nuevos y respaldos `/stable` y `/classic`). Prueba real en navegador pendiente. No tocar FCM/WSS, Android ni backend por estos cambios.


**Actualizado:** 12 de noviembre de 2026 (interfaz web de subtareas/paneles flotantes publicada; FCM + WSS sin cambios).  
**Objetivo:** retomar el desarrollo en un chat nuevo sin depender del historial de conversaciones. Este archivo es una ficha de entrada, **no** reemplaza al código, las pruebas ni a los documentos de detalle.

## Correcciones de editor web — 12/11/2026

- **Vigente en Cloudflare:** `https://nottas-web-preview.losrobles.workers.dev/`, actualización 12/11/2026 14:16:16 UTC. Web en rama `feature/nottas-web-initial`, respaldo visual anterior en `/stable`; Android/backend no modificados, no APK nueva.
- **Bugs reportados con capturas:** «Tipo → Tarea» era un `select` inutilizable porque edición deshabilita el cambio de tipo; solo se veían parte de 69 subtareas («Mejoras», 31/69); selector de bloques nativo con franja clara; sombras HTML impropias del Design System.
- **Solución aplicada:** `#type` permanece oculto para la lógica de creación (botones «Nueva nota» y «Tarea»); `web/nottas-editor.js` usa menú de formato propio con las siete opciones Android, cierre clic fuera/Escape. La visualización del árbol elimina el límite `depth>12` (500 como protección excepcional), conserva `{...n}` en la normalización de nodos y no agrupa como completa una subtarea raíz con hijos pendientes. `textarea` de altura automática muestra textos largos. `web/nottas-ui.css` elimina sombras convencionales de tarjetas/diálogos/menús/paneles; mantiene paleta, contornos y radios nativos.
- **Pruebas realizadas:** sintaxis JS, IDs y SVG correctos; **test sintético** del renderizado con 69 nodos: plano con 31 marcados → 38 pendientes y 31 marcados; cadena anidada de 69 → 69 representados. Worker Cloudflare actualizado e inspeccionado, WebSocket y sesión persistente siguen, sin polling. **No se ha probado** en el navegador del usuario que «Mejoras» visualice 69 ni la sincronización real tras editar.
- **Regresión:** no tocar FCM, WSS, D1 ni Android para cambios visuales; conservar `/stable`. Ver `web/README.md` de la rama web para detalles, y evaluar la lista real antes de afirmar paridad completa.

## Nottas Web — experiencia de Android en escritorio (12/11/2026)

**Actualización web publicada en Cloudflare** (13:45:32 UTC del 12/11/2026): `https://nottas-web-preview.losrobles.workers.dev/`. Rama del frontend `feature/nottas-web-initial`; respaldo de interfaz/sincronización `/stable` y cliente antiguo `/classic`. **No se modificó Android ni el backend**, ni se publicó APK nueva.

- **Problema de diseño reconocido:** antes la web aún se parecía a un formulario HTML, no al flujo de Android. Referencia autoritativa `main:app/src/main/assets/nottas.html`: `taskSubtasksSummaryCard`, `taskCheckedSectionToggle`, paneles `taskInline*`, ruedas `timeWheel`, chips `taskMetaChip`, plus `DESIGN_SYSTEM.md`.
- **Tarjetas:** vista web con tarjeta fija «Subtareas» y contador, visible aunque plegada; clic abre/cierra. «Elementos marcados» queda al final con chevrón y plegado independiente, solo agrupa completadas de nivel raíz (los hijos mantienen su jerarquía). Los checks guardan por `POST /v1/sync`.
- **Editor:** orden título → chips compactos de fecha/hora/recordatorio/categoría/estado → notas → tarjeta de subtareas plegable → `Más opciones` (campos extensos). El editor sigue guardando todos los datos Android originales y no borra campos ocultos.
- **Paneles flotantes:** nuevo `web/nottas-float.js` con calendario mensual propio, controles Hoy/Mañana/Pasado mañana, rueda de 24 horas y 60 minutos, recordatorios múltiples, categoría, prioridad, estado, recurrencia y etiquetas. En la tarjeta guardan por `NottasEditor.quick`; dentro del editor mutan solo el borrador hasta Guardar. Cerrar fuera/Escape, clic repetido cierra.
- **Archivos web:** `web/index.html`, `web/nottas-ui.js`, `web/nottas-ui.css`, `web/nottas-editor.js`, `web/nottas-float.js` (más categorías, calendario y sprite existentes). No añadir polling ni modificar FCM/WSS por una mejora de UI.
- **QA estático realizado:** seis módulos JS válidos, 104 IDs DOM sin duplicados ni referencias faltantes, símbolos SVG disponibles, orden visual de secciones, ausencia de `setInterval`, Worker web publicado/inspeccionado, `/stable` y `/classic` conservados. **QA real pendiente:** navegar y guardar en navegador/dispositivo, ruedas, desplegables, permisos de Oficina y sincronización de todos los campos en Android; no declarar paridad completa ni funcionalidad que no se haya probado.
- **Siguiente prioridad:** confirmar interacción real (abrir subtareas, ocultar marcadas, configurar fecha/hora/recordatorio con panel desde tarjeta y desde editor, completar y recibir cambios instantáneos en teléfono). Funciones Android aún no espejadas: todas las píldoras de captura rápida dentro del texto, eventos Google Calendar, comunicaciones de equipo y ajustes específicos de OS. Registrar incidencias sin romper FCM + WebSocket.

## Nottas Web — categorías, captura rápida y toques (12/11/2026)

- **Publicación vigente:** `https://nottas-web-preview.losrobles.workers.dev/`, Worker estático Cloudflare actualizado el 12/11/2026 (12:33 UTC), sin cambios en Android, API/D1, FCM ni WSS. Fallbacks: `/stable` conserva la web anterior con sesión persistente y sync automático, y `/classic` la básica.
- **Nuevos archivos de frontend (rama `feature/nottas-web-initial`):** `web/nottas-categories.js` renderiza las categorías usando exactamente el contrato Android `categorySymbolHtml()` (`ns-event-*`, emoji, color y punto de respaldo) a partir del mismo snapshot; `web/nottas-schedule.js` adapta `parseQuickSchedule()` a fechas y horas locales, sin polling.
- **Editor y tarjetas:** categoría con menú ilustrado real (no `select` de texto), chips accionables de fecha/hora inicio-fin, recordatorios, categorías, etiquetas, prioridad y estado; botón para abrir el selector nativo (cuando `showPicker` esté disponible); días y horas rápidos; resumen y botón Quitar recordatorios. En tareas **nuevas** escribir `mañana 2p`, `430p`, días de semana o fecha concreta genera sugerencia pulsable «Usar fecha y hora», que completa los campos y limpia el título. Aún no son las mismas píldoras internas de texto de Android.
- **Corrección del check:** los checks de tareas/subtareas/notas realizan `POST /v1/sync`, muestran cambio optimista inmediato, aplican payload aceptado o revierten explícitamente ante conflicto/error; después concilian snapshot. No manipulan FCM/WSS, ni introducen `setInterval`.
- **QA realizado:** parser de fecha/hora evaluado con casos locales; pruebas simuladas de guardado de tarea y subtarea, y restauración del check al rechazar el servidor; sintaxis de 5 JS, sin IDs DOM ni iconos faltantes. El Worker publicado fue leído desde Cloudflare y contiene assets, respaldos, WSS y persistencia. **Falta** prueba navegador real con cuenta y Android, de recordatorios/horarios/clicks/íconos e interacción táctil; no declarar validación end-to-end.
- **Regla de continuidad:** mantener la arquitectura FCM (Web→Android) + WSS Durable Object (Android→Web), sesión recordada y los datos Android originales. Antes de modificar sincronización volver a probar crear/borrar nota/tarea en ambos sentidos sin actualizar manualmente. Detalles en `web/README.md` de la rama web.

## Nottas Web — editor operativo y espacios nativos (10/11/2026)

- **Último cambio en previsualización (NO APK):** `https://nottas-web-preview.losrobles.workers.dev/` incorpora un selector Personal/Oficina propio de Nottas (elimina franja blanca del `select` nativo), tarjetas con casillas accionables y editor funcional con bloques, subtareas, fecha/hora, múltiples recordatorios y estados de reunión. Versión anterior con sincronización y sesión funcionales disponible en `https://nottas-web-preview.losrobles.workers.dev/stable` con recursos propios; cliente primitivo de respaldo adicional en `/classic`.
- **Modelo Android como contrato:** `app/src/main/assets/nottas.html` (bloques `paragraph/heading/subheading/quote/bullet/number/checklist`, estructura `items` recursiva + `subtasks`, `reminders` en minutos, `dueDate/endDate/dueTime/endTime`, `meetingStatus`, `approvalStatus`, `priority`, `recurrence`, `category`, `tags`); compartir esos campos, nunca inventar alternativas. Editor `web/nottas-editor.js` en rama `feature/nottas-web-initial`, interfaz `web/index.html`, vistas `web/nottas-ui.js`, estilo `web/nottas-ui.css`.
- **Funciones implementadas:** editar bloques enriquecidos y checklists sin perder los otros bloques; subtareas anidadas editables con marcar, añadir, borrar y reordenar; checks rápidos desde las tarjetas; programación, recordatorios y categorías; aprobación (agendar propuesta desde rol dueño) y estados de reunión; botón «Agendar» desde día seleccionado del calendario; iconos, etiquetas y prioridades visibles.
- **Sincronización protegida:** mismo `POST /v1/sync`, FCM y WSS, sin polling. `stopRealtime/startRealtime`, `request`, `restoreAccount`, `push` y `remove` comprobados idénticos a baseline con sesión persistente. `refresh` solo lee también entidades `category` del mismo snapshot, sin otra consulta. Backend/API, D1 y Android no cambiaron; no nueva APK.
- **QA estático efectuado:** 3 scripts JavaScript válidos, sin IDs duplicados ni referencias DOM/SVG ausentes, iconos disponibles, Worker estático con CSS/JS/editor y `/stable` inspeccionado en Cloudflare. **QA manual todavía pendiente:** probar en navegador real checklist, subtareas, edición de bloques y agendar; validar creación/eliminación Android ↔ Web y permisos Personal/Oficina después del rediseño. No asumir paridad total de funciones avanzadas Android.
- **Cuidado:** proteger la confirmación bidireccional previa y la sesión persistente. Si se detecta una regresión, probar `/stable`, revisar específicamente los cambios de datos, no revertir FCM/WebSocket. Detalles en `web/README.md` de la rama experimental.

## Nottas Web — sesión vinculada persistente (10 de noviembre de 2026)

- **Problema:** cada recarga borraba `state.token` del navegador y exigía una nueva clave temporal Android, aunque la sesión siguiera válida en el servidor.
- **Solución en producción web:** `feature/nottas-web-initial:web/index.html` conserva el `sessionToken` y el espacio seleccionado, valida la sesión con `/v1/me` al entrar, reconstruye la interfaz y reactiva el mismo WebSocket. **No crea credenciales nuevas ni añade polling.** El primer acceso sí usa «Acceder desde otro teléfono», clave temporal de un solo uso.
- **Preferencia:** `Mantener sesión iniciada en este navegador` marcada por defecto al vincular; accesible en `Ajustes → Datos y respaldo → Sesión web`. Activada utiliza `localStorage` (sobrevive cierre y recargas del navegador); desactivada usa `sessionStorage` (recargas de pestaña). No habilitar persistencia en equipos compartidos.
- **Cierre seguro:** PR #12 fusionado en `main` (commit `d70b9c5a63388a2f652fcf8fac350c34936fa9c2`) añade `POST /v1/auth/logout`, que revoca solo el token del cliente; `redeemAccountKey` identifica `web-*` como plataforma `web`. Sin alterar sesiones Android, FCM ni `/v1/sync`. La web elimina el token del almacenamiento al salir. Si falla la red, conserva el token al restaurar; solo borra por 401.
- **Comprobaciones:** PR #12 CI `42930298365` exitoso; despliegue backend `42930374923` exitoso; API Cloudflare inspeccionada. Web de previsualización actualizada e inspeccionada; `request`, `refresh`, `save`, `push`, `remove`, `stopRealtime` y `startRealtime` idénticos a la versión anterior. Sin timers/polling nuevos y sin APK nueva.
- **Pendiente de prueba humana:** recargar, cerrar/abrir navegador, cambiar «Mantener sesión» y salir; verificar en dispositivos reales la sincronización bidireccional que ya estaba confirmada antes de este cambio. Si se rechaza/revoca la sesión, habrá que vincular de nuevo; eso es intencional.
- **Referencia:** `web/README.md` de `feature/nottas-web-initial`. No revertir FCM/WSS para resolver cuestiones de inicio de sesión.

## Nottas Web — identidad Android adaptada a escritorio (10 de noviembre de 2026)

- **Versión web publicada:** `https://nottas-web-preview.losrobles.workers.dev/`. Se actualizó la capa visual sobre el cliente de sincronización por eventos **ya confirmado**. El cliente anterior permanece como respaldo en `https://nottas-web-preview.losrobles.workers.dev/classic`; no modificar ni sustituir el canal WSS/FCM para cambios estéticos.
- **Fuentes originales:** `DESIGN_SYSTEM.md` 1.3; `app/src/main/assets/design-system.css`, `nottas.html` y `nottas_wordmark.svg`. Logo original copiado a `web/nottas_wordmark.svg` e iconos a `web/nottas-icons.svg` (31 símbolos `ns-*` existentes y trazados nativos de 10 glifos de navegación). No se han inventado colores ni un nuevo sistema de componentes.
- **Frontend en** `feature/nottas-web-initial` (PR #8): `web/index.html`, `web/nottas-ui.css`, `web/nottas-ui.js`, SVGs. Encabezado/wordmark, barra lateral Espacios/Tareas/Notas/Papelera/Ajustes, tarjetas y checks redondos, búsqueda, filtros, modo claro/oscuro local, calendario Día/Semana/Mes/Agenda sobre tareas con fechas, vistas de Equipo y Ajustes con familias de Android, responsive.
- **Límites honestos:** calendario web solo consulta tareas fechadas internas (no integra aún Google Calendar), Equipo presenta espacios y roles (mensajería y llamadas siguen en Android), y en Ajustes solo la apariencia web es editable; las preferencias exclusivamente nativas se describen, no se simulan. El editor web conserva alcance básico previo; no afirmar paridad funcional de todos los formularios Android.
- **Sincronización protegida:** comparación textual de funciones de WebSocket y funciones `request`, `refresh`, `connect`, `openEditor`, `save`, `push`, `remove` con baseline funcional `53093c9`: **sin cambios**. No se introdujeron timers ni polling. Backend Cloudflare Worker y Android no se modificaron, tampoco D1 ni APK.
- **Comprobaciones realizadas:** sintaxis de los JS, unicidad de IDs, referencias DOM y símbolos SVG, existencia de assets y publicación de la web/CSP WSS confirmadas mediante API Cloudflare. **Por verificar:** visual real, interacciones y sincronización bidireccional tras este rediseño en navegador/teléfono; el éxito anterior en dispositivo corresponde a la versión visual precedente.
- **Regla:** los cambios visuales deben usar componentes reales de Android, preservar el flujo de sincronización verificado y tener ruta de retroceso; revisar el detalle en `web/README.md` de la rama experimental.

## Configuración de sincronización confirmada por el usuario — 10 de noviembre de 2026

**ESTADO VIGENTE Y REFERENCIA PARA NO INTRODUCIR REGRESIONES.** Tras instalar el receptor WebSocket, el usuario confirmó expresamente que **la sincronización entre Android y Nottas Web funciona automáticamente en ambos sentidos** («Ahora sí. Perfecto perfectísimo perfectote»). Esto sustituye los estados *pendiente de prueba* que aparecen en las secciones históricas posteriores. La confirmación es una prueba funcional del usuario; no equivale a una batería exhaustiva de dispositivos, desconexiones o permisos.

- **Web → Android:** se guarda por `POST /v1/sync`; el Worker envía `sync` mediante **Firebase Cloud Messaging (FCM)** también a los dispositivos de la cuenta autora. Corrección crucial: `pushWorkspaceSync` NO debe filtrar `user_id<>?` (PR #10).
- **Android → Web:** después de aceptar la escritura, el Worker emite una señal `{"type":"sync"}` **sin contenido de notas/tareas** a los clientes WebSocket autenticados de los miembros activos; el navegador actualiza por la API `/v1/sync?full=1`. Usa `wss://nottas-assistant-api.losrobles.workers.dev/v1/realtime`, con origen restringido a `https://nottas-web-preview.losrobles.workers.dev`.
- **Canal web:** Durable Object SQLite `SyncHub` (binding `SYNC_HUB`, migración `sync-hub-v1`) con hibernación; habitaciones separadas por identidad de usuario, token de sesión en subprotocolo WSS (no en la URL). El navegador se reconecta con backoff y concilia al reconectar, recuperar la pestaña o pulsar «Actualizar». **Sin polling ni consultas periódicas a D1**; las solicitudes se generan por eventos, operaciones o reconexión.
- **Código de referencia:** Worker en `cloudflare/assistant/src/index.js` y `cloudflare/assistant/wrangler.toml` de `main` (PR #11, merge `55af3a4ff17660ba2d5bbbacc7bc72d09ccc1e40`; PR #10 corrige FCM); Web en `feature/nottas-web-initial:web/index.html`, basada en la interfaz `0305339`, con añadido WebSocket (commit `53093c9c3353884c3763775759ca37bd4c3c0819`). El código web desplegado está en el Worker independiente `nottas-web-preview` de Cloudflare. La documentación detallada está en `web/README.md` de esa rama.
- **Pruebas/publicación:** backend CI run `42905553337` y deployment run `42905627037` exitosos; recursos Durable Objects y código web publicado comprobados. La comprobación de uso real **ahora sí está confirmada por el usuario**. La APK Android no se modificó ni hubo una nueva publicación por este cambio (v0.27.117).
- **Regla de regresión:** antes de modificar cualquiera de los dos canales, conservar y probar los cuatro flujos: crear y eliminar nota/tarea desde Android y desde la web, con recepción automática en el otro dispositivo; no sustituir WSS por polling ni excluir al autor de FCM. Mantener los cambios de UI y la sincronización aislados. No dar por confirmadas pruebas más amplias (reconexión, múltiples usuarios, conflicto de edición) que no se han ejecutado.

**Importante:** los relatos de versiones anteriores más abajo —incluido «sin WebSocket», «sin polling» de la base y las regresiones de 8 s/1,5 s— son **históricos, no describen el despliegue vigente**.

## Sincronización por eventos Android → Nottas Web — 10 de noviembre de 2026

- **Problema:** Android sí recibía avisos FCM originados en la web, pero el navegador base carecía de canal de entrada: Android→web no se actualizaba hasta pulsar «Actualizar». No era el mismo receptor ni había simetría.
- **Solución backend:** PR #11 (fusionado a `main`), agrega WebSocket autenticado `/v1/realtime` con subprotocolo de sesión y origen web limitado. Durable Object SQLite `SYNC_HUB` usa hibernación y separa conexiones por usuario. Cada `POST /v1/sync` aceptado envía un aviso **sin contenido** a las sesiones web de los miembros activos, sin cambiar FCM Android ni D1 de notas.
- **Cliente web:** en `feature/nottas-web-initial`, `web/index.html` conserva la base `0305339` y añade exclusivamente conexión/reconexión WSS y recarga del snapshot al recibir el evento o volver a enfocar. **No usa polling periódico**. Web Worker `nottas-web-preview` publicado con CSP que permite WSS.
- **Verificado:** GitHub Actions suite backend run `42905553337` exitosa; despliegue Worker backend run `42905627037` exitoso; recurso Durable Object registrado y Worker backend/web publicados e inspeccionados en Cloudflare. **Por verificar en dos dispositivos:** conexión WebSocket real y creación/eliminación Android→web; asimismo regresión Web→Android. No dar por probada la latencia real solo con despliegues.
- **Costos:** el canal abierto permite hibernación y no realiza consultas D1 temporizadas; hay solicitudes al producirse eventos, reconexiones y operaciones del usuario. No es consumo de cuota cero.
- **Android/APK:** no se modificaron los fuentes Android ni se publicó una APK nueva por este cambio; continúa v0.27.117. No reintroducir las revisiones web con polling de 8 o 1,5 segundos.

## Reparación de FCM Web → Android — 10 de noviembre de 2026

- **Causa comprobada:** la reparación #9 modificó erróneamente `pushWorkspaceReminderPatches` pero `pushWorkspaceSync` seguía consultando miembros con `AND user_id<>?`: excluía al autor de cada cambio. En Personal resultaba **cero destinatarios**, y en Oficina omitía otros dispositivos de la misma cuenta. Algunas tareas podían aparentar funcionar por `sync_task`, pero notas y eliminaciones dependían del refresh Android.
- **Arreglo:** PR #10, commit de fusión `4b9ac6bfaa5f0ed72428336f49a68afbd4d72fea`, elimina **solo en `pushWorkspaceSync`** el filtro que excluía al autor. Se mantiene la misma API, permisos, esquema D1, Android y web.
- **Pruebas:** cuatro tests de regresión para creación y eliminación, Personal/Oficina, más suite preexistente; GitHub Actions run `42903491020` exitoso. Despliegue backend run `42903588121` exitoso; fuente desplegada en Cloudflare inspeccionada y verificada sin la condición de exclusión.
- **Estado de uso:** requiere prueba física del móvil de que `sync` FCM se entrega/procesa y las notas y tareas se crean/borran sin refresco manual. Éxito de CI y envío FCM simulado no prueban latencia real.
- **Cliente web de referencia:** sigue siendo exactamente `0305339`, sin polling y sin cambios de frontend. No reintroducir versiones posteriores por intentar reparar este fallo.

## **Versión base web recuperada — 10 de noviembre de 2026 (vigente)**

- El usuario eligió explícitamente la versión disponible durante la indicación «Acceder desde otro teléfono», no la revisión posterior `46429cac`. Se restauró el contenido **exacto** de `web/index.html` de `0305339bdee26ea3a53955aa3e600b4e14f7c32e` (blob `c45d98d9445bf7af01359c6ee7e5d357c4dcf09c`) en `feature/nottas-web-initial`; commit de reversión `20d024c261a5acab88235ffe29894348c0cc85db`.
- Cloudflare confirmó el redespliegue del Worker independiente `nottas-web-preview`. Esta versión **NO tiene polling automático** ni push en navegador: solo sincroniza al vincular, pulsar Actualizar y tras escribir. Sesión web solo en memoria; volver a vincular tras recargar.
- Se recuperó la web anterior a añadidos de edición, navegación de espacios y polling. El backend actualmente publicado (PR #9) permanece intacto: la restauración **no retrocedió todo el sistema**. Android v0.27.117 y datos sin cambios.
- **Prioridad:** probar en dispositivo real creación/eliminación de notas y tareas Web↔Android; verificar registros FCM, entrega, actualizaciones y permisos. No implementar nuevas funciones o polling hasta confirmar la referencia de comportamiento. Diferenciar la versión del código web de la versión backend/FCM.
- Para detalles exactos consultar `web/README.md` en `feature/nottas-web-initial`. Los apartados de abajo sobre 8 s/1,5 s corresponden a **versiones históricas**, NO al despliegue vigente.

## Nottas Web y sincronización — 10 de noviembre de 2026

**Reversión correctiva (10-11-2026):** a petición del usuario, se restauró en `feature/nottas-web-initial` el archivo `web/index.html` de commit `46429cac` (previo al cambio de sondeo de 1,5 s y aplicación optimista). Worker `nottas-web-preview` publicado de nuevo con éxito. El usuario observó que creación y borrado web→Android dejaron de recibir actualización automáticamente después del cambio posterior; el retroceso busca recuperar ese comportamiento probado, pero la recepción en móvil aún requiere nueva prueba. Android/APK y backend no cambiaron en esta reversión. La web vuelve a sondeo de 8 s, no push. Investigar FCM y la entrega de eliminaciones sin tocar producción antes de pruebas.



- **Revisión de latencia web (10-11-2026):** en rama `feature/nottas-web-initial`, `web/index.html` hace consultas incrementales cada 1,5 s cuando la pestaña está visible (antes 8 s), reconcilia con snapshot periódico y aplica inmediatamente la confirmación del servidor tras crear/eliminar desde la web. Protege contra respuestas antiguas que pudieran sobrescribir una escritura reciente. El Worker `nottas-web-preview` se actualizó mediante API Cloudflare; sintaxis JavaScript validada. El navegador todavía no recibe FCM/Web Push ni tiene un canal SSE/WebSocket. Se requiere prueba de usuario con notas y tareas Android↔web, especialmente las escrituras Android que tardaban 6-8 s y una nota web que tardó 20 s o no desaparecía sin refresco.


- La versión experimental web se desarrolla en `feature/nottas-web-initial` (PR #8, todavía en borrador). Se publicó una previsualización separada en `https://nottas-web-preview.losrobles.workers.dev/` con navegación Personal/Oficina, tarjetas, listas/casillas de nota, subtareas de tarea, edición, fecha/hora, búsqueda y sincronización incremental automática (8 s cuando está visible, snapshot completo periódico).
- La web vincula la cuenta mediante clave temporal desde Android; la sesión se conserva en `sessionStorage` de la pestaña. No se modifican datos Android al actualizar la interfaz web.
- **Backend publicado:** PR #9 fusionado a `main`, GitHub Actions `deploy-worker` finalizó correctamente (run 42862252735); ahora los cambios emiten FCM `sync` también a otros dispositivos del mismo usuario, incluidos espacios Personal. No se cambió el esquema D1.
- **Sin validar en dispositivos:** la recepción efectiva de FCM en Android, creación web→Android, eliminar y restaurar, conflictos de edición, conservación de bloques enriquecidos, permisos de Oficina y comportamiento de Nottas Web en navegador real. No afirmar que la sincronización está verificada por el éxito de CI.
- **Android:** sigue v0.27.117 (versionCode 198); no hay APK nueva para Obtainium por estos cambios web/backend.

## Punto de reanudación

- **Repositorio/rama:** `barccelo/nottas` · `main`.
- **Versión del código Android:** `0.27.117` (`versionCode 198`), confirmada en Gradle y GitHub Actions.
- **Publicación:** APK `Nottas-v0.27.117.apk` firmada y publicada en [GitHub Releases](https://github.com/barccelo/nottas/releases/tag/v0.27.117) el 5 de noviembre de 2026. La instalación mediante Obtainium y el funcionamiento Android siguen pendientes de prueba física.
- **Última entrega funcional documentada:** subtareas inicialmente contraídas con tarjeta-resumen; orden «Añadir subtarea» antes de «Elementos marcados»; indicador activo en herramientas de formato; corrección del flujo Diferida → Propuesta/Agendada y solicitud de nueva fecha; actualización de alarmas nativas mediante FCM `sync_task`.
- **Backend:** `ESTADO.md` indica que el Worker de Cloudflare fue actualizado para enviar `sync_task`; el funcionamiento extremo a extremo entre dispositivos continúa **por verificar**.
- **Situación:** v0.27.115, v0.27.116 y v0.27.117 publicadas con APK firmada en Releases. Continúan pendientes las pruebas reales en Android y Obtainium.

## Última intervención — v0.27.117 (5 de noviembre)

- Correcciones en `app/src/main/assets/nottas.html`: tarjeta de subtareas permanente con toggle bidireccional; cambio de inicio/fin sin cierre por toque externo; selección de rueda inmediata y edición central consistente con el valor guardado.
- **Publicado:** v0.27.117 con APK firmada verificada en Releases. **Pendiente:** probar tarjetas y cambios de hora con teclado abierto en Android y comprobar actualización en Obtainium. No hay cambios de backend ni datos.
- El trabajo previo de diferidas/FCM y la validación en dos dispositivos sigue abierto.

## Intervención anterior — v0.27.116 (5 de noviembre)

- Corrección de tarjeta duplicada de subtareas (conservar el resumen de Design System), scroll de selectores de fecha/hora anclado al inicio, notas con título sin teclado automático e icono de actualización unificado.
- Cambios de interfaz guardados en `app/src/main/assets/nottas.html`. No se han modificado datos ni servicios.
- **Siguiente paso:** validar visualmente la APK v0.27.116 en Android y su actualización por Obtainium; continuar pruebas director–asistente/FCM pendientes. La publicación confirmada no acredita pruebas físicas.

## Siguiente trabajo prioritario

1. **Diferidas / director-asistente:** en dos móviles probar diferir → fecha → hora, reagendar, reproponer, solicitar nueva fecha y confirmar; revisar estados, bandejas y avisos sin bloqueos.
2. **FCM / alarmas:** con el director en segundo plano o pantalla apagada, verificar propuesta → agendada, edición/cancelación remota, orden de mensajes, reconexión, reinicio y permisos.
3. **Editor:** validar subtareas colapsadas, posición estable de la descripción, elementos marcados, orden de controles e indicadores de formato con teclado físico y virtual.
4. **Entrega Android:** comprobar resultado de GitHub Actions, firma, Release y actualización por Obtainium conservando los datos; no dar por publicada una versión solo por cambiar Gradle.
5. **Regresiones visuales:** revisar modos claro/oscuro, calendario, selectores, navegación y recordatorios, respetando `DESIGN_SYSTEM.md`.

El desglose detallado y los pendientes históricos están en `PENDIENTES.md`. No interpretarlos todos como errores activos: varios son **pruebas por verificar** de versiones anteriores.

## Decisiones estables

- Nottas es **Android local-first**, con notas, tareas, calendario, recordatorios nativos y colaboración optativa mediante espacios compartidos. Evitar cambios que comprometan datos, sincronización, alarmas o funcionamiento sin red.
- Identidad **«Apple-like»** significa pulida, limpia, orgánica y coherente; **no** copiar literalmente iOS. Mantener los componentes, tokens y reglas editoriales del Design System existente.
- Preservar la marca acordada: icono principal de la N, símbolo monocromático de las dos T para notificaciones, wordmark discreto y checks circulares. No sustituir recursos sin petición expresa.
- Distinguir siempre **solicitado**, **implementado**, **verificado en Android** y **publicado para Obtainium**. Nunca convertir automáticamente uno de esos estados en otro.

## Qué consultar y para qué

| Archivo | Función |
| --- | --- |
| `CONTINUIDAD.md` | **Leer primero.** Estado compacto y siguiente paso. |
| `ESTADO.md` | Estado técnico y cambios recientes; consultar encabezado y secciones relevantes, no necesariamente todo el histórico. |
| `PENDIENTES.md` | Checklist activo, validaciones y propuestas; priorizar el bloque de la versión actual. |
| `CHANGELOG.md` | Historial de cambios implementados por versión; no equivale a publicación confirmada. |
| `DESIGN_SYSTEM.md` | Reglas visuales, tokens y componentes para trabajo de interfaz. |
| `README.md` | Acceso general, instalación y firma. |

## Protocolo para cada nuevo chat

1. Con acceso a GitHub, **leer primero este archivo** y contrastar las cabeceras recientes de `ESTADO.md`, `PENDIENTES.md` y `CHANGELOG.md`. Abrir `DESIGN_SYSTEM.md` si el trabajo es visual. Si no hay conexión, pedir acceso en vez de inventar el estado.
2. Revisar los **archivos de código implicados** y la versión de Gradle antes de editar. La documentación puede estar desactualizada.
3. Trabajar por cambios focalizados; evitar pegar archivos completos, logs extensos o historial repetido en el chat. Informar resultados y diferencias concretas.
4. Tras implementar, registrar qué se cambió, qué se comprobó y qué falta comprobar. Para cambios de aplicación: mantener `ESTADO.md`, `PENDIENTES.md` y `CHANGELOG.md` al día; comprobar firma y Release antes de anunciar Obtainium.
5. **Actualizar este archivo al finalizar cada intervención relevante**, manteniéndolo breve: versión, último cambio, bloqueos, pruebas y siguiente acción. Tras una actualización documental sin código, no inventar una nueva versión.
6. Si los documentos se contradicen, priorizar código y evidencias de compilación/publicación, señalar la discrepancia y corregirla. Nunca eliminar pendientes solo por figurar «corregidos» sin verificación.

**Para reanudar:** basta indicar «Continuemos Nottas» y conectar el repositorio; este documento es la ficha de entrada prevista, aunque su consulta requiere acceso a GitHub en la conversación.
