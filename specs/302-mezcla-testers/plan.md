# Plan de la Spec 302

Dos partes, cada una con su commit. Archivos de más de 500 líneas (`EntrenamientosView`, `NutricionView`, `MenuBienvenida`, `SesionEstudioModal`): grep y rangos.

## Parte A
1. **CA-1** `EntrenamientosView.jsx`: localizar los tres atajos (grep `Rutinas`, `Cardio`, `Catálogo` cerca de `variante="fantasma"`) y pasarlos a `variante="secundario"` `tamano="mediano"`; la fila con `gap: TOKENS.spacing.sm` y `flexWrap: 'wrap'` si no lo tiene.
2. **CA-2** `inicio/TarjetaSiguienteAccion.jsx:36`: `variante="secundario"` en el botón de acción.
3. **CA-3** `MenuBienvenida.jsx:626-631`: añadir `icono` a cada entrada de `filasPendientes` y pasarlo a `FilaLista` (~734, prop `icono` que ya existe).
4. **CA-4** `inicio/TarjetaCheckin.jsx` (~179-199): `animo` sin `borderBottomWidth`/`borderBottomColor`, con `backgroundColor: C.surfaceInteractive` y `borderRadius: TOKENS.radii.md`; `animoElegido: { backgroundColor: C.accentWhite }`; `textoElegido: { color: C.textInverse }` (lo usan número y nombre). `SesionEstudioModal.jsx` (~940): `opcionComprension` con fondo `surfaceInteractive` y `borderRadius: TOKENS.radii.md` (en vez de `sm`); `opcionComprensionActiva` y su texto activo ya son `accentWhite`/oscuro: comprobar que el texto activo sea `textInverse`. Comprobar `minHeight` (44 o `touchTarget`).
5. **CA-5** `SelectorSemanal.jsx`: nuevo estilo `celdaSeleccionada` (`backgroundColor: accentWhite`, `borderRadius: radii.md`) aplicado a la `Tocable` cuando `seleccionado`; `textoSeleccionado` pasa a `textInverse`; `puntoSeleccionado` a `textInverse`; `indicadorSeleccionado` a `transparent`. `indicadorHoy` igual.
6. Añadir a `__tests__/fixtures/cajasPermitidas.json` las cajas nuevas que detecte `spec296` (motivo «control: chip de opción» o «control: día elegido»).
7. Test `__tests__/spec302Mezcla.test.js` con CA-1 a CA-5 (renders de `TarjetaSiguienteAccion`, `TarjetaCheckin`, `SelectorSemanal`; estático de estilos donde el render sea caro, con el extractor de `spec297EnVivoSinCajas`). Actualizar a propósito los que fallen (candidatos: `spec294InicioSinCajas`, `spec292EntrenosSinCajas`, `spec287CabeceraEncogible`, tests del selector semanal y del check-in, `caracterizacion*`) y anotarlos en `tasks.md`. Gate.

## Parte B
8. **CA-6** `NutricionView.jsx` (~1046): sustituir el `Text` de `linea-macros` por un `View` `accessible` con el mismo `testID` y `accessibilityLabel={etiquetaMacros}`, en fila con tres columnas (`flex: 1`): `Text` nombre corto (`caption`, `textSecondary`), `Text` cifra (estilo `cifraMacro` actual) más el exceso como hoy, y `BarraProgreso` (`valor={total}`, `meta={meta}`; sin meta, sin barra). Las columnas con `importantForAccessibility="no-hide-descendants"`/`accessibilityElementsHidden` para no leerse dos veces; la barra sin `etiquetaAccesible` propia si eso la oculta (ver `BarraProgreso`).
9. **CA-7** `NutricionView.jsx` (~1236): quitar la línea `momentoVacio` y su estilo si queda sin uso; título del momento vacío con estilo `tituloMomentoVacio` (`textSecondary`).
10. **CA-8** `EntrenamientosView.jsx` (~1332): `vistaPrevia` fuera; `boton` = planes en casa para quien empieza (igual que hoy) y si no `{ icono: 'list', texto: 'Elegir una rutina', onPress: abrirRutinas }`.
11. **CA-9** `base/BotonIA.jsx`: prop `detalleSinClave = DETALLE_FILA_SIN_CLAVE` usada en la `FilaIA` sin clave (~255); `estudio/TarjetaPlanRepaso.jsx:81` pasa `detalleSinClave` con su mismo `detalle`.
12. Ampliar `spec302Mezcla` con CA-6 a CA-9; actualizar a propósito los que fallen (candidatos: `spec293NutricionSinCajas` y otros de `linea-macros`, `spec166Vacios`, tests de Entrenos vacío y de `BotonIA`) y anotarlos. Gate.
