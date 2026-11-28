# Plan — Spec 055

## Archivos
- **`src/utils/useCelebracionMetaSemanal.js`**: nuevo parámetro `cargado`. Si `cargado !== true`, el efecto sale sin tocar `previoRef`. `cargado` entra en las dependencias.
- **`src/components/EntrenamientosView.jsx`** (por rangos):
  - Pasa `cargado` al hook.
  - Quita el `boton` del estado vacío en días pasados.
  - Calcula `ultimaSesion` según `fechaRegistro`. Si existe y no es hoy, filtra las sesiones con `fecha < fechaRegistro`, comparando el texto `YYYY-MM-DD`.
- **`src/components/NutricionView.jsx`** (por rangos):
  - En el `onPress` de confirmar de `copiarDiaAnterior`, llama a `cargarComidas()` y comprueba si ya hay comidas en `fechaDestino`. Si las hay, actualiza la lista y sale.
  - Quita el `boton` del estado vacío en días pasados.
- **`src/components/EstudioView.jsx`**: quita el `boton` del estado vacío.
- **Tests**:
  - Ampliar `__tests__/celebracionMeta.test.js` (CA-1), `__tests__/copiarComidas.test.js` (CA-2) y `__tests__/diasPasados.test.js` (CA-3, CA-4).
  - Ajustar `estudioV2.test.js`, `pulidoVisual.test.js` y `fisicoV2.test.js` si buscan los botones que se quitan.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet, 1 BLOQUEANTE)
- **RF-2 (BLOQUEANTE), orden obligatorio dentro del `onPress` de confirmar:**
  1. `if (guardandoRecienteRef.current) return`.
  2. `guardandoRecienteRef.current = true`.
  3. Dentro del `try`, `const lista = await cargarComidas()`.
  4. Si `lista.some((c) => c.fecha === fechaDestino)`, no copiar: refrescar con `onComidaRegistrada(lista)` si es función, si no con `setComidasInternas(lista)`, y anunciar «Este día ya tiene comidas».
  5. Si no, `guardarVariasComidas`.
  6. El `finally` libera la guarda.

  Se filtra por `fechaDestino`, nunca por `comidasDelDia` (cierre obsoleto). El test de CA-2 acepta dos alertas en secuencia.
- **RF-4:**
  - `fechaRegistro` entra en las dependencias del `useMemo` de `ultimaSesion`.
  - El filtro por fecha se aplica solo si `esFechaValida(fechaRegistro) && fechaRegistro !== hoyDinamico`.
  - Afecta también a «Repetir» (Spec 036), y es lo correcto.
  - Si no hay sesión anterior, `ultimaSesion` es null y no hay tarjeta. CA-4 incluye ese caso.
- **RF-1:**
  - El test de CA-1 pasa `cargado` explícito y cubre dos casos: un `rerender` en un solo paso, y dos pasos (primero los entrenos y después `cargado`).
  - Se mantiene la condición de `semana` null.
- **RF-3:**
  - El `boton` solo se quita en la rama `!esHoy`.
  - Se conserva el texto con instrucción, también el de Estudio con filtro de materia.
  - Si `botonManualPasado` deja de usarse, se elimina.
  - `estudioV2.test.js:51` pasa a comprobar que no hay ese botón.
  - CA-3 usa `getAllByRole(...).length === 1` con el nombre exacto.

## Decisiones
- Sin cambios de diseño. Los botones de vacío que se quitan los introdujo la Spec 054 y duplicaban una acción visible.

## Riesgos
- `ultimaSesion` alimenta los placeholders de Live Mode (Spec 040). Con hoy, el comportamiento no debe cambiar; lo vigilan los tests existentes.
