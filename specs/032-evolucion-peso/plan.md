# Plan — Spec 032

## Archivos
- **Nuevo** `src/utils/evolucionPeso.js` (RF-1). Fechas: `obtenerFechaLocal` de `utils/dateUtilsLocal` (no de `storage`, para no arrastrar AsyncStorage a una utilidad pura) para hoy, y la fecha límite se calcula con `new Date(anio, mes - 1, dia - (dias - 1))` a partir de los componentes de `hoy`. Las fechas `YYYY-MM-DD` se comparan como texto. Para el último del día: se recorre la lista y se queda el registro con mayor `creadoEn`; si empatan, el primero encontrado (la lista guardada pone primero el más nuevo).
- **Nuevo** `src/components/cambioFisico/GraficaPeso.jsx` (RF-2). Props: `registros` y `hoy` (opcional). Estado local `dias` (90 por defecto). `useMemo([registros, dias, hoy])` para la serie y el resumen. Formato de números con `formatearKg` de `utils/progresoEjercicio` (coma decimal). Estilos propios con `StyleSheet`, copiando las medidas de la gráfica de la Spec 030.
- **Editar** `src/components/CambioFisicoView.jsx`: `ListHeaderComponent` pasa a ser un fragmento con `renderCabeceraLista()` y `<GraficaPeso registros={listaRegistros} />`. `listaRegistros` ya sale de `useEstadoCambioFisico`. No se toca `ctxRender` (así `contextoRender.test.js` sigue igual).
- **Tests**: nuevos `__tests__/evolucionPeso.test.js` (CA-1, CA-2) y `__tests__/graficaPesoUI.test.js` (CA-3, RNTL 14 async + `test-utils/setupComponentes`, fecha fija con `jest.useFakeTimers({ now })`). Actualizar `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap` con `-u` tras revisar que el diff solo añade la tarjeta.

## Riesgos
- Snapshots de caracterización: el diff debe ser solo la tarjeta nueva.
- `clonarCambioFisico` rellena `pesoKg` con el peso base si falta: la gráfica puede mostrar ese valor para registros viejos sin peso. Es el mismo dato que ya enseña la tarjeta del registro, así que se acepta.
- Rendimiento: como mucho 24 barras; la serie se recalcula solo si cambian los registros o el rango.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE)
- Empates y `creadoEn` ausente definidos; tests de mes, año y bisiesto; `testID`s y fórmula de altura; resumen con «se mantiene»; `hoy` por prop; CA-4 y CA-5 reescritos según cómo se registra un peso de verdad.
- No se adopta `accessibilityState` para los radios: el proyecto usa solo `aria-checked` (INC-015, prueba estática).

## Cierre
`npm run gate`, revisión de código (revisor-critico), emulador según CA-5, `MEMORY.md`, commit local.
