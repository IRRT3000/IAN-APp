# Plan — Spec 092 (v2, tras revisión)

1. `src/utils/entradaNumerica.js`
   - `limpiarDecimal(texto, { decimales = 1 } = {})`. El orden es fijo: primero `,` pasa a `.`, luego se quitan los caracteres que no son dígitos, luego se deja solo el primer punto (los siguientes se descartan) y al final se recorta a `decimales` cifras. Con `decimales: 0` se quitan los separadores. Un `null` o `undefined` da `''`.
   - Exporta `PESO_SERIE_MAX = 1000`, `REPS_MAX = 200` y `MAX_SERIES = 20`.
   - `numeroEstricto(texto)`: aplica la regex `^\d*([.,]\d*)?$` y luego convierte. Devuelve NaN si no encaja, así que «1e3», «0x10» e «Infinity» no valen.

2. `LiveModeModal.jsx` (más de 500 líneas, leer por rangos)
   - `actualizarCampoSerie` usa `limpiarDecimal`: el peso con 1 decimal y las reps con 0.
   - El peso pasa a `keyboardType="decimal-pad"`.
   - `agregarSerie` comprueba `series.length >= MAX_SERIES` al inicio y sale antes de cualquier efecto (vibración, sonido o descanso). El botón queda deshabilitado y aparece la nota «Máximo 20 series».
   - Un borrador con más de 20 series se carga tal cual, sin poder añadir más. Guardar lo bloquea con un aviso.
   - La validación de `terminarSesion` / guardar (~l. 397) suma los topes. `setSeriesInvalidas` sigue marcando todas las series malas. El mensaje único nombra la primera inválida, por ejemplo «Serie 3: el peso máximo es 1000 kg», se anuncia una sola vez con `anunciarError` y queda en una región viva.
   - Un registro viejo que pase de los topes no se puede guardar hasta corregirlo. Es intencional y el mensaje dice qué serie arreglar.

3. `CatalogoEjerciciosModal.jsx:454`: se añade `maxLength={60}`.

4. `utils/validacionComida.js`: nueva `validarCamposComida(valores)`.
   - Usa `numeroEstricto`. Devuelve `{ calorias?, proteinas?, carbohidratos?, grasas? }` con un mensaje por campo: «Escribe un número», «No puede ser negativo», «Máximo 10 000 kcal» o «Máximo 1000 g».
   - En kcal, «12,5» se acepta y se redondea al guardar.

5. `ModalComidaManual.jsx`
   - Los errores van bajo la rejilla, con `accessibilityRole="alert"` y `accessibilityLiveRegion="polite"` (el mismo patrón que `errorIA`). Cada input con error lleva `aria-invalid`.
   - `deshabilitado` incluye `hayErrores`, y `guardar` vuelve a validar.
   - `sanearValoresComida` se queda como red de seguridad para lo que llega de la IA y del escáner. Si esos valores pasan de un tope, Guardar se bloquea con el error visible.
   - Se anuncia con una ref del último mensaje, sin setState en efectos.

6. `SesionEstudioModal.jsx`
   - `handleCambiarMinutosManual` guarda el texto crudo. Si el texto es inválido, pone `minutos` en `null` y conserva el error.
   - `handleGuardar` pasa `minutosTexto` a `validarSesionEstudio` (`utils/validacionEstudio.js`). Ahí se valida `^\d+$` sobre el texto crudo, además del rango 1–720. Así ya no se guarda en silencio el valor de un chip anterior.
   - Como el input tiene `maxLength={3}`, «12,» da el mismo error que «12,5».

7. `utils/estadoMeta.js`: nueva `estadoMeta(valor, meta, tipo)`.
   - Devuelve `'sin-meta' | 'en-curso' | 'cumplida' | 'por-encima'`.
   - Compara con enteros: `valor*100 >= meta*90` y `valor*100 <= meta*110`.
   - Si `meta <= 0` o es NaN, devuelve `'sin-meta'`. Un valor negativo o NaN cuenta como 0. Un tipo desconocido se trata como `'minimo'`.

8. Props de los componentes
   - `cumplida` opcional en `AnilloProgreso:25` y en `BarraProgreso`. Con `undefined` se mantiene lo de hoy (`v >= m`). Con `true` o `false` se fuerza ese estado, y el pulso usa el valor efectivo.
   - `AnillosDelDia.jsx:29` reenvía `cumplida` de cada anillo. `MenuBienvenida` solo calcula el estado del anillo de calorías y su etiqueta accesible.
   - `NutricionView.jsx:733` y `:762` pasan a usar `estadoMeta`.
   - Con `por-encima` se muestra «Por encima de la meta» bajo el macro, y ese texto entra en `etiquetaAccesible` (l. 771).
   - `TarjetaAgua` no cambia.

9. Tests
   - `__tests__/entradaNumerica.test.js`: CA-1, más «.», «1000.5» y `numeroEstricto`.
   - `__tests__/estadoMeta.test.js`: CA-5 lógico, con 1566/1740 = 90 % y 1914/1740 = 110 % exactos.
   - `__tests__/datosSeguros.test.js`: CA-2 a CA-5 de UI, con `anunciarError` mockeado para comprobar que se llama una sola vez.

10. Cierre
    - `grep 'replace(/\[^0-9'` para buscar otras limpiezas que borren la coma. Si sale alguna, se corrige.
    - Se ejecuta `npm run gate`. Los snapshots se regeneran y se justifica cada cambio.
    - Se escribe `tasks.md` y se hace la revisión de código.
    - En `MEMORY.md` y `TROUBLESHOOTING.md` se usa el siguiente INC libre y se quita lo obsoleto para seguir en unas 50 líneas.
