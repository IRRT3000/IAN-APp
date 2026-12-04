# Spec 311: Android, última milla (arreglos probados en el emulador)

## Por qué
Cuarta pasada en Android (PC de Ian, 360 dp, 2026-12-04): tras la Spec 308 siguen cuatro fallos solo de Android. Los arreglos de CA-1 a CA-4 ya se probaron en local en el emulador y funcionaron (capturas 330–343 en la PC de Ian); aquí se aplican con test.

## Criterios de aceptación
- **CA-1 Anillos completos siempre.** En `inicio/AnillosDelDia.jsx`, la cifra y la meta van dentro de un solo `Text` (la meta como `Text` anidado con su estilo, precedida de un espacio), en lugar de dos `Text` hermanos en una fila. Así la meta no se recorta al volver a Inicio desde otra pestaña y, si no cabe, baja de línea entera. Los nombres accesibles no cambian.
- **CA-2 Borde completo en «Nombre del plato».** En `ModalComidaManual.jsx`, el borde del campo del nombre lo dibuja un `View` que envuelve al `TextInput` (el `TextInput` sin borde), para que Android dibuje el lado derecho también cuando el texto se desplaza.
- **CA-3 La barra de pestañas no sube sobre el teclado.** En `BarraNavegacionInferior.jsx`, solo en Android, la barra no se pinta mientras el teclado está abierto (listeners `keyboardDidShow`/`keyboardDidHide` con limpieza). iOS y web igual.
- **CA-4 La bandeja de fotos de Físico se ve.** En `CambioFisicoView.jsx`, al pasar de 0 a 1 o más fotos seleccionadas, la lista se desplaza hasta la bandeja («N/10 fotos», miniaturas y «Continuar a báscula y hora») usando su posición medida con `onLayout` (no un desplazamiento fijo), y queda por encima de la barra fija.
- **CA-5 Detalles.** (a) En la ventana de báscula, el botón de IA se lee entero en una línea a 360 dp (texto «Analizar con IA», o la fila de botones en columna). (b) En la fila de cifras de Entrenos con cardio, los valores quedan alineados entre sí aunque la etiqueta «Kilos movidos» ocupe dos líneas (etiqueta abajo del valor, o valores alineados por la base).
- **CA-6** Solo tokens; `spec296` en verde; test `__tests__/spec311AndroidUltimaMilla.test.js` (con `Platform.OS` y `Keyboard` simulados donde haga falta); tests y snapshots actualizados a propósito anotados en `tasks.md`; `npm run gate` en verde.
