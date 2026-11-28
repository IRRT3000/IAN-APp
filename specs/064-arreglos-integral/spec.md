# Spec 064: Arreglos de la revisión integral de la ronda 3

> Redactada por Claude Code el 2026-11-28. La revisión integral de las Specs 049–063 salió CODIGO_APROBADO y dejó tres hallazgos MENOR. Esta spec los corrige.

## 1. Problema
- **Respaldo.** Si una sola entrada del mapa de agua (Spec 063) o del de notas (Spec 062) está dañada, el respaldo deja fuera el mapa entero. Al restaurarlo, esa clave se borra como sobrante y se pierden los días o las notas que estaban bien. La app, en cambio, al leer descarta solo la entrada mala.
- **Franjas de Entrenos.** «¡Meta de la semana cumplida!» y «¡Nuevo récord en …!» siguen visibles aunque se elija en la tira un día de otra semana, o un día distinto al del récord.
- **`App.js`.** `sincronizarDatos()` se llama sin `.catch`, así que un fallo inesperado quedaría como un rechazo sin manejar.

## 2. Requerimientos Funcionales
- **RF-1.** En `construirRespaldo`, cuando el valor de agua o de notas no pasa el validador estricto, se sanea: se quedan solo las entradas válidas (`esEntradaAguaValida` y `esNotaEjercicioValida`) y se exporta ese mapa si no queda vacío. Las demás claves se tratan como ahora.
- **RF-2.**
  - La franja de la meta semanal solo se ve si el día elegido es de la semana actual (`fechaSeleccionada >= semana.dias[0].fecha`).
  - La franja del récord guarda la `fecha` del registro y solo se ve si `fechaSeleccionada` es esa fecha.
  - El estado no se borra: al volver al día correcto, la franja sigue ahí.
- **RF-3.** `sincronizarDatos().catch(...)` registra el error en consola. El `finally` de la Spec 054 no cambia.

## 3. Fuera de alcance
Cambiar el formato del respaldo o el validador estricto que se usa al restaurar.

## 4. Criterios de Aceptación
- **CA-1:** Test de respaldo: con agua `{ '2026-11-27': 500, 'mala': 3 }` y notas con una entrada inválida, el respaldo incluye solo las entradas válidas y pasa la validación al restaurar.
- **CA-2:** Test de UI. Tras celebrar la meta y un récord hoy:
  - al elegir un día de la semana anterior desaparecen las dos franjas;
  - al elegir otro día de esta semana sigue la de la meta, pero no la del récord;
  - al volver a hoy se ven las dos.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador: comprobación rápida de Entrenos (sin datos de prueba).
