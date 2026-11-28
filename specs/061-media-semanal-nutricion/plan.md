# Plan — Spec 061

## Archivos
- **Nuevo `src/utils/resumenNutricion.js`**: `resumenSemanaNutricion` (RF-1). Usa `inicioSemana` de `estadisticasEstudio.js` y `sumarDias` de `rachas.js`, y compara fechas `YYYY-MM-DD` como texto. Nunca usa `new Date("YYYY-MM-DD")` ni `toISOString`.
- **`src/components/NutricionView.jsx`**: tiene más de 500 líneas, así que se trabaja por rangos.
  - Un `useMemo` con `resumenSemanaNutricion(listaComidas, fechaSeleccionada)`.
  - `esSemanaActual`: `inicioSemana(fechaSeleccionada) === inicioSemana(fechaHoy)`.
  - La línea va justo encima de `textoOrientativo`, unas 690 líneas, con el estilo de `textoOrientativo` o uno nuevo con los mismos tokens.
- **Tests**:
  - `__tests__/resumenNutricion.test.js` (CA-1).
  - CA-2 se añade a `__tests__/nutricionV2.test.js`, o va en un archivo nuevo `__tests__/mediaSemanal.test.js` con el patrón de montaje de `nutricionV2`.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **Proteínas.** Se leen como `proteinas ?? macros?.proteinas ?? 0` (como la lista); las calorías, como `calorias`. Un test cubre los dos formatos.
- **Firma.** Pasa a ser `resumenSemanaNutricion(comidas, fechaSemana, hoy)`. La semana es la de `fechaSemana`, de lunes a domingo, y nunca pasa de `hoy`. Así, en una semana pasada la media es de la semana entera, y «Media de esa semana» es verdad. En la semana actual, la media llega hasta hoy.
- **Formato.** Números enteros como `String` plano, sin separador de miles, igual que la tarjeta.
- **Comportamiento esperado.** Hacen falta 2 días o más, así que el lunes nunca sale la línea.
- **Test de UI (CA-2).** Fija la fecha con `jest.useFakeTimers().setSystemTime` en un miércoles, para que la tira incluya días de la semana anterior.

## Decisiones
- La media solo cuenta los días registrados, no los siete. Un día sin registrar no significa haber comido 0.
- Se muestra con 2 días o más, para que no repita el total del día.

## Riesgos
- Rendimiento con listas largas: el filtro recorre la lista una vez por cambio de día o de lista, que es aceptable.
