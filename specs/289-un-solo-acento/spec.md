# Spec 289: un solo acento en los datos

## Por qué
Plan «IXN sin cajas», decisiones 6 y 16 del grill-me (2026-12-03). Hoy cada barra de Nutrición tiene su color (calorías, proteína, carbos, grasa, agua en azul) y pasarse de un macro muestra «Por encima de la meta». Ian eligió: barras en blanco cálido, salvia con check solo al cumplir; pasarse es neutro, barra llena en blanco y «+17 g», sin rojo.

## Qué cambia
1. Barras de calorías, proteína, carbohidratos, grasa y agua: sin color propio; usan el blanco por defecto de `BarraProgreso` (`accentWhite`) y salvia (`accent`) al cumplir, como ya hace el componente.
2. Macro por encima de la meta: el texto «Por encima de la meta» pasa a «+{exceso} g» (gramos de más, coma decimal), en `textSecondary`. La etiqueta accesible dice «, {exceso} gramos por encima de la meta».
3. El icono de agua de la hoja de registro de Inicio deja el azul y usa `textSecondary`.

## Criterios de aceptación
- CA-1: en `NutricionView` y `nutricion/TarjetaAgua.jsx` ninguna `BarraProgreso` recibe `color={…dato.*}`.
- CA-2: con un macro por encima (p. ej. grasa 87 g con meta 70 g) se ve «+17 g» y no «Por encima de la meta»; su etiqueta accesible incluye «17 gramos por encima de la meta».
- CA-3: `inicio/HojaRegistro.jsx` no usa `dato.agua`.
- CA-4: no aparece ningún color de peligro (`danger`, `error`) en barras de Nutrición.
- CA-5: los tests que fijaban los colores o el texto viejo se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Los tokens `dato.*` se quedan (los usan miniaturas de grupo muscular y gráficas); solo dejan de usarse en estas barras.
- Las kcal por encima ya son neutras («+500 kcal sobre la meta»): no cambian.
