# Plan — Spec 040

## Archivos
- **`src/components/EntrenamientosView.jsx`** (≈1100 líneas, por rangos):
  - Render principal (≈líneas 555–720): `EncabezadoPantalla` (con `sinInsetSuperior`, porque `App.js` ya aplica el inset), `SelectorSemanal`, `BannerHistorial`, tarjeta resumen con `FilaMetricas`, `Boton` primario, `EncabezadoSeccion` y `FlatList` con `EstadoVacio`. Se quitan la fila de acciones antigua y la pastilla del conversor (el estado `calculadoraVisible` y el modal se quedan sin uso y se borran).
  - Resumen: `useMemo` sobre `entrenamientosFecha` con `series` (suma de `Number(series)`) y `volumen` (suma de `Number(volumenTotal)`).
  - Fechas legibles con `etiquetaFecha` (subtítulo «Sábado, 28 de noviembre», sección con el día sin año).
  - `TarjetaEntrenamientoItem`: nuevo render v2 según RF-5; `CapsulaBorradoSeguro` conserva su lógica y etiquetas, con estilos v2.
  - `ultimaSesion` con `useMemo([entrenamientos, ejercicioActivo?.nombre, registroEditando])` y prop a `LiveModeModal`.
  - Estilos: se reescriben los de las piezas tocadas y se borran los que queden sin uso.
- **`src/components/LiveModeModal.jsx`** (≈1000 líneas, por rangos):
  - Prop `ultimaSesion = null`; `tablaSinTocar`, `mostrarUltima` y `repetirUltimaSesion` según el plan de la Spec 036 (cancela el debounce, `setSeries`, `persistirDraftInmediato`, háptico y anuncio).
  - Render de `TarjetaUltimaSesion` tras la tarjeta del ejercicio.
  - `placeholder` por fila desde `ultimaSesion.series[idx]` en modo normal y `placeholderTextColor={TOKENS.colors.textMuted}`.
  - Estilos v2 de cabecera, tarjeta del ejercicio, tabla e inputs (solo valores de estilo; sin cambiar estructura de la barra inferior, INC-017).
- **`src/components/entrenamientos/TarjetaUltimaSesion.jsx`**: ya existe (036); se revisan sus estilos contra la v2.
- **Tests**: nuevo `__tests__/entrenosV2.test.js` (CA-1, CA-2) y `__tests__/repetirUltimaSesionUI.test.js` (CA-3, CA-4). En `editarEjercicioUI.test.js` solo cambia la consulta `Sesión del ${ayer()}` por la fecha legible.

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- La acción de búsqueda solo aparece hoy (en un día pasado llevaría a registrar en pasado, fuera de alcance).
- La insignia «Récord» conserva la etiqueta accesible «Nuevo récord personal» en un solo nodo.
- El volumen del resumen se deriva de las series (`seriesDeRegistro`, peso × reps) y se formatea con `formatearKg`.
- Live Mode usa `metricM` (22) en los campos y no `metricL` (34) de `diseno.md`: con tres columnas y letra al 130 % el número grande no cabe.
- `repetirUltimaSesion` no depende del efecto de carga: fija las series y las guarda en el borrador; el efecto solo vuelve a correr si cambian `visible`, el ejercicio, `draftInicial` o la edición, y la vista no cambia `draftInicial` durante la sesión (test de CA-3).
- `TarjetaUltimaSesion` pasa a tipografía y espaciado de tokens. Se borran `calculadoraVisible`, su import y su modal de la vista.

## Decisiones
- La cápsula de borrado se mantiene (deshacer queda fuera de alcance) para no tocar la lógica de borrado en esta fase.

## Riesgos
- Archivos grandes: se edita por rangos con anclas exactas.
- La barra inferior absoluta de Live Mode (INC-017): no se toca su estructura.
- Live Mode es un modal a pantalla completa: su fondo pasa a canvas `#000`.
