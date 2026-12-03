# Spec 256: los textos de la IA son fieles a los datos y a los ajustes

## Por qué
Ronda de testers del 2026-12-02 (Lupita, Andrés, Mariana):
- El resumen del día y «Explicar mi semana» hablan de estudio («quedó pendiente el estudio») aunque el área está apagada.
- El resumen del día escribe los números con letra («mil setecientos cincuenta y una calorías»): cuesta leerlo.
- «Explicar mi progreso» dice «levantaste 104,5 kg» cuando ese es el 1RM estimado; levantó 82,5 kg.
- El análisis de sesión dijo «3 series con 180 kg» cuando la primera fue con 160.
- «Explicar mi semana» no dice nada de los entrenos.
- Textos sin tildes («sesion», «ultima», «maiz») y pesos con punto («74.9 kg»).

## Qué cambia
- Regla común de ortografía para todos los prompts: tildes correctas y decimales con coma.
- Resumen del día: solo nombra las áreas activas y escribe los números con cifras (también se leen bien en voz alta).
- «Explicar mi semana»: solo nombra las áreas activas y recibe los días con entreno.
- «Explicar mi progreso»: con la métrica 1RM estimado, el prompt explica que es un cálculo y que nunca diga «levantaste» esa cifra.
- Análisis de sesión: regla de citar el peso de cada serie tal cual, sin generalizar.

## Criterios de aceptación
- CA-1: `REGLA_ORTOGRAFIA` en `utils/textoIA.js` («Escribe en español correcto, con todas sus tildes, y los decimales con coma: 74,5 kg.») aparece en los prompts de comida (foto y texto), físico, comparación, estudio del día, plan de repaso, consejo, sesión, semana, resumen del día y progreso.
- CA-2: `construirContextoResumenDia` conserva qué áreas están activas; el prompt omite las líneas de las áreas apagadas (entreno, comida, agua, sueño, ánimo, estudio) y dice «Habla solo de estas áreas». Sin dato de áreas, todas como hoy.
- CA-3: el prompt del resumen del día incluye `REGLA_NUMEROS_CON_CIFRAS` y ya no pide frases «para leer en voz alta».
- CA-4: `construirContextoSemana` recibe las áreas activas y los días con entreno de la semana; el prompt omite las áreas apagadas y añade «- Días con entreno: N de 7» cuando el entreno está activo.
- CA-5: con `metrica: 'mejor1RM'`, el prompt de progreso dice que el valor es un 1RM estimado (un cálculo a partir de peso y repeticiones, no un peso levantado) y prohíbe decir que lo levantó.
- CA-6: el prompt de análisis de sesión pide citar el peso de cada serie tal como está y no decir que todas fueron con el mismo peso si no es así.
- CA-7: los tests existentes siguen en verde.
