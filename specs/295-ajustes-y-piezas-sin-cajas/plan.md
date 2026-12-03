# Plan de la Spec 295

Dos partes. `PanelConfiguracionLateral.jsx` (1757 líneas): grep y rangos (estilos 1217-1700).

## Parte A: piezas comunes (CA-3 a CA-9)
1. `base/EstadoVacio.jsx` `contenedor` (62): quitar `borderWidth`, `borderStyle`, `borderColor`, `borderRadius`; conservar padding vertical con tokens.
2. `base/BannerHistorial.jsx` `banner` (39): quitar fondo, borde y radio; `borderLeftWidth: TOKENS.borders.widthFocus`, `borderLeftColor: C.borderStrong`, `paddingLeft: spacing.md`, `minHeight` igual.
3. `entrenamientos/FranjaDescanso.jsx`: `franjaIncrustada` (80) sin `borderWidth`/`borderRadius`; `boton` (94) sin borde ni radio, `minHeight`/`minWidth` 44, texto `textPrimary`. `franjaTerminada` igual (es el aviso de fin). Revisar `spec132y133` (paddingHorizontal 16 / 8 compacta: se conserva).
4. `entrenamientos/TarjetaResumenRutina.jsx` (71): `<Tarjeta>` → `View` con mismo `testID`, `borderLeftWidth: borders.widthFocus` `borderStrong`, `paddingLeft: spacing.md`.
5. `base/BotonBorrar.jsx` `boton` (88): sin `backgroundColor`, `borderWidth`, `borderColor`, `borderRadius`; texto e icono `C.danger`; `minHeight: touchTarget.minSize`. La variante deshabilitada con `textMuted` para que se distinga (era una nota pendiente).
6. `base/CifraHeroe.jsx` (37): en la rama no pulsable, añadir `role="text"` solo en web (`Platform.OS === 'web'`), sin cambiar nativo.
7. `entrenamientos/FranjaMetaCumplida.jsx` (152-168): `franja` sin `backgroundColor` ni radio; la píldora `accent` (167) pasa a texto `accent`.
8. Tests Parte A: nuevo `__tests__/spec295AjustesSinCajas.test.js` (CA-3 a CA-9, estáticos con el extractor de bloques de `spec297EnVivoSinCajas` y renders donde ya hay test de la pieza). Actualizar a propósito: `spec166Vacios`, `componentesBase`, snapshots `caracterizacionCambioFisico` y `humoComponentes` si cambian, `spec132y133`, `tokensV2`, `celebracionMeta`. Gate.

## Parte B: Ajustes (CA-1, CA-2)
9. `configuracion/SeccionAreasDia.jsx` (187), `SeccionBorrarDatos.jsx` (88), `SeccionInforme.jsx` (105), `SeccionPantalla.jsx` (157), `SeccionRecordatorios.jsx` (233), `SeccionRecordatoriosHabito.jsx` (387), `SeccionRespaldo.jsx` (261): `tarjeta` sin fondo, borde, radio ni padding de caja (conservar `marginBottom`); donde hay varias filas, separar con `borderBottomWidth: StyleSheet.hairlineWidth` `borderSubtle` (patrón `filaVibraciones`).
10. `PanelConfiguracionLateral.jsx`: `tarjetaSonidos` (1234), `tarjetaPasaporte` (1293), `gridMetricasPasaporte` (1346, columnas sin caja con sus divisores verticales quitados), `cabeceraGemini` (1217, fila con chevron, `minHeight: touchTarget.minHeight`), `tarjetaEstado` (1398), `capsulaMascaraClave` (1457, texto monoespaciado sin caja), `microBadgeKeystore` (1476, texto `caption` `textSecondary`), `tarjetaAiStudio` (1627), `capsulaSeguridad` (1684, raya izquierda), `mensajeExito/Error/Info` (1566-1574, sin panel; icono y color de texto igual), `haloLed*` e `iconoMensajeCirculo*` sin fondo si son decorativos. `cajaInputClave` (1505): raya inferior 2 px `borderControl`, sin fondo ni radio. `botonCerrar`, `botonEliminar` y los controles igual.
11. Tests Parte B: ampliar `spec295AjustesSinCajas` (CA-1, CA-2, CA-10). Revisar y actualizar a propósito `configuracionPantalla`, `configuracionV2`, `spec114Configuracion`, `escala4pt`, `anillosYLeyenda` si fija `cajaInputClave`. Gate.

## Riesgos
- `BotonBorrar` se usa en 6 sitios: el cambio es visual; nombres y acciones igual.
- Snapshots: se actualizan solo si el cambio es el esperado, anotándolo.
