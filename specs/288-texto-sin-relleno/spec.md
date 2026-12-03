# Spec 288: quitar texto repetido y de relleno

## Por qué
Plan «IXN sin cajas» (2026-12-03). Parte del aspecto «hecho por IA» es el texto que repite lo que ya se ve justo encima o que explica lo obvio: «2.010 kcal» en grande y debajo «2010 / 2400 kcal»; «Tu constancia», «lun a dom», «por semana», «Hoy · 0 ejercicios». Las apps de referencia dicen cada dato una vez.

## Qué cambia
1. **Nutrición, calorías.** Bajo la cifra grande la línea deja de repetir lo comido: pasa de «2010 / 2400 kcal» a «de 2400 kcal».
2. **Nutrición, macros.** El pie de cada macro deja de repetir los gramos: pasa de «150 / 180 g» a «de 180 g». Sin meta no hay pie de texto (la cifra ya dice los gramos).
3. **Nutrición, media semanal.** «(5 días completos)» pasa a «(5 días)».
4. **Inicio.** El título «Tu constancia» pasa a «Constancia».
5. **Estudio, estadísticas.** Se quitan los detalles «lun a dom» y «por semana»; el título «Media» pasa a «Media semanal». La etiqueta accesible sigue completa.
6. **Entrenos.** Con 0 ejercicios el encabezado de la lista dice solo «Hoy» (o la fecha), no «Hoy · 0 ejercicios».

## Criterios de aceptación
- CA-1: con comidas y meta, Nutrición muestra «de {meta} kcal» y no muestra el texto «{total} / {meta} kcal».
- CA-2: cada macro con meta muestra «de {meta} g» y no «{total} / {meta} g»; sin meta no hay texto de pie. Las etiquetas accesibles no cambian.
- CA-3: la media semanal termina en «({n} días)».
- CA-4: `TITULO_CONSTANCIA === 'Constancia'`.
- CA-5: `EstadisticasEstudioCard` no muestra «lun a dom» ni «por semana»; muestra «Media semanal». La etiqueta accesible de la media sigue diciendo «por semana».
- CA-6: el encabezado de la lista de Entrenos con 0 ejercicios es «Hoy» (o la fecha) sin « · 0 ejercicios»; con 1 o más, igual que hoy.
- CA-7: los tests que fijaban los textos viejos se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- «Tu perfil» de Físico: se rehace en la Spec 290.
- Cualquier cambio de orden, color o caja (Specs 289 a 297).
