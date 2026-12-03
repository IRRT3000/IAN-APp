# Plan de la Spec 297

Una sola parte. `LiveModeModal.jsx` tiene 2376 líneas: grep y rangos (render 1485-2003, estilos 2006-2376).

1. **`badgeLiveMode`** (2038-2046): quitar `backgroundColor`, `borderRadius`, `borderWidth`, `borderColor` y el padding horizontal de caja; texto en `textSecondary`. El punto (`puntoLiveAnimado`) igual (CA-1).
2. **Cabecera del ejercicio** (1557-1591, estilos 2073-2110): `tarjetaEjercicioActivo` sin fondo, borde, radio ni padding de caja (dejar `marginBottom` del ritmo actual). Sustituir los dos `View` de insignia (1559-1568) por un `Text` `subtituloEjercicio` (`caption`, `textMuted`) con `[grupo, implemento].filter(Boolean).join(' · ')`; borrar `badgeGrupo`, `badgeImplemento`, `filaBadgesEjercicio` y sus textos si quedan sin uso (CA-2).
3. **Tabla** (2119-2191): `tablaSeries` sin `backgroundColor`, `borderRadius`, `borderWidth`, `borderColor` ni padding de caja. `filaSerie`: `borderBottomWidth: StyleSheet.hairlineWidth`, `borderBottomColor: borderDefault`. `filaSerieHecha`: sin fondo ni radio (si queda vacío, quitarlo y su uso en 1665) (CA-3).
4. **Campos** (2218-2236 y 1698-1766): `inputSerie` sin `backgroundColor`, `borderRadius`, `borderWidth`; con `borderBottomWidth: TOKENS.borders.widthFocus`, `borderBottomColor: C.borderControl`. Estilo nuevo `inputSerieFoco` (`borderBottomColor: C.accent`) aplicado cuando `campoActivo` es ese campo de esa fila (el estado ya existe). `inputSerieInvalido`: solo `borderBottomColor: C.danger`, sin fondo. Mantener el nombre `inputSerie` (lo lee `anillosYLeyenda`) (CA-4).
5. **`TarjetaUltimaSesion.jsx`** (123-153): `tarjeta` sin fondo, borde completo ni radio; `borderLeftWidth: TOKENS.borders.widthFocus`, `borderLeftColor: C.borderStrong`, `paddingLeft: spacing.md`. `boton`/`botonSecundario` sin fondo, borde ni radio, `minHeight: touchTarget.minSize`, texto `textPrimary` con su icono. **`AvisoSugerencia.jsx`** `caja` (35) igual que `tarjeta` (CA-5).
6. **Descanso** (2251-2280): `opcionDescanso` sin fondo, borde ni radio; `minHeight: touchTarget.minSize`; texto `textSecondary`. `opcionDescansoActiva`: sin fondo; `borderBottomWidth: borders.widthFocus`, `borderBottomColor: accent`; su texto `textPrimary`. Roles y estados iguales (CA-6).
7. **«Agregar serie»** (2340): `botonSecundarioAgregar` sin `backgroundColor`, `borderRadius`, `borderWidth`, `borderColor`; `minHeight` 48 (`touchTarget.minHeight`) (CA-7).
8. **Tests**: nuevo `__tests__/spec297EnVivoSinCajas.test.js` (renderiza `LiveModeModal` como `spec200CasillaSerie`, y comprobaciones de estilos y estáticas de bloques de `StyleSheet`, como `spec292EntrenosSinCajas`) para CA-1 a CA-8. Revisar y actualizar a propósito si fallan: `spec200CasillaSerie` (31-43, busca el primer ancestro con `borderWidth` desde «1»: con `tablaSeries` sin borde debe seguir encontrando el círculo), `anillosYLeyenda` (275-310), `liveModeArreglos` (236-278), `spec275` (TarjetaUltimaSesion), `spec132y133`, `heatmapV2`, `escala4pt` si incluye estos archivos. Anotarlos en `tasks.md`.
9. `npm run gate`.

## Riesgos
- `spec200CasillaSerie` sube desde el número hasta el primer ancestro con `borderWidth`: el círculo debe seguir siendo ese ancestro.
- `anillosYLeyenda` exige que el bloque `inputSerie` contenga `borderControl` y no `borderDefault/Strong/Subtle`.
