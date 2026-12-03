# Tareas Spec 275

## Etapa 275a (sin tocar `LiveModeModal`)
- [x] Línea base en verde: `spec271`, `spec272`, `spec273*`, `objetivoSerie`, `entrenosV2`, `spec124Modal`, `spec120SeriesRapidas`, `spec108Nombres`
- [x] `progresionSugerida.js`: `objetivoDesdeProgresion` (CA-1)
- [x] `EntrenamientosView.jsx`: rutinas, `objetivoProgresion` y prop a Live Mode (CA-2)
- [x] `TarjetaUltimaSesion.jsx`: «hoy» y `explicacion` (CA-4, CA-8)
- [x] `entradaNumerica.js`: `segundosDesdeMinutos` (con `alCerrar`) y `minutosEnCurso` (CA-9, C1)
- [x] `BotonesAjusteSerie.jsx`: prop `segundos` y «±5 s» (CA-10)
- [x] `GraficaEjercicio.jsx`: fechas centradas y recortadas; quitar `fechaInicial`/`fechaFinal` (CA-11)
- [x] `__tests__/spec275.test.js`
- [x] Suites de la tabla de impacto y eslint; anotar aquí los tests que se actualicen por textos cambiados a propósito (CA-12)
- [ ] Revisión del código de 275a y commit

## Etapa 275b (Live Mode; empieza con 275a en verde)
- [x] Correr en verde la caracterización de la 273 y las suites de Live Mode del plan
- [x] Objetivo con `objetivoProgresion` (CA-3)
- [x] `filasDeSugerencia`/`filasSonSugerencia` con `conPeso` y su uso en Live Mode (CA-5)
- [x] `filasCambiadas` y `filasCargadasRef`, pregunta en «Usar lo de la última vez», estado `ultimaVezDesdeSugerencia`, «Volver a la sugerencia» y prop `accion` de `AvisoSugerencia` (CA-6, CA-7)
- [x] «1:30» en segundos con texto en curso, `cerrarMinutos` en `onBlur` y en «Terminar» (C1), `filasCargadasRef` en la rama del borrador (C2), sin `estancado` con descarga (C5), paso de 5 s, acciones del lector y prop `segundos` en los dos sitios de `BotonesAjusteSerie` (CA-9, CA-10)
- [x] `__tests__/spec275LiveMode.test.js`
- [ ] Revisión visual en la web a 320 px: aviso con «Volver a la sugerencia» y botones «±5 s»
- [x] Mismas suites otra vez y eslint (CA-12)
- [ ] Revisión del código de 275b y commit

## Notas de la implementación
- 275a y 275b implementadas en la misma ronda, sin commit. Si se quieren dos commits, 275a son `progresionSugerida.js` (solo `objetivoDesdeProgresion`), `EntrenamientosView.jsx`, `TarjetaUltimaSesion.jsx`, `entradaNumerica.js`, `BotonesAjusteSerie.jsx`, `GraficaEjercicio.jsx` y `spec275.test.js`; el resto es 275b.
- Línea base antes de tocar nada: 21 suites de Entrenos y Live Mode en verde (388 tests). Después: las 79 suites que usan los archivos tocados (1080 tests) y las guardas estáticas (`spec108*`, `spec157AreasToque`, `accesibilidadEstatica`, `mensajesHonestos`, `spec161`–`spec168`, `tokensV2/V3`) en verde. eslint limpio en lo tocado. Falta `npm run gate` completo.
- Test actualizado por un texto que cambia a propósito (CA-12): `spec273LiveMode.test.js`, CA-7 «Usar lo de la última vez»: antes esperaba que el aviso desapareciera; ahora espera «Cargaste las series de la última vez.» (CA-7 de esta spec). Ningún test fijaba «La última vez · <fecha de hoy>» ni «±1 rep» en una plancha.
- En el efecto de preparación de Live Mode se usa `ejercicioActivo?.implemento !== 'Corporal'` en lugar de `!corporal` (mismo valor) para no añadir un aviso de `react-hooks/exhaustive-deps`.
- Las rutinas de `EntrenamientosView` se leen con un ref `rutinasPedidasRef` (al montar y cada vez que Live Mode pasa a visible), sin desactivar reglas de lint.
- `volverASugerencia` también cancela el autoguardado pendiente antes de pisar las filas (mismo patrón que `repetirUltimaSesion`), para que un guardado diferido de las filas anteriores no pise el borrador nuevo.

## Cierre
- [ ] Evaluar `TROUBLESHOOTING.md`
- [ ] Actualizar `MEMORY.md`
