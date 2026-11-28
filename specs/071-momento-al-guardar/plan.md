# Plan — Spec 071

## Archivos
- **Nuevo `src/utils/momentoComida.js`** (puro): `momentoPorHora(fecha = new Date())`, con `getHours()`/`getMinutes()` locales. Reexporta `TIPOS_COMIDA` desde aquí para no importar el modal manual desde utilidades (`ModalComidaManual` lo importará de aquí y lo seguirá reexportando para no romper imports).
- **Nuevo `src/components/nutricion/SelectorMomento.jsx`**: props `valor`, `onCambiar`. Usa `Chip` de `base` (radiogroup con etiqueta «Momento del día» y `etiquetaAccesible` «Momento del día: X»).
- **`NutricionView.jsx`** (más de 500 líneas: grep y lectura por rangos):
  - se quitan el estado `tipoSeleccionado` y la fila de chips;
  - `handleGuardarComidaDesdeModal` usa `comidaNormalizada.tipo` (o la sugerencia, si no llega);
  - `ModalComidaManual` recibe `tipoInicial={momentoPorHora()}`;
  - `ModalAnalisisComida` recibe `momentoSugerido={momentoPorHora()}`, calculado al abrir: se guarda en el estado al abrir el modal para que no cambie mientras está abierto;
  - Recientes: `anadirReciente(plato)` abre `HojaAnadirReciente` (estado `{ plato, fecha }`) en lugar de `mostrarAlerta`; el guardado (con el candado `guardandoRecienteRef`) pasa a una función `confirmarReciente(tipo)`.
- **Nuevo `src/components/nutricion/HojaAnadirReciente.jsx`**: `ModalAccesible` transparente (patrón del modal manual y `estilosFormulario`), con el título «Añadir comida», el nombre y las kcal, el aviso del día si no es hoy, `SelectorMomento` y los botones «Cancelar» y «Añadir». Se cierra al guardar.
- **`ModalAnalisisComida.jsx`**:
  - se quita la etiqueta de la cabecera;
  - nueva prop `momentoSugerido` (por defecto `momentoPorHora()`); `tipoComida` se mantiene como alias para no romper tests (si llega, se usa como sugerencia);
  - estado `momento`, que arranca con la sugerencia; `SelectorMomento` en la revisión, encima de los macros o al final, antes de «Guardar»;
  - `onGuardar({ ...comidaSaneada, tipo: momento })`;
  - el prompt recibe la sugerencia.
- **`ModalComidaManual.jsx`**: el selector interno se sustituye por `SelectorMomento` para que se vea igual. `tipoInicial` ya existe.

## Tests
- `__tests__/momentoComida.test.js` (CA-1).
- `__tests__/momentoAlGuardar.test.js`: CA-2, CA-3 (con `jest.useFakeTimers({ now })` y `doNotFake` salvo `Date`, patrón de la Spec 061), CA-4 y CA-5.
- Se ajustan `nutricionV2`, `diasPasados` y `nutricionManualUI` (usan los chips viejos o la alerta de Recientes): ahora pulsan los chips de la hoja o del formulario. `feedbackResultados`, `analisisComidaTextos` y `analisisFotoYDescripcion` siguen usando `tipoComida`.

## Riesgos
- Las etiquetas accesibles cambian de «Tipo de comida: X» a «Momento del día: X»: hay que buscar con grep todos los tests que las usan.
- `ModalAccesible` dentro de Nutrición: solo se abre uno a la vez (la hoja se abre desde la lista, sin otro modal abierto).

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- Tests: además de `nutricionV2`, `diasPasados` y `nutricionManualUI`, se revisan `humoComponentes` (snapshots), `comidasRecientes`, `copiarComidas` y `anuncios`, y al final se hace un grep de «Tipo de comida».
- El nombre por defecto del análisis pasa a ser neutro («Comida analizada»), no «Cena analizado».
- El prompt dice «momento probable (sugerido por la hora): X», no «tiempo de comida: X».
- La hoja de Recientes se cierra antes de guardar (con el candado), para que una alerta de error no quede detrás en la web. Tiene `key` por apertura y la sugerencia se calcula al abrirla.
- Las sugerencias del modal manual y del de foto se guardan en el estado al abrirlos.
- Se limpian los imports que queden sin uso en `NutricionView`.
