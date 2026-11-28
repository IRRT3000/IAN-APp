# Spec 060: Jerga que queda fuera de Configuración

> Redactada por Claude Code el 2026-11-28, como extra de la ronda 3. Sigue a la Spec 058. Es una auditoría con grep de los textos visibles en `src/components`.

## 1. Problema
Aún quedan textos técnicos o en inglés en pantallas que se usan a diario:
- Live Mode: el badge superior dice «LIVE MODE» (inglés).
- Análisis de comida por foto: «Iniciando análisis multimodal con Gemini Vision...» y «MACRONUTRIENTES ESTIMADOS (EDITABLES)».
- Físico: el botón de la cabecera se anuncia como «Editar perfil biométrico».
- Progreso de un ejercicio: «1RM estimado» aparece sin explicar qué es. Es un término de gimnasio que muchos no conocen.

## 2. Requerimientos Funcionales
- **RF-1.** El badge de Live Mode pasa de «LIVE MODE» a «EN CURSO». «EDITANDO» se mantiene.
- **RF-2.** En el análisis de comida, el texto de progreso pasa a «Analizando la foto con Gemini…». El título de la sección pasa a «MACROS ESTIMADOS (PUEDES CORREGIRLOS)».
- **RF-3.** En Físico, la etiqueta del botón de la cabecera pasa a «Editar perfil».
- **RF-4.** En el progreso de un ejercicio, la nota al pie del 1RM pasa a «1RM: el peso que podrías levantar una sola vez, estimado con tus series (hasta 12 repeticiones).» (cambio tras la revisión del plan: se reescribe la nota que ya había, no se añade otra línea). Las etiquetas «1RM estimado» no cambian; los tests las usan y el término es el estándar.

## 3. Fuera de alcance
- El texto que genera Gemini en «Nota de la IA».
- Los comentarios y los prompts.
- «IA», «kcal» y «macros», que son de uso común en español.

## 4. Criterios de Aceptación
- **CA-1:** Tests:
  - Live Mode muestra «EN CURSO» y no «LIVE MODE».
  - El botón de Físico se llama «Editar perfil».
  - El progreso de un ejercicio con historial muestra la línea de ayuda del 1RM.
- **CA-2:** Grep: en `src/components` no quedan «LIVE MODE», «multimodal», «Gemini Vision», «MACRONUTRIENTES» ni «biométrico» en texto visible.
- **CA-3:** `npm run gate` en verde. Los snapshots que cambien se justifican.
- **CA-4:** En el emulador, Live Mode y Físico se ven correctamente. Captura en `specs/037-rediseno-ui/capturas/fase22/`. El análisis por foto no se puede probar porque el emulador no tiene clave; se cubre con el test.
