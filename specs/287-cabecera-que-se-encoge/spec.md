# Spec 287: cabecera que se encoge al bajar

## Por qué
Grill-me del 2026-12-03 (decisión 3): Ian eligió «título grande que se encoge al bajar», el patrón de las apps nativas de iPhone y Android. Hoy cada pestaña tiene título grande, fecha, engranaje dentro de una caja y, en tres pestañas, la tira de semana con el día elegido como bloque blanco: se come un tercio de la pantalla y todo está fijo. Plan general en el doc «IXN sin cajas».

## Qué cambia
1. **Arriba, todo se desplaza con el contenido.** En las 5 pestañas el título grande, la fecha, la tira de semana (Entrenos, Nutrición, Estudio) y los filtros de materia (Estudio) van dentro de la lista y suben al bajar. Esto vale para cualquier alto de pantalla, así que la regla de «pantalla baja» de la Spec 245 deja de usarse en Nutrición, Entrenos y Estudio (Live Mode la sigue usando).
2. **Barra compacta fija.** Cuando el título grande sale de la vista, aparece arriba una barra fija y baja (alto `touchTarget.barHeight`) con el nombre de la pestaña y el engranaje, fondo `canvas` y una línea fina debajo. Aparece y desaparece con un fundido corto (180 ms; instantáneo con «reducir movimiento»). Oculta, no se puede tocar ni la lee el lector de pantalla.
3. **Engranaje y volver sin caja.** El botón de acción de `EncabezadoPantalla` (y el de volver) pierde fondo y borde; conserva sus 44 × 44 y al presionar se pinta `surfaceInteractive`.
4. **Día elegido sin bloque blanco.** En `SelectorSemanal` el día elegido ya no es un bloque blanco con texto negro: el número va en `textPrimary` y debajo lleva una raya salvia de 2 px. El día de hoy, si no está elegido, lleva la misma raya en `borderStrong` en lugar del marco. El punto de actividad no cambia.

## Criterios de aceptación
- CA-1: existe `useCabeceraEncogible` (`src/utils/cabeceraEncogible.js`) con la función pura `debeCompactar(y, umbral)`: `false` con `y <= umbral` y `true` con `y > umbral`. El hook devuelve `{ compacta, onScroll }` y solo cambia de estado al cruzar el umbral.
- CA-2: existe `base/BarraCompacta.jsx`. Con `visible` muestra el título (rol `header`) y, si recibe `accion`, un botón con su `etiqueta`. Sin `visible` tiene `pointerEvents="none"` y está oculta al lector (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`, `aria-hidden`). Solo tokens.
- CA-3: en `MenuBienvenida`, `EntrenamientosView`, `NutricionView`, `CambioFisicoView` y `EstudioView` el `EncabezadoPantalla` (y la tira de semana y filtros donde existan) se pinta dentro del contenedor desplazable (`ListHeaderComponent` o el `ScrollView`), la lista recibe `onScroll` del hook y `scrollEventThrottle={16}`, y hay una `BarraCompacta` con el mismo título y la misma acción «Abrir configuración».
- CA-4: al simular un desplazamiento de `y = 200` en la lista de cada pestaña, la barra compacta pasa a visible; con `y = 0`, oculta (test con `fireEvent.scroll`). En Estudio, al cambiar de día o de materia la lista vuelve arriba y la barra compacta se oculta (el hook expone `reiniciar`).
- CA-5: `NutricionView`, `EntrenamientosView` y `EstudioView` ya no importan `usePantallaBaja`; `LiveModeModal` sigue importando sus constantes de `utils/pantallaBaja` y no cambia. El hook `usePantallaBaja` queda sin usos (código muerto ajeno: se anota en `tasks.md`, no se borra). El test de la Spec 245 que fijaba la rama `pantallaBaja` se actualiza a propósito (anotado en `tasks.md`).
- CA-6: el estilo del botón de acción y del de volver de `EncabezadoPantalla` no tiene `backgroundColor` en reposo ni `borderWidth`; mide `touchTarget.iconButtonSize` y al presionar usa `surfaceInteractive`.
- CA-7: en `SelectorSemanal`, la celda elegida no tiene `backgroundColor`; su número usa `textPrimary`; tiene un indicador de 2 px en `accent`. Hoy sin elegir: indicador en `borderStrong` y sin borde de celda. `aria-checked` y el punto de actividad siguen igual.
- CA-8: los tests y snapshots existentes siguen en verde o se actualizan a propósito con su motivo en `tasks.md`. `npm run gate` en verde.

## Fuera de alcance
- Reordenar el contenido de cada pestaña (Specs 290 a 297).
- La barra de pestañas de abajo: ya tiene iconos Feather (la maqueta los omitió por simplificar).
