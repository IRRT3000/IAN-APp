# Spec 299: modales sin cajas dentro

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió aplicar el mismo estilo directo, sin maquetas (grill-me 23). Las pestañas ya no tienen cajas, pero dentro de los modales y hojas siguen las cajas dentro de la caja de la hoja: paneles, «tarjetas» de métricas, bloques con fondo, insignias. La caja de la hoja (su contenedor) y los controles (campos, chips, botones, casillas) se quedan; lo decorativo de dentro se va.

## Regla
Dentro de una hoja o modal: sin bloques con `backgroundColor` de superficie (`surface`, `surfaceElevated`, `accentSubtle`, `badgeBg`, `dangerBg`) con borde o radio, salvo controles. Agrupar con títulos de sección y líneas finas; destacar con raya izquierda de 2 px (`borders.widthFocus`); cifras en columnas sin caja; insignias como texto pequeño.

## Qué cambia por archivo (estilos del inventario)
- **Parte A (Estudio y Entrenos)**
  - `SesionEstudioModal.jsx`: `panelNuevaMateriaEnLinea` (sin caja; su campo y sus pastillas siguen como controles), `contenedorPastillasComprension` y `contenedorInputMinutosManual` sin caja.
  - `DetalleSesionEstudioModal.jsx`: `tarjetaHero` sin caja (título grande), `badgeFechaHero`/`badgeEscuela`/`badgePersonal` como texto, `tarjetaMetrica` como columnas, `tarjetaSeccion` como sección con título.
  - `GestionMateriasModal.jsx`: `cajaFormulario` sin caja, `cajaVacia` como texto, `tarjetaMateria` como fila con línea fina, `badgeCategoriaItem` como texto.
  - `CalculadoraPesoModal.jsx`: `contenedorPastilla` y `tarjetaInput` sin caja (el campo lleva raya inferior como en el modo en vivo).
  - `entrenamientos/ModalProgresoEjercicio.jsx`: `ficha` sin caja (columnas).
  - `entrenamientos/HojaSesionEjercicio.jsx`: `cifra` sin caja (columnas).
  - `entrenamientos/HojaComoSeHace.jsx`: `seguridad` con raya izquierda.
- **Parte B (Nutrición, calendario y catálogo)**
  - `ModalAnalisisComida.jsx`: `contenedorFoto` sin marco de caja (la foto con su radio), `cajaMacro` como columnas, `bloqueDetallesIA` con raya izquierda, `bloqueError` como texto `danger` con icono.
  - `nutricion/estilosFormulario.js` (comida manual, meta, añadir reciente): `cajaMacro` como columnas, `bloqueError` como texto `danger` con icono.
  - `heatmap/DaySummaryModal.jsx`: `seccionVaso`, `contenedorDesglose`, `bloqueSoloLectura` sin caja (secciones con título y líneas finas), `iconoHabitoContenedor` sin fondo; `contenedorBarra` es la pista de una barra y se queda.
  - `CatalogoEjerciciosModal.jsx`: `tarjetaEjercicio` como fila con línea fina (miniatura, nombre, detalle), `miniTarjetaReciente` como chip suave (`surfaceElevated`, sin borde; es un control, exento de CA-1, y `surfaceInteractive` queda para el pulsado).

## Criterios de aceptación
- CA-1: en los estilos nombrados arriba no queda `backgroundColor` de superficie junto con borde completo o radio, salvo `contenedorBarra` (pista) y `contenedorFoto` (solo radio de la imagen, sin fondo ni borde). Las rayas usan `borderLeftWidth: borders.widthFocus`; las filas `borderBottomWidth: StyleSheet.hairlineWidth`.
- CA-2: el contenedor de cada hoja (`tarjetaModal`, `tarjeta`, `cabecera…`), los campos, chips, botones, casillas, interruptores y `botonCerrar` no cambian.
- CA-3: roles, nombres accesibles, `testID`, textos y acciones de cada modal no cambian (los mensajes de error siguen con su icono y su texto; no solo color).
- CA-4: sin hex ni números sueltos nuevos; tests y snapshots actualizados a propósito y anotados en `tasks.md`; `npm run gate` en verde.

## Fuera de alcance
- Alta / onboarding (Spec 300). Test que bloquee cajas nuevas (Spec 296).
- Cambiar el contenido o el orden de los modales.
