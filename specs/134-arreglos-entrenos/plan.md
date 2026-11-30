# Plan — Spec 134

1. **E1 (`LiveModeModal.jsx`).** Al crear la fila en `agregarSerie`, marcarla con `copiaAuto: true` (solo en
   pantalla, como `hecha`). Al editarla (`actualizarCampoSerie`, `marcarHecha`, cambiar tipo o RPE, ajustes ±) se
   quita la marca. Comprobar que `prepararSeriesParaGuardar` y el borrador descartan la clave, igual que hacen con
   `hecha`. En `terminarSesion`, antes de validar: si hay más de una fila y la última tiene `copiaAuto`, se pregunta
   con `mostrarAlerta` (el `DialogoApp` de la Spec 096) con «Cancelar», «Guardar sin ella» y «Guardar N series», y se
   sigue según la respuesta. Las filas preparadas por rutina o plan nunca llevan `copiaAuto`.
2. **E2 (`LiveModeModal.jsx`).** En `terminarSesion`, antes de `prepararSeriesParaGuardar`, si hay `itemRutina`, se
   rellenan las filas con peso y sin reps con `valorAnterior(i, 'repeticiones')` cuando no es null.
3. **E3 (`EntrenamientosView.jsx` `empezarPlanCero` y `ModalRutinas.jsx` ~214).** Leer las áreas
   (`cargarAreas`/`useAreasActivas`, lo que ya exista); si falta 'entreno', `guardarAreas(sanearAreas([...areas,
   'entreno']))` y avisar.
4. **E4 (`utils/planCero.js` `lineasProgresion`, `HojaComoVaPlan.jsx`, `TarjetaPlanCero.jsx`).** Pasar el plan a
   `lineasProgresion` y añadir la fila de caminata.
5. **E5 (`TarjetaPlanActivo.jsx`).** Rama `resumen.hechaHoy`.
6. **Pruebas** nuevas en `__tests__/spec134ArreglosEntrenos.test.js`. Correr los tests relacionados (los que nombra
   el análisis: `spec120SeriesRapidas`, `rutinaLiveMode`, `liveModeArreglos`, `validacionSeries`, `spec108Errores`,
   `spec123*`, `spec125*`).

## Ajustes tras la revisión del plan (sonnet, PLAN_APROBADO)

### E1
- El aviso se decide después de `preparadas.ok` y antes de tomar `guardandoRef`, con el mismo patrón que el
  diálogo `motivoValorRaro`: se toma el candado antes del diálogo y se suelta al cancelar o con Escape.
- Se evalúan las copias sin tocar que quedan al final, consecutivas (k ≥ 1), y solo si queda al menos una serie
  útil sin ellas. N y los valores salen de lo preparado; las filas vacías no cuentan.
- Textos:
  - una copia: «¿Guardar la serie N?» con el texto de la serie (`textoSerie`/`formatearPesoSerie`, válido para
    segundos y peso corporal);
  - varias copias: «¿Guardar las series N a M?».
- «Guardar sin ella(s)» quita esas filas de lo preparado y renumera `serie`.
- La marca se quita en `actualizarCampoSerie`, `alternarHecha`, `cambiarOpcionesSerie` y `subirPesoPlan`; con
  `hecha: true` tampoco cuenta como copia.
- Al reanudar un borrador la marca se pierde, igual que `hecha`. Es aceptable.
- Test: una fila añadida a mano en una rutina sí pregunta.

### E2
- Solo se rellena si el peso tiene texto y las reps están vacías, sin edición.

### E3
- Un helper `asegurarAreaEntreno()` con `await cargarAreas()` y try/catch, llamado en `ModalRutinas.jsx:214`
  (empezar plan) y en «Repetir plan» de `EntrenamientosView.jsx:845`.
- No hay doble confirmación: si ya hay un aviso de «Plan empezado», el texto se añade ahí.

### E4
- `lineasProgresion(plan)` sin argumento se comporta como hoy.
- Comprobar en `constants/planesCero.js` qué progresión tiene «cero-caminar». Si la tabla `PROGRESION` no le aplica,
  mostrar solo lo que sí aplica.
- `HojaComoVaPlan` ya tiene una línea de caminata. Localizar la pantalla real de «Ver ejercicios» antes de tocarla.

### E5
- Con `hechaHoy`, «Hecho por hoy. La siguiente sesión, mañana.» sustituye a la nota y a `textoProxima`. El botón se
  desactiva y su etiqueta lo dice. Esto ajusta un test de la Spec 125, que hay que nombrar.
