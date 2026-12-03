# Editor de Nottas — modelo y pruebas de regresión

## Comparación funcional

El objetivo es una escritura continua similar a Google Keep: una superficie editable para notas y descripciones, selección manual con tiradores de Android, formato por selección, Enter para salto, Retroceso para unir y listas continuables. Keep también tiene un tipo de nota con checkboxes independientes, reordenables e indentables; estas no implican que su editor de texto sea internamente un único nodo HTML.

Documentación oficial:
- Google Keep: https://support.google.com/keep/answer/2888246?co=GENIE.Platform%3DAndroid&hl=en-gb
- Google Keep, checklists independientes: https://support.google.com/keep/answer/6395451?co=GENIE.Platform%3DAndroid
- Google Docs Android, selección ampliable y listas: https://support.google.com/docs/answer/3300615?co=GENIE.Platform%3DAndroid
- Samsung Notes, modo texto y viñetas/numeración: https://www.samsung.com/us/support/answer/ANS10001469/

Publicación de la implementación: Android 0.27.142, versionCode 223, Actions 47202424107 completed/success, Release v0.27.142 firmado. Validación táctil en teléfono físico pendiente.

## Fuente de verdad e invariantes

1. El cuerpo de nota y la descripción de tarea/evento usan `#noteBlocksEditor` y `#taskBlocksEditor` respectivamente: cada uno tiene un solo `contenteditable`. El modelo persistente `blocks` contiene ID, tipo, HTML inline, marca de completado y descendientes.
2. `renderContentBlocks` queda reservado a apertura, Undo/Redo o cambios explícitos de estructura. **Nunca** invocarlo durante el manejo normal de teclado en `structuralDocumentKey`, `autoDocumentListMarker` o `replaceDocumentSelection`.
3. La modificación durante composición Gboard es mínima: editar nodos presentes, actualizar su bloque asociado y restaurar el rango local si se insertó/retiró un renglón. La selección nativa es la única herramienta para seleccionar todo o varios párrafos.
4. HTML pegado con `div`, `p`, `li` o elementos de encabezado se convierte a HTML inline con `br` para almacenar mediante `editableInlineHtml`; no reconstruir el DOM visible durante un evento `input`.
5. Preservar párrafos intermedios vacíos, tipos de lista y retrocompatibilidad sin migrar destructivamente notas, tareas ni mensajes. La conversión a texto simple sirve para búsqueda/resumen, no debe sobrescribir el documento rico.
6. Los títulos siguen en una sola línea, y cada subtarea o casilla es una unidad marcable, igual que el tipo checklist de Keep. Los campos de mensajes/compartir y captura rápida mantienen su edición de texto propia.

## Pruebas necesarias en Android físico y Web

| Escenario | Resultado esperado |
|---|---|
| Nota vacía, tocar debajo del título | El cursor empieza o continúa al final del cuerpo; no escribe fuera del modelo |
| Escribir `Hola.`, Enter, `Otra frase`, Retroceso en inicio | La segunda línea se une con la primera, sin salto al principio ni espacio fantasma |
| Primera línea vacía y Retroceso | No desaparece el cuerpo editable ni salta al título |
| Escribir `1.` + Enter o `1. ` | Aparece la primera numeración, sin un elemento extra vacío |
| Numeración: texto + Enter varias veces | Continúa 1, 2, 3; sobre lista vacía, Enter vuelve a párrafo normal |
| `- `, `* ` o `[] ` | Viñeta o casilla, sin alterar párrafos adyacentes |
| Arrastrar tiradores entre 3 párrafos | Selección nativa continua; copiar/cortar/pegar y formatear respetan el texto |
| Pegar varias líneas con negrita y enlaces | Se preservan líneas y marcas permitidas al cerrar/reabrir |
| Enter durante composición Gboard | No cierra el teclado, no pierde texto y no reposiciona el cursor al inicio |
| Undo / Redo de varios Enter y Retroceso | Reproduce estados del documento sin pérdida de contenido |
| Nota antigua con subniveles/casillas | La jerarquía se muestra y se conserva al editar/guardar |
| Tarea y evento con descripción | Mismos controles y comportamiento que una nota; no cambia calendario/recordatorios |
| App reiniciada / Web sincronizada | Texto, numeración y saltos se conservan; no duplica bloques ni mueve el cursor al escribir |

Las pruebas físicas se registran como pendientes hasta verificarse realmente en dispositivo; validación JavaScript y firma APK no equivalen a UX verificada.
