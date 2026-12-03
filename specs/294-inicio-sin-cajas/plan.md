# Plan de la Spec 294

Dos partes. `MenuBienvenida.jsx` (898 líneas): grep y rangos (render 646-880, estilos 884-897).

## Parte A: frase, «Hoy te falta», constancia y orden (CA-1, CA-2, CA-3, CA-6)
1. **`src/utils/pendientesHoy.js`**: `pendientesDeHoy({areas, entrenoHoy, comidasHoy, faltaAnimo, faltaSueno})` → array de claves en orden fijo, filtrado por `areas.includes(...)` (claves de área: las que ya usa `useAreasActivas`; comprobar nombres reales para entreno y comida). Test puro.
2. **`MenuBienvenida.jsx`**: calcular `entrenoHoy` y `comidasHoy` con los datos que ya usan los anillos (318-416) y `faltaAnimo`/`faltaSueno` (603-605). Pintar `Seccion titulo="Hoy te falta" testID="hoy-te-falta"` con `FilaLista` (paso CA-2) después de la frase; `onPress`: entreno → `onIrAFitnessTracker`, comida → `onIrANutricion`, ánimo/sueño → `irACheckin`. La última fila con `ultima`.
3. **Orden** (667-799): anillos, `TarjetaSiguienteAccion`, «Hoy te falta», constancia (con su meta), tarjeta del día (con su `onLayout` de `yCheckinRef` igual), mes.
4. **`inicio/TarjetaSiguienteAccion.jsx`**: `<Tarjeta>` → `View`; texto `headline`; acción `Boton variante="fantasma"` (mismo texto, icono y manejador); «Resumen del día» igual.
5. **`inicio/TarjetaConstancia.jsx`**: quitar `<Tarjeta>` exterior (165-168) y la del vacío (83); la zona pulsable `plana` se queda. Título «Constancia» como texto de sección (`EncabezadoSeccion` o el texto que ya tenga).
6. **`inicio/MetaSemanalConstancia.jsx`**: `bloque` sin `borderTop`; `opcion` sin fondo, borde ni radio, `minHeight`/`minWidth` 44; `opcionActiva` con `borderBottomWidth: borders.widthFocus`, `borderBottomColor: accent` y texto `textPrimary` (la inactiva con raya transparente para no saltar).
7. Tests Parte A: nuevo `__tests__/spec294InicioSinCajas.test.js` (`pendientesDeHoy`, CA-1, CA-2, CA-3, CA-6). Actualizar a propósito `spec158InicioCuatroBloques` (orden) y lo que falle; anotarlo. Gate.

## Parte B: tarjeta del día y mes (CA-4, CA-5)
8. **Tarjetas del día** (`inicio/TarjetaConsejoDelDia.jsx`, `TarjetaConsejoSinClave`, `TarjetaCheckin.jsx`, `TarjetaRegreso`, `TarjetaSemanaPasada`, `TarjetaDescubrimientos`; buscar dónde viven): `<Tarjeta>` → `View` con el mismo `testID`. Consejo de IA: línea «✦ Consejo del día» (`DestelloIA` + `caption` `accent` o `textSecondary`) encima del texto; esqueleto sin caja.
9. **`TarjetaCheckin`**: `animo` sin fondo, borde ni radio; `animoElegido` con raya de 2 px `accent` y texto `textPrimary` (inactivo con raya transparente). Número en Barlow (tamaño ≥ 20 ya lo elige solo) y etiqueta debajo igual.
10. **`heatmap/MonthBlock.jsx`** `contenedorMesCompleto`: sin `backgroundColor`, `borderWidth` ni radio cuando `anchoCompleto`. `contenedorMes` sin cambios.
11. Tests Parte B: ampliar `spec294InicioSinCajas` (CA-4, CA-5, CA-7 estático de lo tocado); actualizar a propósito `heatmapV2` si fija `contenedorMesCompleto`, y lo que falle. Gate.

## Riesgos
- `spec164UnaAccion`: la acción de la frase pasa a `fantasma`, sigue un solo primario («Registrar»).
- `irACheckin` hace scroll a la tarjeta del día: sigue funcionando porque la tarjeta conserva su `onLayout`.
