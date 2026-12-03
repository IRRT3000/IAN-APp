# Plan de la Spec 299

Dos partes. Archivos de más de 500 líneas (`SesionEstudioModal`, `CatalogoEjerciciosModal`, `ModalAnalisisComida`, `GestionMateriasModal`, `DaySummaryModal` si aplica): grep y rangos; líneas del inventario como guía.

## Parte A
1. `SesionEstudioModal.jsx`: `panelNuevaMateriaEnLinea` (~852), `contenedorPastillasComprension` (~938), `contenedorInputMinutosManual` (~1015): quitar fondo, borde y radio; conservar paddings con tokens. `inputNombreMateria` y `pastillaCategoria` (controles) igual; si el campo de minutos tenía la caja en el contenedor, la caja pasa al campo como raya inferior 2 px `borderControl`.
2. `DetalleSesionEstudioModal.jsx`: `tarjetaHero` (~274) sin caja; `badgeFechaHero` (~309), `badgeEscuela/Personal` (~296/300) como texto `caption` (`textSecondary`, la categoría con su color de texto actual si lo tiene); `tarjetaMetrica` (~334) en columnas sin caja (patrón de Físico); `tarjetaSeccion` (~371) como bloque con `EncabezadoSeccion` o título y sin caja.
3. `GestionMateriasModal.jsx`: `cajaFormulario` (~552) sin caja; `cajaVacia` (~651) como texto; `tarjetaMateria` (~673) fila con `borderBottomWidth: hairlineWidth` `borderSubtle`; `badgeCategoriaItem` (~703) texto; `botonAccionMateria` (~727) se queda como botón (control) si tiene rol button.
4. `CalculadoraPesoModal.jsx`: `contenedorPastilla` (~283), `tarjetaInput` (~312) sin caja; el campo con raya inferior.
5. `ModalProgresoEjercicio.jsx` `ficha` (~447), `HojaSesionEjercicio.jsx` `cifra` (~164): sin caja, en columnas.
6. `HojaComoSeHace.jsx` `seguridad` (~111): raya izquierda `borders.widthFocus` (`warning` o `borderStrong`, el color de texto que tenga), sin fondo.
7. Test nuevo `__tests__/spec299ModalesSinCajas.test.js` (estático con el extractor de `spec297EnVivoSinCajas`: los estilos de la Parte A sin `backgroundColor` de superficie + borde/radio; contenedores de hoja intactos) y renders mínimos donde ya haya test del modal. Actualizar a propósito los que fallen (candidatos: `escala4pt`, `tokensV2`, tests de estudio/sesión/materias/calculadora) y anotarlos. Gate.

## Parte B
8. `ModalAnalisisComida.jsx`: `contenedorFoto` (~506) sin fondo ni borde (radio solo en la imagen); `cajaMacro` (~627) columnas; `bloqueDetallesIA` (~647) raya izquierda; `bloqueError` (~591) texto `danger` con icono, sin fondo ni borde; `fotoMiniatura` (~611) solo radio.
9. `nutricion/estilosFormulario.js`: `cajaMacro` (~79) columnas; `bloqueError` (~105) como en 8.
10. `heatmap/DaySummaryModal.jsx`: `seccionVaso` (~393), `contenedorDesglose` (~429), `bloqueSoloLectura` (~551) sin caja, separadas con línea fina o título; `iconoHabitoContenedor` (~444) sin fondo. `contenedorBarra` (~417) igual.
11. `CatalogoEjerciciosModal.jsx`: `tarjetaEjercicio` (~661) fila con línea fina; `miniTarjetaReciente` (~852) `surfaceInteractive` sin borde (chip suave, 44 de alto).
12. Ampliar `spec299ModalesSinCajas` con la Parte B; actualizar a propósito los que fallen (`analisisFotoYDescripcion`, `nutricionManualUI`, `heatmapV2`, `catalogo*`, snapshots) y anotarlos. Gate.
