# Plan — Spec 082

## Archivos
- **`src/utils/rachas.js`**: `rachaDias` con la opción `comodines`. Con la opción, un único recorrido hacia delante de `primera` a `hoy`:
  - `tramo`, `mejor`, `comodines`, `diasActivos` (contador global), `protegidos`;
  - día con actividad: `tramo += 1`, `diasActivos += 1`, y si `diasActivos % 7 === 0`, `comodines = min(2, comodines + 1)`;
  - día de descanso: nada (puente);
  - día vacío y distinto de hoy: si `comodines > 0`, gasta uno y lo anota; si no, `tramo = 0`;
  - `actual = tramo` al terminar (hoy vacío no cambia nada).
  - Sin la opción se conserva el código actual tal cual.
- **`src/utils/useMotivacionEntrenos.js`** y **`src/components/EstadisticasEstudioCard.jsx`**: pasan `comodines: true`.
- **`src/utils/textosRacha.js`** (nuevo, puro): `detalleRacha(mejor, comodines)` → «Mejor: 12 · 1 comodín» y `leidoComodines(comodines)` → « Tienes 1 comodín: si un día no registras, tu racha sigue.» (vacío con 0).
- **`src/components/TarjetaMotivacion.jsx`** y **`EstadisticasEstudioCard.jsx`**: usan esos textos.
- **`src/utils/siguienteAccion.js`**: nuevos campos `hoyHayActividad` y `diasSinActividad`; regla `regreso` justo después de `perfil`.
- **`src/utils/actividadDias.js`** (nuevo, puro): `hayActividad(dia)` (entrenamientos > 0, `comidasCount` > 0, `aguaMl` > 0 o `minutosEstudio` > 0) y `diasSinActividad(resumen, hoy)` con `diasEntre` local.
- **`src/components/MenuBienvenida.jsx`** (grep y rangos): calcula con el resumen del año en curso (`resumenAnual` que ya recibe, comprobando que es el del año actual en App) `hoyHayActividad` (también con `ejercicios`, `kcal`, `agua.ml`, `minutos` de hoy, que se actualizan antes que el resumen) y `diasSinActividad`, y los pasa a `siguienteAccion`.

## Tests
- `__tests__/rachaComodines.test.js` (CA-1, CA-2), `__tests__/actividadDias.test.js` y casos en el test de `siguienteAccion` (CA-4), casos de UI en `motivacionUI.test.js` y `estadisticasEstudioUI.test.js` (CA-3).

## Riesgos
- Los tests de las Specs 033/034 sobre `rachaDias` no cambian porque la opción es explícita.
- La racha que ve el usuario puede subir de golpe al activar los comodines (huecos viejos que ahora se cubren): es lo buscado.
