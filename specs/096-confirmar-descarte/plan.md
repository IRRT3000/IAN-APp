# Plan — Spec 096

1. **Emisor** `src/utils/dialogoApp.js` (mismo patrón que `confirmacionGuardado.js`)
   - `pedirDialogo({ titulo, mensaje, botones })` asigna un `id` creciente. Si nadie escucha todavía, lo deja en `pendientes`.
   - `suscribirDialogo(fn)` entrega primero los pendientes y luego los vacía.
   - Funciones puras:
     - `indiceBotonInicial(botones)`: el de cancel; si no hay, el último; si la lista está vacía, −1.
     - `indiceBotonEscape(botones)`: el de cancel; si hay un solo botón, 0; si no, −1.

2. **`mostrarAlerta`** (`src/utils/alertUtils.js:17-45`): en la web llama a `pedirDialogo`. Se quitan `window.confirm` (l. 27) y `window.alert` (l. 39), y se actualiza el JSDoc. La rama nativa no cambia.

3. **`src/components/base/DialogoApp.jsx`** (no se exporta en `base/index.js`)
   - Guarda una `cola` en el estado y muestra `actual = cola[0]` con `<ModalAccesible visible transparent animationType="fade" onRequestClose={alEscape} onShow={enfocarInicial}>`.
   - Aspecto:
     - fondo `scrim`;
     - tarjeta `surfaceElevated` con `radii.md`, `borderDefault`, `padding: lg` y ancho máximo de 400.
   - Accesibilidad:
     - `role="alertdialog"` y `aria-modal`;
     - `aria-labelledby` y `aria-describedby` con ids de `useId()` puestos como `nativeID`;
     - el título lleva `accessibilityRole="header"`.
   - Botones:
     - son `Pressable` propios con las variantes de `Boton.jsx:20-26`;
     - `minHeight: TOKENS.touchTarget.minSize`, `accessibilityRole="button"` y `accessibilityLabel` igual a su texto;
     - el `ref` va en el botón inicial.
   - `responder(i)`: primero `setCola(p => p.slice(1))` y después `onPress` dentro de `try/finally`. `alEscape` llama a `responder(indiceBotonEscape)`; si el índice es −1, solo cierra.
   - Foco: se pone en `onShow`, después de `enfocarDialogo` (INC-015). Si cambia `actual.id` con el diálogo visible, se vuelve a enfocar en `requestAnimationFrame`.
   - Sin región viva. Escala de 4 pt.
   - Montaje en `App()`, justo después de `<RegionAnuncios />` (buscarlo por ancla), sin condición de Live Mode.

4. **Hook** `src/utils/useConfirmarDescarte.js`
   - `pedirCierre` (con `useCallback`): si no hay cambios, llama a `onCerrar`; si los hay, abre `mostrarAlerta` con «Seguir editando» (cancel) y «Descartar» (destructive, llama a `onCerrar`).
   - Exporta `TEXTOS_DESCARTE` con los textos de `LiveModeModal.jsx:342-345`. Live Mode no se toca.

5. **Formularios**
   - El estado «inicial» es una foto tomada al abrir, con `useState(() => …)` o fijada al abrir. Nunca se lee `ref.current` en el render. El cierre después de guardar sigue llamando a `onCerrar` directo.

   | Archivo | Cómo se calcula `hayCambios` | Dónde se usa `pedirCierre` |
   |---|---|---|
   | `ModalComidaManual.jsx` | inicial de l. 61-72 | `cerrar` (l. 211) = `escaneando ? volver : pedirCierre`; Cancelar (l. 347) |
   | `ModalAnalisisComida.jsx` | `estadoModal !== 'preparacion' \|\| descripcion.trim()` | l. 169, 199 y 405 |
   | `ModalMetaNutricion.jsx` | los valores frente a los iniciales, más el agua tocada y distinta | l. 169, 187 y 279 |
   | `cambioFisico/ModalAnotarPeso.jsx` | — | l. 52 y 93 |
   | `cambioFisico/ModalPesoObjetivo.jsx` | — | l. 52 y 86 |
   | `SesionEstudioModal.jsx` | inicial de l. 49-70, más la materia nueva | l. 213 y 225 |
   | `GestionMateriasModal.jsx` | — | l. 123 y 130 |
   | `CatalogoEjerciciosModal.jsx` | `inicialCrear` guardado en `abrirModalCrear` (l. 193-197) | l. 425 y 442 |
   | `entrenamientos/NotaEjercicio.jsx` | `borrador !== (nota ?? '')` | Cancelar (l. 140) |

   - `GestionMateriasModal`: al descartar se limpian los dos formularios.
   - `CatalogoEjerciciosModal`: `onCerrar` hace `setSubModalVisible(false)`.
   - `NotaEjercicio`: al descartar se llama a `cancelar`.

6. **Tests**
   - Nuevos:
     - `__tests__/dialogoApp.test.js`: CA-2 a CA-5 y CA-7. Con `Platform.OS = 'web'` durante la llamada, restaurado en `afterEach`, y un doble de `ModalAccesible` que expone `onRequestClose` en un `testID`.
     - `__tests__/useConfirmarDescarte.test.js`: CA-8.
     - `__tests__/confirmarDescarteFormularios.test.js`: CA-9 y CA-10, con `jest.spyOn(Alert, 'alert')`.
     - `__tests__/sinAvisosNavegador.test.js`: CA-1.
   - Ajustes justificados:
     - `alertUtils.test.js:47-108`: la parte web.
     - `notaEjercicioUI.test.js:90-99`.
     - `pesoRapido.test.js:86-95`.
     - Revisar con grep los tests que pulsan «Cancelar» o la X después de escribir: `comidaPorTexto`, `codigoBarrasUI`, `metaNutricionModal`, `metaDiariaCompleta`, `tecladoModales`, `analisisFotoYDescripcion` y `datosSeguros`.
     - `configuracionWeb.test.js`.

7. **Verificación en la web**
   - Con Escape aparece el diálogo encima del formulario y el foco está en «Seguir editando».
   - Tab no se sale del diálogo.
   - Al descartar, el foco vuelve a quien abrió el formulario.
   - «Eliminar clave» usa el diálogo de la app.

8. **Cierre**
   - `npm run gate`, `tasks.md` y revisión de código.
   - MEMORY: añadir a «Alertas» que en la web se usa `<DialogoApp/>` y que el descarte va por `useConfirmarDescarte`.
   - TROUBLESHOOTING: actualizar INC-012.
   - Pendiente: el onboarding, después de la 095.

## Ajustes tras la revisión (v2)
- **B1, foco al descartar:**
  - `responder(i)` no ejecuta el `onPress` en el mismo lote. Guarda la acción en `accionPendienteRef`, cierra el diálogo (`setCola(p => p.slice(1))`) y la ejecuta cuando el diálogo ya salió de la pila de `gestorModales`. Para eso usa un efecto que observa `actual?.id` y llama a `requestAnimationFrame(() => { accion?.() })`, con `cancelAnimationFrame` en el cleanup. Ese `onPress` se ejecuta siempre, aunque el componente se desmonte.
  - Defensa extra en `gestorModales.cerrar`: si el `focoPrevio` ya no está conectado (`isConnected === false`), el foco va al `focoPrevio` del modal que queda arriba, o al opener original cuando la pila se vacía.
  - Test: en la web, un formulario con un botón que lo abre; escribir, Escape, «Descartar»; `document.activeElement` es el botón que lo abrió. Si jsdom no lo permite, se comprueba que `gestor` recibe el orden correcto (primero se cierra el diálogo y después el formulario), y se verifica a mano en Metro.
- **M1 y M2, valores iniciales:**
  - `ModalAnotarPeso`: compara con `aTexto(pesoInicial)` y con el momento del día congelado al montar (`useState(() => obtenerEstadoHoraInicial().momentoDia)`).
  - `ModalPesoObjetivo`: compara con `aTexto(metaActual)`.
  - `GestionMateriasModal` sigue montado con `visible`. Crear compara con vacío y editar con la materia de la prop `materias`, por id. Al cerrar se limpian los dos formularios.
- **M3:** en `ModalMetaNutricion`, `hayCambios` sale de un `useState(() => …)` nuevo con los valores iniciales y el agua inicial. No se lee `inicialesRef` durante el render.
- **M4:** `DialogoApp` inicializa la cola con los pendientes en `useState(() => tomarPendientes())`, y la suscripción del efecto solo añade los avisos nuevos. Así no hay setState síncrono en el efecto.
- **M5:** se cancela el `requestAnimationFrame` del reenfoque en el cleanup.
- **M7:** `NotaEjercicio` no es un modal (va dentro de Live Mode). Atrás y Escape los maneja Live Mode con su propia confirmación, que ya pregunta. Solo se cubre «Cancelar».
- **Menor de la re-revisión:** si `DialogoApp` se desmonta antes del frame, el cleanup de desmontaje ejecuta en el momento la acción pendiente en lugar de perderla. Si hay otro diálogo en cola, la acción corre con el siguiente ya abierto. Es un caso raro y se acepta.
