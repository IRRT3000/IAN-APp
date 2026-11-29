# Spec 117: resumen del día (hablado) y plan de repaso en Estudio

Esta spec cubre la idea 2 de `ideas-nuevas.md`: el resumen hablado que pidió el perfil de accesibilidad. También incluye el «plan de repaso» de Estudio de la respuesta 2 del grill-me (ian, 2026-11-29 18:43 UTC). La Siguiente acción del día ya existe (specs 088 y 111) y el resumen semanal está en la 116. Esta spec reutiliza `BotonIA` y `useClaveIA` de la 115.

## Requisitos
- **RF-1. Resumen del día local.** En Inicio hay un botón «Resumen del día». Abre una hoja (`ModalAccesible`) con una o dos frases armadas en el teléfono a partir de los datos de hoy, por ejemplo: «Hoy: 1 entreno, 1.240 de 2.080 kcal, 1,5 de 2 L de agua, 7 h de sueño y 30 min de estudio». Solo incluye las áreas con meta o con dato y usa `plural`/`conNumero` y `formatearDecimal`. Si no hay nada registrado, dice «Hoy aún no hay registros».
- **RF-2. Leerlo en voz alta.** La hoja tiene un botón «Leer en voz alta» que usa `expo-speech` (se instala con `npx expo install expo-speech`) en español (`es-ES`, o `es-MX` si el sistema lo tiene), con «Detener». En la web usa `speechSynthesis` si existe y, si no, el botón no aparece. Además, al abrirse, la hoja anuncia el texto con `anunciar` para el lector de pantalla, aunque la voz esté apagada.
- **RF-3. Resumen con IA.** Debajo, un `BotonIA` «Resumen con IA» manda a Gemini los mismos datos agregados del día, sin texto libre del usuario, y pide `{ resumen ≤ 280, animo ≤ 120 }` en JSON con esquema. Sin clave se ve desactivado (Spec 115). La respuesta se guarda por día y también se puede leer en voz alta.
- **RF-4. Plan de repaso en Estudio.** En Estudio, un `BotonIA` «Plan de repaso» usa las sesiones de los últimos 14 días: materia, tema, minutos y comprensión (sin los apuntes completos, que solo viajan si el usuario ya usa el análisis del día con apuntes). Pide `{ items: [{ materia, tema, cuando: 'hoy'|'mañana'|'esta semana', motivo ≤ 100 }] ≤ 5 }`. La regla de la respuesta: «da prioridad a los temas con comprensión baja o que hace más días que no se repasan». Sin sesiones, el botón no aparece. El plan se guarda por día. El validador exige que la materia y el tema estén entre los enviados.

## Criterios de aceptación
- **CA-1.** Con 1 entreno, 1240/2080 kcal, 1500 ml de agua (meta de 2000), 7 h de sueño y 30 min de estudio, la hoja dice ese texto exacto. Sin datos, dice «Hoy aún no hay registros».
- **CA-2.** «Leer en voz alta» llama a `Speech.speak` con el texto y `language` en español, y «Detener» llama a `Speech.stop` (mock). Al cerrar la hoja también se detiene. En la web, sin `speechSynthesis`, el botón no está.
- **CA-3.** Con una clave y Gemini simulados, «Resumen con IA» muestra el texto y lo guarda. Sin clave, el botón está desactivado y hay 0 llamadas. Una respuesta inválida da error y no se guarda.
- **CA-4.** El plan de repaso muestra los temas que devuelve la IA, siempre que la materia y el tema estén entre los enviados. Uno inventado se descarta. Sin sesiones en 14 días, el botón no aparece.
- **CA-5.** Gate en verde. En Chromium a 390 px, la hoja se abre, recibe el foco en el título y se cierra con Escape. El video dura 30 s o menos.
