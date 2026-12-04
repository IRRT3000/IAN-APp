# Spec 318: Entrenos, repetir el último entreno desde el vacío

## Por qué
En la comparación a ciegas del 2026-12-04, Entrenos fue la pestaña donde más testers vieron espacio vacío. Hoy, quien ya entrenaba ve «Aún no hay ejercicios hoy» con «Elegir una rutina», que repite el atajo de arriba. Arte y UX proponen ofrecer el último entreno real con un solo botón «Repetir». Ian aprobó el 2026-12-04.

## Criterios
- CA-1: Hoy, sin ejercicios, si hay al menos un día anterior con ejercicios de fuerza, el estado vacío dice «Tu último entreno fue el {fecha}: {n} ejercicios.» (singular «1 ejercicio»), con la fecha de `etiquetaFechaConAnioSiOtro(…, { conDiaSemana: true })`, y un único botón «Repetir ese entreno» con icono `rotate-ccw`.
- CA-2: «Repetir ese entreno» arranca el modo en vivo con una rutina hecha de los ejercicios de fuerza de ese día (`rutinaDesdeRegistros`), por el mismo camino que «Empezar» una rutina (`empezarRutina`), con nombre «Entreno del {fecha corta}» de 40 caracteres o menos. No guarda una rutina nueva.
- CA-3: Sin días anteriores con fuerza (solo cardio o nada), el vacío queda como hoy: «Ver planes en casa» para quien no entrenaba antes y «Elegir una rutina» para el resto (Specs 179, 204, 302 CA-8).
- CA-4: Días pasados sin cambios. Sin filas fantasma ni vista previa (Spec 304 CA-1): solo frase y botón de `EstadoVacio`.
- CA-5: El dato se calcula de `entrenamientos` en memoria; al restaurar un respaldo se recalcula solo (Spec 307 CA-5).
- CA-6: Test nuevo `__tests__/spec318EntrenosRepetirUltimo.test.js` cubre CA-1 a CA-4; la función que busca el último día con fuerza es pura y está probada.
