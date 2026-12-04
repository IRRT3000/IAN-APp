# Plan 288

1. `src/components/NutricionView.jsx` ~944: `${totalesDia.calorias} / ${metaMostrada.calorias} kcal` → `de ${metaMostrada.calorias} kcal` (CA-1).
2. Mismo archivo ~988: el `<Text style={styles.metaMacro}>` solo se pinta con meta y dice `de ${meta} g`; sin meta, `null` (CA-2). Las etiquetas accesibles no se tocan.
3. Mismo archivo ~1016: `(${resumenSemana.dias} días completos)` → `(${resumenSemana.dias} días)` (CA-3).
4. `src/components/inicio/TarjetaConstancia.jsx:34`: `'Tu constancia'` → `'Constancia'` (CA-4).
5. `src/components/EstadisticasEstudioCard.jsx` ~96–103: quitar `detalle="lun a dom"` y `detalle="por semana"`; `titulo="Media"` → `titulo="Media semanal"`; la `etiqueta` accesible de la media se deja igual. En `Cifra` (~39) el texto de detalle pasa a `{detalle ? <Text …>{detalle}</Text> : null}` para no dejar una línea vacía (CA-5).
6. `src/components/EntrenamientosView.jsx` ~1306: si `entrenamientosFecha.length === 0`, la etiqueta es solo la fecha («Hoy» o la fecha); si no, igual que hoy. Variable local, sin tocar `textoEntrenoDia` (la usan Inicio y el resumen) (CA-6).
7. Actualizar a propósito los tests que fijan los textos (localizar por texto, no por número de línea, porque la 287 los mueve):
   - kcal «N / M kcal» → «de M kcal»: `nutricionManualUI.test.js` (~118 '500 / 2000 kcal'), `spec160EstadosCero.test.js` (~116 y ~126).
   - macros «N / M g» → «de M g»: `nutricionManualUI.test.js` (~119 '40 / 150 g'), `spec160EstadosCero.test.js` (~118). La línea ~80 de spec160 es un `queryByText` nulo y sigue pasando.
   - «días completos»: `datosSeguros.test.js` y `mediaSemanal.test.js` (~85, ~107) según el grep.
   - «Tu constancia» → «Constancia», en textos visibles Y en etiquetas accesibles (la región y la tarjeta usan `TITULO_CONSTANCIA`): `spec116UI` (~73, ~118), `spec116App` (~76, 87, 98, 110), `spec136InicioTextos` (~215, 222, 234), `spec150Constancia` (~66), `spec282` (~85), `spec156`, `spec158` y cualquier otro que dé `grep -rn "Tu constancia" __tests__`.
   - Estudio: `estadisticasEstudioUI.test.js` (~29, 51, 54).
   - Entrenos: `entrenosV2.test.js` (~70, 84) 'Hoy · 0 ejercicios' → 'Hoy'; tras la 287 puede haber otros «Hoy» en pantalla, usar un matcher sin duplicados (`getAllByText` o por rol header).
   - Comprobar con `grep -rn "días completos\|Tu constancia\|lun a dom\|por semana\| / [0-9]* kcal\| / [0-9]* g'\|0 ejercicios" __tests__` que no quede ninguno sin revisar. No se espera ningún snapshot afectado (grep sobre `.snap` sin coincidencias).
8. Test nuevo `__tests__/spec288TextoSinRelleno.test.js` con CA-1 a CA-6 (render de NutricionView con datos de prueba existentes en otros tests, TarjetaConstancia, EstadisticasEstudioCard; CA-6 con un render de Entrenos sin registros o una prueba estática si el render es pesado).
9. `npm run gate`.
