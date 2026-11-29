# Plan: Spec 108, accesibilidad I

Implementar después de la Spec 107, que toca `ModalAccesible.jsx`. Para los archivos largos (`LiveModeModal`, `OnboardingBienvenidaModal`, `SesionEstudioModal`, `EntrenamientosView`, `NutricionView` y `CatalogoEjerciciosModal`), usa grep y lee solo rangos. No pases prettier sobre archivos completos.

## 1. AvisoError (RF-1)
- `src/components/base/AvisoError.jsx`: props `mensaje` y `style`. Si no hay mensaje, devuelve null.
  - Es un `View` con `accessibilityRole="alert"` y `aria-live="assertive"`, con el icono `alert-circle` (con `aria-hidden` o `importantForAccessibility="no"`) y un `Text` con el mensaje.
  - Usa los estilos de `LiveModeModal` (`bannerError` y `textoError`) para que se vea igual.
  - Se exporta desde `components/base/index.js`.
- Sustituye los bloques de error en:
  - `LiveModeModal.jsx:830-840`;
  - `OnboardingBienvenidaModal.jsx:140-143`;
  - `SesionEstudioModal.jsx` (busca los bloques de error general alrededor de las líneas 320 y 452);
  - `entrenamientos/ModalCardio.jsx` (el error que acompaña a `anunciarError` en la línea 89).
- Del resto de los sitios con `anunciarError(`, revisa si su error visible ya tiene `role="alert"`. Si no lo tiene, pásalo a `AvisoError` o añade el rol. Los sitios son: `ModalAnalisisComida`, `ModalComidaManual`, `ModalMetaNutricion`, `EditorRutina`, `ModalCompartirEntreno`, `TarjetaCheckin`, `EscanerCodigo`, `useAccionesMetas`, `useAccionesOnboarding` y `useSumarVaso`. Si el error se muestra con `mostrarAlerta`, no hace falta nada. Anota la lista en `tasks.md`.
- Los errores por campo, como el texto rojo bajo un input, pueden quedarse con `aria-describedby`. Para no duplicar anuncios, solo se convierte el bloque general.

## 2. Catálogo vacío (RF-2)
- `CatalogoEjerciciosModal.jsx:~436`: el contenedor del texto vacío lleva `accessibilityLiveRegion="polite"` y `role="status"`. En la web, comprueba que RNW lo traduce a `aria-live`; si no, usa `aria-live="polite"`.

## 3. Foco en cardio (RF-3)
- `ModalCardio.jsx`: refs de los campos (actividad, nombre de otra actividad, minutos y distancia). Tras `validarCardio` con errores, enfoca el primero que falla, en orden, con `ref.current?.focus?.()` dentro de un `setTimeout(…, 0)`.

## 4. Diálogos con nombre (RF-4)
- `ModalAccesible.jsx`: a `enfocarDialogo()` se le añade una función pura y exportada, `enlazarTitulo(dialogo, { etiqueta, crearId })`:
  - busca `[role="heading"]`;
  - si lo encuentra, le asigna un id si no tiene y pone `aria-labelledby` en el diálogo;
  - si no, y hay `etiqueta`, pone `aria-label`.
  - Se llama en `onShow`, antes de mover el foco.
- La prop `etiqueta` es opcional. Se quita de las props antes de pasarlas a `Modal`, también en nativo.
- Encabezados:
  - en `CatalogoEjerciciosModal`, la sesión en vivo y «Nueva sesión» de `SesionEstudioModal`, el título visible lleva `accessibilityRole="header"`;
  - si alguno no tiene título visible, se le pasa `etiqueta` a `ModalAccesible`;
  - `DialogoApp` debe tener ya un título con rol de encabezado; compruébalo.

## 5. Foco de respaldo y casos concretos (RF-5)
- `gestorModales.js`: un parámetro inyectado nuevo, `obtenerRespaldo`. En `cerrar`, si no hay `destino`, usa `obtenerRespaldo()`. Si es enfocable, le pone `tabindex="-1"` cuando haga falta y le da el foco.
- `ModalAccesible.jsx`: `obtenerRespaldo` devuelve el primer `[role="heading"][aria-level="1"]` visible dentro de `#root`. Si no lo hay, el primer `[role="heading"]`. Hay que comprobar qué `aria-level` pone hoy `EncabezadoPantalla`, porque la Spec 109 arreglará los niveles; mientras tanto vale el primer heading visible.
- Casos concretos, cada uno se reproduce antes en Chromium:
  - **Guardar un ejercicio (D1).** Tras guardar en `EntrenamientosView`, al cerrarse la sesión en vivo, el foco va a la tarjeta del ejercicio guardado. Usa un `nativeID` o `testID` con el id del registro y enfoca ese nodo en la web, con `tabindex="-1"`. Si no se encuentra, usa el respaldo.
  - **«Entrar a IXN».** Lo cubre el respaldo. Compruébalo.
  - **«Ver año».** Si es un modal, el título lo resuelve el punto 4. Si no lo es, enfoca su título al abrirlo.
  - **Borrar con `AvisoDeshacer`.** En la web, al aparecer el aviso, el foco va a su botón «Deshacer».
  - **Pulsar «Deshacer».** El foco va al elemento restaurado por `nativeID`, si quien lo usa lo pasa, o al respaldo.
  - **Cronómetro de Estudio.** `BarraCronometroEstudio` enfoca «Pausar» al empezar a contar, solo en la web y solo cuando el arranque lo hizo el usuario, no al montar con un cronómetro que ya corría.

## 6. Nombres accesibles (RF-6)
- `NutricionView.jsx:681-690`: las etiquetas pasan a «Foto de la comida: escanear con la cámara» y «Manual: registrar comida a mano, sin foto».
- `nutricion/TarjetaAgua.jsx:~141`, y también `inicio/TarjetaSiguienteAccion.jsx` y `inicio/HojaRegistro.jsx`: el botón «+ 250 ml» se lee «+ 250 ml: sumar 250 mililitros de agua». Comprueba que el texto visible exacto queda al principio.
- `EntrenamientosView.jsx:784-789`: «Empezar ejercicio» y «Añadir ejercicio al …».
- Revisa con grep el resto de `etiqueta=` y `accessibilityLabel=` de los botones con `texto=` en las cinco vistas. Corrige los que no empiecen por el texto visible y anótalos.
- Test: una utilidad de test que recorra los botones de las vistas renderizadas en RNTL y compare `accessibilityLabel` con el texto visible.

## 7. Tests y cierre
- Tests de cada RF y `npm run gate`.
- Verificación en Chromium con Playwright:
  - roles `alert`;
  - `aria-labelledby`;
  - `document.activeElement` en los casos de RF-5.
- Video de 30 s como máximo, con el foco visible pasando por un error y un diálogo.
- En `tasks.md`, la lista de comprobación para que ian haga la pasada con TalkBack (D2).

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. Respaldo de foco (`gestorModales`).**
  - `body` y `documentElement` cuentan como no enfocables (`enfocable` devuelve false), tanto al guardar `focoPrevio` como al elegir el destino.
  - Si aún quedan modales abiertos y no hay destino, el foco va al título del modal de arriba, nunca a `#root`, que está inerte.
  - Si la pila queda vacía, `obtenerRespaldo` se llama de forma diferida (`setTimeout` 0, con un reintento a 100 ms).
  - Se exporta un helper `enfocarRespaldo()` desde `ModalAccesible.jsx` (o `utils/focoRespaldo.js`), que lo usan también los casos de abajo.
  - **Selector:** el primer `[role="heading"]` visible dentro de `#root`. Visible significa sin ningún ancestro con `aria-hidden="true"` ni `inert`, y con `offsetParent` distinto de null. No se exige `aria-level`, porque RNW solo lo pone si se pasa la prop; eso es de la 109.
  - Test con `activeElement = body`.
- **B2. Errores por campo.**
  - `ModalCardio` y `SesionEstudioModal` no tienen un bloque general: sus errores son `Text` por campo.
  - Nuevo componente `TextoErrorCampo` (en `base/`): es un `Text` que solo en la web lleva `role="alert"`.
  - Sustituye los `Text` de error por campo de `ModalCardio` (`:156-198`) y `SesionEstudioModal` (`:320`, `:452`, `:478`), y los de otros formularios que llamen a `anunciarError` sin bloque con rol.
  - `AvisoError` se queda para los bloques generales (`LiveModeModal` y el alta).
  - Para que un mismo mensaje se vuelva a anunciar en otro intento de guardado, quien lo usa pasa una `key` que cambia con cada intento (un contador `intentoGuardado`).
- **B3. Sin anuncios dobles en nativo.** `AvisoError` y `TextoErrorCampo` llevan `role="alert"` y `aria-live` solo con `Platform.OS === 'web'`. En nativo se queda solo el `anunciarError` que ya existe.
- **B4. Deshacer.** Se mantiene la decisión de la Spec 094: el foco no se mueve a la cápsula. El problema real es que, al borrar, el botón que borró se desmonta y el foco cae a `body`.
  - Tras borrar, quien muestra el aviso llama a `enfocarRespaldo()` (diferido) y el aviso se anuncia como hoy.
  - Tras pulsar «Deshacer», `AvisoDeshacer` llama a `enfocarRespaldo()` (diferido), así que no hace falta `nativeID` del elemento restaurado.
  - Se ajustan RF-5 y CA-5: el destino es el título de la pantalla.
  - Hay que localizar los llamadores que borran con aviso de deshacer (grep `mostrarDeshacer` o equivalente en `utils/deshacer`). Si cabe, se hace en un solo sitio, el suscriptor del aviso en la web.
- **I6. Foco tras guardar un ejercicio (D1).**
  - La tarjeta del ejercicio lleva `nativeID={\`entreno-${item.id}\`}` en la web.
  - Tras guardar y cerrarse la sesión en vivo, `EntrenamientosView` enfoca ese nodo con `setTimeout` (100 ms y un reintento a 300 ms), después del `cerrar` del gestor, que devuelve el foco a «Empezar ejercicio».
  - Si no aparece (por ejemplo, porque el `FlatList` no lo montó), lo deja en «Empezar ejercicio», que ya es un destino válido.
- **I7. «Ver año»** navega a otra pantalla (`MenuBienvenida.jsx:354`), no es un modal.
  - Su manejador llama a `enfocarRespaldo()` diferido tras navegar.
  - La etiqueta pasa a empezar por «Ver año» y entra en la lista de RF-6.
- **I8. Cronómetro.**
  - `EstudioView.jsx:~434`: un ref `arranqueUsuarioRef` se activa en el manejador de iniciar.
  - `BarraCronometroEstudio` recibe la prop `enfocarPausa`, y la limpia la vista después de usarla.
  - Hay que confirmar que `BotonIcono` reenvía el `ref` (con `forwardRef`); si no, añadirlo.
  - Solo en la web.
- **I9. Etiquetas que hay que corregir (RF-6 y CA-6):**
  - `TarjetaAgua.jsx:141`: «+ 250 ml: añadir un vaso de agua»;
  - `HojaRegistro.jsx:107-108`: «250 ml: sumar un vaso de agua»;
  - `TarjetaSiguienteAccion.jsx:27`: la etiqueta empieza por `accion.texto`;
  - «Empezar ejercicio» (`EntrenamientosView.jsx:784-789`);
  - «Ver año»;
  - la Foto y el Manual de Nutrición.
  - Cada uno con su caso en el test.
- **I10.** Antes de tocar `ModalAccesible.jsx` y `gestorModales.js`, vuelve a leerlos, porque la Spec 107 los cambió. `etiqueta` se extrae en la rama nativa y en la web.
- **Menores.**
  - Si `AvisoError` cambia el aspecto del banner del alta, se justifica el snapshot.
  - La lista de `tasks.md` revisa el componente que muestra el error de cada hook, no el hook.
  - Los sitios que ya tienen el rol (`ModalAnalisisComida:261`, `ModalPesoObjetivo:89`, `ModalAnotarPeso:105`, `EscanerCodigo:186` y `ModalComidaManual:312`) se anotan sin acción.
  - Los diálogos con título asíncrono pasan `etiqueta`.
  - `DialogoApp` queda fuera de RF-5, porque no usa el gestor.
  - RF-3: si la actividad es un grupo de radios, el foco va a su primer radio.
  - RF-2: la región `polite` debe existir siempre, también con resultados (montada vacía), para que el cambio se anuncie.
- **Re-revisión.** `enfocarRespaldo()` actúa solo en la web. Si hay modales abiertos, enfoca el título del modal de arriba, como en B1. Tras «Deshacer» el destino es el título de la pantalla (CA-5 actualizado).
