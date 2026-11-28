# Spec 055: Arreglos de los hallazgos MENOR de la ronda 3

> Redactada por Claude Code el 2026-11-28. Recoge los hallazgos MENOR que las revisiones de código de las Specs 051, 052, 053 y 054 dejaron pendientes y que afectan al uso real.

## 1. Problema
- **053:** si se entra en Entrenos antes de que `App.js` termine de cargar los entrenos y la meta semanal ya está cumplida, el hook toma «0 días» como punto de partida. Al llegar la lista celebra en falso y gasta la celebración de la semana.
- **052:** dos toques muy rápidos en «Copiar comidas» pueden abrir dos confirmaciones. Si se aceptan las dos, el día se copia dos veces.
- **054:** en los días pasados de Entrenos y Nutrición, y en Estudio, el botón del estado vacío repite una acción que ya está en pantalla. El lector de pantalla oye dos acciones iguales seguidas.
- **051:** al registrar un día pasado, «Última vez» en Live Mode puede mostrar una sesión posterior a ese día (por ejemplo, la de hoy).

## 2. Requerimientos Funcionales
- **RF-1.** `useCelebracionMetaSemanal` recibe `{ semana, cargado }`. Mientras `cargado` no sea `true`, no fija el punto de partida ni celebra. `EntrenamientosView` le pasa su prop `cargado` (Spec 054).
- **RF-2.** Al confirmar la copia, `copiarDiaAnterior` vuelve a leer las comidas guardadas. Si el día de destino ya tiene alguna, no copia y solo refresca la lista.
- **RF-3.** El estado vacío no lleva botón cuando la misma acción ya está visible en la pantalla: días pasados de Entrenos y de Nutrición, y Estudio. Conserva el texto con la instrucción. Físico hoy mantiene «Anotar peso», porque esa acción no está visible en la pantalla.
- **RF-4.** Cuando Live Mode registra un día pasado, «Última vez» toma la sesión más reciente del mismo ejercicio con `fecha` anterior a la del registro. Con hoy no cambia nada.

## 3. Fuera de alcance
- El cambio de botón principal en Nutrición cuando llega la clave.
- El `hitSlop` en web.

## 4. Criterios de Aceptación
- **CA-1:** Test del hook. Con `cargado: false` y luego `true` con la meta ya cumplida, no celebra. Celebra si después sube `diasEntrenados`.
- **CA-2:** Test de UI. Dos confirmaciones seguidas de «Copiar» dejan las comidas una sola vez.
- **CA-3:** Tests. En un día pasado, la vista vacía de Entrenos tiene un solo botón «Añadir ejercicio» y la de Nutrición uno solo de alta manual. En Estudio no hay botón dentro del estado vacío.
- **CA-4:** Test. Al registrar ayer con sesiones del mismo ejercicio de anteayer y de hoy, «Última vez» muestra la de anteayer.
- **CA-5:** `npm run gate` en verde.
- **CA-6:** Emulador: una comprobación rápida de Entrenos y Nutrición en un día pasado (sin datos de prueba que dejar).
