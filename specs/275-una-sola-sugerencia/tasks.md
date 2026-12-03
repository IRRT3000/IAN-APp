# Tareas Spec 275

## Etapa 275a (sin tocar `LiveModeModal`)
- [ ] Línea base en verde: `spec271`, `spec272`, `spec273*`, `objetivoSerie`, `entrenosV2`, `spec124Modal`, `spec120SeriesRapidas`, `spec108Nombres`
- [ ] `progresionSugerida.js`: `objetivoDesdeProgresion` (CA-1)
- [ ] `EntrenamientosView.jsx`: rutinas, `objetivoProgresion` y prop a Live Mode (CA-2)
- [ ] `TarjetaUltimaSesion.jsx`: «hoy» y `explicacion` (CA-4, CA-8)
- [ ] `entradaNumerica.js`: `segundosDesdeMinutos` (CA-9)
- [ ] `BotonesAjusteSerie.jsx`: prop `segundos` y «±5 s» (CA-10)
- [ ] `GraficaEjercicio.jsx`: fechas centradas y recortadas; quitar `fechaInicial`/`fechaFinal` (CA-11)
- [ ] `__tests__/spec275.test.js`
- [ ] Suites de la tabla de impacto y eslint; anotar aquí los tests que se actualicen por textos cambiados a propósito (CA-12)
- [ ] Revisión del código de 275a y commit

## Etapa 275b (Live Mode; empieza con 275a en verde)
- [ ] Correr en verde la caracterización de la 273 y las suites de Live Mode del plan
- [ ] Objetivo con `objetivoProgresion` (CA-3)
- [ ] `filasDeSugerencia`/`filasSonSugerencia` con `conPeso` y su uso en Live Mode (CA-5)
- [ ] `filasCambiadas` y `filasCargadasRef`, pregunta en «Usar lo de la última vez», estado `ultimaVezDesdeSugerencia`, «Volver a la sugerencia» y prop `accion` de `AvisoSugerencia` (CA-6, CA-7)
- [ ] «1:30» en segundos, paso de 5 s, acciones del lector y prop `segundos` en los dos sitios de `BotonesAjusteSerie` (CA-9, CA-10)
- [ ] `__tests__/spec275LiveMode.test.js`
- [ ] Revisión visual en la web a 320 px: aviso con «Volver a la sugerencia» y botones «±5 s»
- [ ] Mismas suites otra vez y eslint (CA-12)
- [ ] Revisión del código de 275b y commit

## Cierre
- [ ] Evaluar `TROUBLESHOOTING.md`
- [ ] Actualizar `MEMORY.md`
