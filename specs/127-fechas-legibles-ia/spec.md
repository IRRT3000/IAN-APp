# Spec 127 — Fechas legibles en los textos de la IA

## Problema
En el «Análisis de la sesión» la IA a veces escribe fechas en formato técnico, por ejemplo «Subiste de peso respecto al 2026-11-29». Pasa porque el prompt le entrega las fechas como `AAAA-MM-DD` y el modelo las copia. Lo mismo puede ocurrir en «Explicar mi progreso» (puntos con fecha) y en el resumen del día (`HOY (AAAA-MM-DD)`). Lo detectó Ian al preparar el primer slideshow de marketing.

## Objetivo
Que ningún texto de esas tres funciones de IA muestre una fecha `AAAA-MM-DD`; si aparece una fecha, se lee como «el domingo 29 de noviembre».

## Criterios de aceptación
- **CA-1:** `construirPromptAnalisisSesion`, `construirPromptExplicacionProgreso` y `construirPromptResumenDia` ya no contienen ninguna fecha `AAAA-MM-DD`; en su lugar va la fecha legible (día de la semana + día + mes, sin año), y cada prompt incluye la regla de no escribir fechas en formato `AAAA-MM-DD`.
- **CA-2:** Red de seguridad: al normalizar la respuesta de esas tres funciones, cualquier fecha `AAAA-MM-DD` válida que el modelo devuelva se reemplaza por la fecha legible (p. ej. «2026-11-29» → «domingo 29 de noviembre»). Una cadena que parezca fecha pero no sea válida (p. ej. «2026-13-45») se deja igual.
- **CA-3:** El formateo usa fecha local (`parsearFechaLocal`), sin `toISOString()` ni `new Date("AAAA-MM-DD")`.
- **CA-4:** Las firmas/claves de caché que usan la fecha técnica (`claveAnalisisSesion`, firmas de explicación) no cambian; los análisis ya guardados siguen siendo válidos.
- **CA-5:** Tests nuevos en `__tests__/spec127FechasIA.test.js` cubren CA-1 y CA-2, y la suite completa (`npm test`) pasa.

## Fuera de alcance
Los prompts de `services/gemini.js` (físico, estudio, nutrición): se revisan en otra spec si aparece el mismo problema.
