# Plan — Spec 141

1. **`utils/semanasNavegables.js`** (aritmética local con componentes, sin UTC):
   - Nueva `lunesDe(fecha)`: `sumarDias(fecha, -((new Date(a, m - 1, d).getDay() + 6) % 7))`.
   - `semanasAtras(fecha, hoy)`: semanas completas entre `lunesDe(fecha)` y `lunesDe(hoy)` (0 a 52). Fecha futura o
     inválida, 0.
   - `diasDeVentana(hoy, k)`: los 7 días desde `lunesDe(hoy) − 7k` (lunes a domingo).
   - `fechaPermitida(fecha, hoy)`: no futura y `>= lunesDe(hoy) − 7 × 52`.
   - Nueva `diaMasRecienteDeSemana(hoy, k)`: `k = 0` → hoy; si no, el domingo de esa semana.
   - Comentario de cabecera al día (Spec 141).
2. **`SelectorSemanal.jsx`.**
   - `calcularDiasSemana` añade `futuro: fechaStr > hoy`.
   - La celda futura: `disabled`, `aria-disabled`, `accessibilityState={{ disabled: true }}`, sin vibración ni
     resorte, texto en `TOKENS.colors.textMuted`, sin punto de actividad. Etiqueta: la de `etiquetaDiaSelector` más
     «, todavía no llega».
   - `FilaSemanas.ir(nuevoK)` usa `diaMasRecienteDeSemana(hoy, nuevoK)`.
   - El centrado de la tira (Spec 137) sigue centrando el día elegido.
   - Celda futura: sin `onPress`, `onPressIn` ni `onPressOut` (ni vibración ni resorte) y nunca pintada como
     seleccionada (`estaSeleccionado = !futuro && …`), aunque `fechaSeleccionada` llegue futura por prop.
3. **`utils/etiquetasFecha.js`**: `etiquetaDiaSelector({ …, futuro })` devuelve la etiqueta de siempre seguida de
   «, todavía no llega» (p. ej. «sábado 5 de diciembre, todavía no llega»). La spec se ajusta a ese texto.
3b. **`NutricionView.jsx:~1086`**: se añade `navegable` a su `<SelectorSemanal>`. Sin él, con la semana fija el lunes
   no se podría llegar al domingo anterior. Aparecen las flechas y el rango, como en las otras tres pestañas.
   Comprobar que Nutrición acepta fechas de hasta 52 semanas atrás (si tenía su propio límite de 7 días, se
   alinea con `fechaPermitida`).
4. **Pruebas** `__tests__/spec141SemanaLunes.test.js`: funciones puras con fechas fijas (CA-1, CA-3, CA-5, CA-6,
   CA-7, incluido el cambio de año) y render del selector (CA-1, CA-2, CA-4). Ajustar
   `semanasNavegables.test.js`, `selectorSemanalNavegable.test.js`, `entrenosSemanasAnteriores.test.js`,
   `estudioSemanasAnteriores.test.js`. Las pruebas que usan el reloj real y dependen del día de la semana pasan a
   reloj fijo (`jest.useFakeTimers({ now: new Date(2026, 11, 2, 12) })` o la fecha que ya usen cuando sea domingo):
   `barraYTiraV2.test.js` (49-56 y 68-80), `diasPasados.test.js:90`, `entrenosV2.test.js:93-94`,
   `entrenosSemanasAnteriores.test.js` (48-109), `pesoDiaPasado.test.js:162`, y los snapshots de
   `caracterizacionCambioFisico` si no tienen reloj fijo. En `semanasNavegables.test.js` el límite de
   `fechaPermitida` se prueba con un HOY entre semana (miércoles 2/12), porque en domingo coincide con el viejo.
   Al final, grep de `diasDeVentana`, `semanasAtras`, `textoRango` y `radioDia(` en `__tests__` para no dejar ninguna.
