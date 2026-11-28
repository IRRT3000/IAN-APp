# Spec 035: Barra «Ocultar teclado» visible en Android

> Redactada por Claude Code el 2026-11-28, en el trabajo nocturno. Fallo visto dos veces en el emulador durante las Specs 031 y 033.

## 1. Problema
En Android, al escribir en Live Mode (peso o repeticiones) o en el formulario de sesión de estudio, el teclado tapa la parte de abajo de la pantalla. La barra «Listo / Ocultar teclado» queda detrás del teclado, igual que la franja de descanso de la Spec 031 cuando hay teclado. La única salida es la flecha del sistema.

Causa: con edge-to-edge (SDK 58) la ventana de un `Modal` no se encoge con el teclado. Los dos modales no usan `KeyboardAvoidingView`. La Spec 029 (INC-016) arregló lo mismo en Nutrición con `behavior="height"` en Android.

## 2. Requerimientos Funcionales
- **RF-1.** `LiveModeModal` y `SesionEstudioModal` envuelven su contenedor principal en `KeyboardAvoidingView` con `behavior` `padding` en iOS. En Android (`behavior` sin definir) el contenedor suma como `paddingBottom` la altura que tapa el teclado, que da el nuevo hook `useAlturaTecladoAndroid`.
  - Enmienda tras probar en el emulador: con `behavior="height"` el contenedor no encogía (Modal opaco con `statusBarTranslucent`).
  - La altura se mide como `altoPantalla − endCoordinates.screenY`, porque `endCoordinates.height` (268 dp) no incluye la barra de navegación y dejaba la barra medio tapada (el inset real del IME era de 292 dp).
- **RF-2.** Con el teclado abierto, la barra «Listo / Ocultar teclado» (y en Live Mode la franja de descanso, si hay cuenta) queda justo encima del teclado y se puede pulsar.
- **RF-3.** Sin teclado, el aspecto no cambia: la barra inferior fija sigue en la zona del pulgar.
- **RF-4.** No se suma `insets.bottom` al contenedor que encoge (lección de INC-016).

## 3. Fuera de alcance
- Otros modales con teclado que ya funcionan (Nutrición, Catálogo, Onboarding).
- Web (el `KeyboardAvoidingView` no hace nada allí).

## 4. Criterios de Aceptación
- **CA-1.** Tests: `alturaTapadaPorTeclado` con los datos medidos en el emulador; el hook sigue al teclado en Android y no escucha en iOS; los dos modales suman `paddingBottom` al abrir el teclado en Android (y vuelven a 0 al cerrarlo en Live Mode), con la barra «Ocultar teclado» presente.
- **CA-2.** `npm run gate` pasa; los tests de Live Mode (Specs 031) siguen en verde.
- **CA-3.** En el emulador Android: al escribir un peso en Live Mode se ve «Listo / Ocultar teclado» encima del teclado y al pulsarlo se cierra el teclado; con una cuenta de descanso activa, la franja también se ve. Lo mismo en el formulario de sesión de estudio. Sin teclado, Live Mode se ve igual que antes. Se borran los datos de prueba.
