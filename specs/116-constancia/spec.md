# Spec 116: constancia sin rachas

Esta spec cubre la idea 9 de `ideas-nuevas.md`, que ian aprobó en el grill-me del 2026-11-29 a las 18:43 UTC. Las rachas ya no existen (Spec 099) y la meta de la semana ya no pasa de «cumplida» (Spec 111).

Ya existen y se reutilizan:
- `hayActividad` y `diasSinActividad` (`utils/actividadDias.js`);
- la regla `regreso` de Siguiente acción, que salta tras 3 días sin actividad;
- `textoSemana`;
- `BotonIA` y `useClaveIA`, de la Spec 115.

## Requisitos
- **RF-1. Ventana móvil.** En la tarjeta «Esta semana» de Inicio aparece la línea «Activo 9 de los últimos 14 días». Un día cuenta si `hayActividad` lo da por bueno. Con menos de 14 días de historial se dice «Activo 3 de 5 días desde que empezaste». La línea nunca muestra «0 de 14»: con 0 días no se muestra. En Entrenos, la fila de la semana añade «Entrenaste 6 de los últimos 14 días», con el mismo criterio pero solo para fuerza y cardio.
- **RF-2. «Bienvenido de vuelta».** Cuando salta la regla `regreso`, Inicio muestra además una tarjeta corta con lo ya conseguido. Toma hasta 2 datos de esta lista, en este orden, y salen solo los que existan:
  1. «Llevas N días registrados en total».
  2. «Tu último récord: <ejercicio> <peso>».
  3. «Has bajado o subido X kg desde que empezaste», con la tendencia de la Spec 081 y solo si el cambio va en la dirección del objetivo.
  4. «N h de estudio este mes».

  Nunca muestra un cero ni un reproche. Se cierra con «Gracias» y no vuelve a salir hasta el siguiente regreso.
- **RF-3. Revisión semanal ligera.** El primer día que se abre la app en una semana nueva (que empieza el lunes, igual que el resto de la app), Inicio muestra la tarjeta «Tu semana pasada». Lleva 2 o 3 datos de la semana anterior (los días activos de 7, la media de kcal frente a la meta si hubo comidas, el cambio de la tendencia de peso si hay 2 pesos o más, y los minutos de estudio) y una sugerencia local de una línea, sin regaños. Tiene «Saltar», y saltarla la oculta hasta la semana siguiente. Incluye un `BotonIA`, «Explicar mi semana con IA», que pide a Gemini un JSON `{ explicacion ≤ 300, sugerencia ≤ 140 }` con esos mismos datos. Sin clave, el botón se ve desactivado (Spec 115). La respuesta se guarda por semana.
- **RF-4. Lenguaje.** Todas las frases usan `plural` y `conNumero` (Spec 111) y fechas locales.

## Criterios de aceptación
- **CA-1.** Con 9 días activos en los últimos 14, la línea dice «Activo 9 de los últimos 14 días». Con 5 días de historial y 3 activos, dice «Activo 3 de 5 días desde que empezaste». Con 0, no aparece. Entrenos cuenta solo los días con entreno.
- **CA-2.** Tras 4 días sin actividad, la tarjeta de regreso muestra al menos un logro real y ningún 0. Al tocar «Gracias», desaparece. Si un usuario nuevo no tiene ningún logro, la tarjeta no sale y queda solo la Siguiente acción.
- **CA-3.** El lunes la tarjeta semanal aparece con los datos de la semana anterior. «Saltar» la oculta y se mantiene oculta tras reiniciar la app. La semana siguiente vuelve a salir. Si la semana pasada no tuvo actividad, la tarjeta no sale.
- **CA-4.** Con clave y Gemini simulado, «Explicar mi semana» muestra la explicación, que se guarda para esa semana. Sin clave, el botón aparece desactivado y hay 0 llamadas. Una respuesta que no cumple el esquema muestra un error y no se guarda.
- **CA-5.** Gate en verde. Se comprueba en Chromium a 390 px y a 320 px con «Más grande», con el reloj de Playwright puesto en lunes.
