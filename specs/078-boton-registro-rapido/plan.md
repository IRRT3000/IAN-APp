# Plan 078: Botón «+» de registro rápido

## Archivos
| Archivo | Cambio |
|---|---|
| `src/utils/registroRapido.js` (nuevo) | `DESTINOS_REGISTRO` y `destinoDeRegistro(tipo)`: dicen qué vista abre cada tipo y qué formulario marca. Funciones puras. |
| `src/utils/useSumarVaso.js` (nuevo) | Hook que se extrae de `TarjetaSiguienteAccion`: `{ sumarVaso, guardando }`, con candado, háptico, confirmación, anuncio y alerta. |
| `src/components/inicio/TarjetaSiguienteAccion.jsx` | Pasa a usar `useSumarVaso`, sin cambiar lo que hace. |
| `src/components/inicio/BotonRegistrar.jsx` (nuevo) | El botón flotante «+». |
| `src/components/inicio/HojaRegistro.jsx` (nuevo) | La hoja con sus 5 filas, sobre `ModalAccesible` transparente. |
| `src/components/MenuBienvenida.jsx` | Monta el botón y la hoja, recibe `onRegistrar` y suma hueco abajo. |
| `App.js` | `registroPendiente` y `navegar(vista)`, que borra la marca. Pasa `abrirAlEntrar` a Nutrición, Físico y Estudio. |
| `src/components/EstudioView.jsx` | `abrirAlEntrar` → `useState(() => Boolean(abrirAlEntrar))` para `modalSesionVisible`. |
| `src/components/NutricionView.jsx` (más de 500 líneas: grep y rangos) | `abrirAlEntrar` → estado inicial de `modalManual` `{ visible: true, comida: null }`. |
| `src/components/CambioFisicoView.jsx` (más de 500 líneas) | `abrirAlEntrar` → estado inicial de `modalPesoVisible`. |
| `__tests__/registroRapido.test.js` (nuevo) | CA-1 a CA-4. |

## Pasos
1. **`registroRapido.js`.** Mapa de tipos:
   - `comida`: `{ vista: 'nutricion', formulario: 'comida' }`;
   - `entreno`: `{ vista: 'tracker', formulario: null }`;
   - `peso`: `{ vista: 'fisico', formulario: 'peso' }`;
   - `estudio`: `{ vista: 'estudio', formulario: 'estudio' }`.

   `destinoDeRegistro` devuelve `null` con un tipo desconocido.
2. **`useSumarVaso(fechaHoy, onAguaSumada)`.** Mueve aquí el código actual de `sumarVaso` tal cual. La tarjeta lo usa y sus tests (`inicioConectado.test.js`, CA-3) siguen igual.
3. **`BotonRegistrar`.**
   - Usa `Pulsable` con `haptico="ligero"`, 56 × 56, `borderRadius` 28 y fondo `TOKENS.colors.accent`. El icono `plus` mide 24, en `onAccent`.
   - Va en `position: 'absolute'`, a la derecha (`TOKENS.spacing.lg`) y abajo, a `altoBarraPestanas(insets.bottom) + TOKENS.spacing.md`.
   - Tiene `accessibilityRole="button"` y `accessibilityLabel="Registrar algo"`.
4. **`HojaRegistro({ visible, onCerrar, onElegir, agua, fechaHoy, onAguaSumada })`.**
   - `ModalAccesible` transparente con `animationType="slide"` y `onRequestClose={onCerrar}`.
   - El fondo es un `Pressable` con `scrim` y la etiqueta «Cerrar». La tarjeta va abajo, con `surface`, radios superiores `lg` y padding inferior según `insets`.
   - Arriba, el título «Registrar» (rol de encabezado) y la X (44 pt).
   - Las filas salen de un arreglo y cada una es un `Pulsable` de `minHeight` 56. Comida, Entreno, Peso y Estudio llaman a `onCerrar()` y luego a `onElegir(tipo)`.
   - La fila del agua no es pulsable entera: lleva el texto del agua (`formatearCantidadAgua`) y un `Boton` pequeño «+ 250 ml» con `useSumarVaso`.
   - El contenido va en un `ScrollView` con `maxHeight` del 80 % de la ventana, para el 130 %.
5. **`MenuBienvenida`.**
   - Estado `hojaVisible`.
   - Monta `<BotonRegistrar/>` fuera del `ScrollView`: la raíz pasa a ser un `View` con `flex: 1` que envuelve el `ScrollView`, el botón y la hoja.
   - El `paddingBottom` del scroll suma 56 + `spacing.md`.
   - Prop nueva `onRegistrar(tipo)`.
   - El agua de la hoja sale del mismo `useAguaHoy` (`agua.ml`, `agua.meta`, `agua.fijarMl`), así que el anillo se actualiza.
6. **App.**
   - `const [registroPendiente, setRegistroPendiente] = useState(null)`.
   - `navegar = useCallback((v) => { setRegistroPendiente(null); setVistaActiva(v); }, [])`.
   - Se reemplazan los `() => setVistaActiva('x')` de las props de navegación y `onCambiarVista={setVistaActiva}` por `navegar`. La vuelta a Inicio tras el onboarding (línea ~245) también borra la marca.
   - `registrarRapido = (tipo) => { const d = destinoDeRegistro(tipo); if (!d) return; setRegistroPendiente(d.formulario); setVistaActiva(d.vista); }` se pasa a Inicio como `onRegistrar`.
   - Nutrición, Físico y Estudio reciben `abrirAlEntrar={registroPendiente === '<formulario>'}`.
7. **Vistas.**
   - Solo se usa el estado inicial (`useState(() => …)`), sin efectos (regla del compilador de React).
   - La vista se monta de nuevo al cambiar de pestaña, así que el formulario se abre al llegar. Si se queda en la pestaña, cerrarlo no lo reabre.
   - Nutrición con `abrirAlEntrar` usa la fecha de hoy: es su estado inicial.
8. **Tests** (`registroRapido.test.js`):
   - CA-4: tests puros de `destinoDeRegistro`.
   - CA-1 y CA-2: `MenuBienvenida` con `MonthBlock` simulado, como en `inicioConectado.test.js`.
   - CA-3: render de `EstudioView` y `NutricionView` con `abrirAlEntrar` y sin ella. `CambioFisicoView` solo si su arnés de snapshots lo permite; si no, `ModalAnotarPeso` visible con la marca.
   - CA-4 (la marca se borra al navegar): se comprueba en el emulador, porque App no tiene arnés de test.
9. **Gate, emulador y capturas** en `specs/078-boton-registro-rapido/capturas/`.

## Riesgos
- **Snapshots de `caracterizacionCambioFisico`:** con la prop nueva por defecto en `false` no cambian.
- **Botón flotante sobre la tarjeta de la semana o el mes:** se resuelve con el hueco extra del paso 5.
- **`useState(() => …)` y Fast Refresh:** no hay problema, porque solo importa al montar.

## Cambios tras la revisión del plan (1 ronda, Sonnet)
1. **Navegación pura (BLOQUEANTE).** App guarda un solo estado `{ vista, formulario }` con `useState({ vista: 'bienvenida', formulario: null })`. `registroRapido.js` exporta:
   - `navegarA(estado, vista)`: devuelve `{ vista, formulario: null }`;
   - `registrarRapido(estado, tipo)`: devuelve `{ vista, formulario }`, o el mismo estado si el tipo es desconocido.

   Jest prueba las dos. `vistaActiva` sale de ese estado. Al terminar, `grep setVistaActiva` en App.js debe dar 0 resultados.
2. **Confirmación con la hoja abierta.** La pastilla de `ConfirmacionGuardado` queda debajo del `Modal`. Por eso la hoja muestra, bajo la fila del agua, el texto «Sumaste 250 ml» con `accessibilityLiveRegion="polite"`, además de la cifra que cambia. CA-2 comprueba ese texto.
3. **Modal que se cierra y otro que se abre.** Al elegir una fila se llama directamente a `onRegistrar(tipo)`. Inicio, y con él la hoja, se desmonta al cambiar de vista, y la vista destino se monta con su modal abierto. Va bien en Android, que es la plataforma de prueba, y se verifica en el emulador (CA-5). En iOS presentar un modal mientras otro se cierra puede fallar; queda como riesgo anotado.
4. **CA-3 en Físico.** Se reutiliza el montaje de `caracterizacionCambioFisico.test.js` con `abrirAlEntrar`.
5. **Doble toque entre la tarjeta y la hoja.** El candado de `useSumarVaso` es de módulo: una variable compartida además del estado `guardando`, así que dos instancias no suman a la vez.
6. **Todas las navegaciones.** Pasan por `navegarA`: el `BackHandler` (l. 245), `onVolver` de Heatmap y `onCambiarVista`.
7. **Por qué la marca no reabre el formulario.** La marca solo se lee al montar, y la vista se monta de nuevo solo al cambiar de vista (la `key` de App). Volver a la pestaña pasa por `navegarA`, que la borra.
8. **Emulador.** Además, comprobar que la pastilla de confirmación no choca con el «+» al volver a Inicio.
9. **Accesibilidad.** «+ 250 ml» mide 44 dp o más. La fila del agua pasa a dos líneas al 130 %, con el texto arriba y el botón abajo, si no cabe. El título «Registrar» recibe el foco al abrir.
10. **Snapshots.** No hay snapshots de `MenuBienvenida` (se comprobó con grep).
