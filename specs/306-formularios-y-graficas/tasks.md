# Tareas de la Spec 306
- [x] CA-1 a CA-8
- [x] Test y gate

## Decisiones al implementar
- CA-1: `FilaLista` gana la prop `holgada` (por defecto `false`): `paddingVertical: md`, `gap: sm` e icono de 16, como `FilaIA`.
- CA-2: `idxAjuste` no ignora un `campoActivo` cuya serie ya está hecha: si se enfoca una serie hecha, los ± siguen bajo ella (igual que hoy, para poder corregirla).
- CA-6: además de los tres títulos del CA, el grep encontró «Nuevo Ejercicio», «Detalle de Sesión», «Gestión de Materias», «Conversión de Peso» y «Contexto del Chequeo». «Fotos de Progreso» (título de fila dentro de un modal) y «Clave de Gemini» (nombre propio) no se tocan.
- CA-8: `EstadisticasEstudioCard` no tiene estado de «semana elegida»: es la última semana de la serie (`actual`, la de `fechaReferencia`). El valor va dentro de `zonaBarra`, sobre la barra, con `numberOfLines={1}` y un ancho mayor que la columna que crece hacia dentro, como la última fecha.

## Tests actualizados a propósito
- `spec234a236.test.js` (CA-1) y `spec120SeriesRapidas.test.js` (web): antes no había ± sin foco; ahora salen bajo la primera serie sin marcar (CA-2).
- `spec302Mezcla.test.js:136`: `minHeight: 44` literal pasa a `TOKENS.touchTarget.minSize` (CA-3).
- `registroRapido.test.js:201,205` y `spec108.test.js:113`: títulos «Nueva sesión de estudio» y «Catálogo de ejercicios» (CA-6).
- `spec290FisicoSinCajas.test.js` (CA-1 y CA-3), `pesoDiaPasado.test.js:201` y `spec190RangoTendencia.test.js`: la cifra es el último peso con «Hoy» o la fecha; la tendencia va en su línea; las fechas de inicio y fin bajo la gráfica, por separado (CA-7).
- `graficaPesoUI.test.js`: el resumen accesible se corta en «. Escala» porque ahora lleva la escala y las fechas antes de la tendencia (CA-7).
- Snapshot `caracterizacionOnboarding`: `spinnerValueBox` pasa de `minHeight: 46` a 60, la línea del mes (16) sale en las tres columnas y sin mes ya no hay «—»; `dateSpinnerColumn` con `minWidth: 0` (CA-5).
- Snapshot `caracterizacionCambioFisico`: «Contexto del chequeo» (CA-6) y un `false` por la prop `holgada` de `FilaLista` en sus filas (CA-1, sin cambio visual).
