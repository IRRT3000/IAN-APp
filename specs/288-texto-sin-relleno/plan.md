# Plan 288

1. `src/components/NutricionView.jsx` ~944: `${totalesDia.calorias} / ${metaMostrada.calorias} kcal` → `de ${metaMostrada.calorias} kcal` (CA-1).
2. Mismo archivo ~988: el `<Text style={styles.metaMacro}>` solo se pinta con meta y dice `de ${meta} g`; sin meta, `null` (CA-2). Las etiquetas accesibles no se tocan.
3. Mismo archivo ~1016: `(${resumenSemana.dias} días completos)` → `(${resumenSemana.dias} días)` (CA-3).
4. `src/components/inicio/TarjetaConstancia.jsx:34`: `'Tu constancia'` → `'Constancia'` (CA-4).
5. `src/components/EstadisticasEstudioCard.jsx` ~96–103: quitar `detalle="lun a dom"` y `detalle="por semana"`; `titulo="Media"` → `titulo="Media semanal"`; la `etiqueta` accesible de la media se deja igual. Si `Cifra` pinta el detalle solo cuando existe, no hay más cambios; si no, que no pinte nada sin `detalle` (CA-5).
6. `src/components/EntrenamientosView.jsx` ~1306: si `textoEntrenoDia(entrenamientosFecha)` empieza por «0 », la etiqueta es solo la fecha; si no, igual que hoy. Variable local, sin tocar `textoEntrenoDia` (la usan Inicio y el resumen) (CA-6).
7. Actualizar a propósito los tests que fijan los textos: `grep -rn "días completos\|Tu constancia\|lun a dom\|por semana\|/ .* kcal\|0 ejercicios" __tests__` y ajustar solo esas aserciones (CA-7). Snapshots: regenerar solo los que cambien por estos textos y anotarlos.
8. Test nuevo `__tests__/spec288TextoSinRelleno.test.js` con CA-1 a CA-6 (render de NutricionView con datos de prueba existentes en otros tests, TarjetaConstancia, EstadisticasEstudioCard; CA-6 con un render de Entrenos sin registros o una prueba estática si el render es pesado).
9. `npm run gate`.
