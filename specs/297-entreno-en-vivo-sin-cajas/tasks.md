# Tareas de la Spec 297
- [x] «En curso» sin píldora (CA-1)
- [x] Ejercicio sin tarjeta ni insignias (CA-2)
- [x] Tabla y filas sin caja (CA-3)
- [x] Campos con raya inferior y foco salvia (CA-4)
- [x] «La última vez» y aviso de sugerencia con raya (CA-5)
- [x] Descanso como pestañas de texto (CA-6)
- [x] «Agregar serie» de texto (CA-7)
- [x] Tests y gate (CA-8)

## Notas de la implementación
- `TarjetaUltimaSesion`: «Repetir» pasa de `textInverse` a `textPrimary` en el estilo y en el `color` del icono «rotate-ccw». `botonSecundario` y `textoBotonSecundario` quedaron sin uso y se borraron.
- `AvisoSugerencia`: el botón «Usar lo de la última vez» (o la `accion`) es `Boton variante="secundario"` y conserva su fondo y borde a propósito. CA-5 solo quita la caja del aviso.
- Descanso: la opción inactiva lleva `borderBottomWidth: widthFocus` en `transparent` para que la fila no cambie de altura al elegir.
- `subtituloEjercicio` lleva `marginBottom: spacing.xs` porque `filaBadgesEjercicio` desapareció. `filaSerieHecha`, `badgeGrupo`, `badgeImplemento`, `filaBadgesEjercicio` y sus textos se borraron al quedar sin uso.
- `botonSecundarioAgregar` conserva su `minHeight: 48` literal (no es un número nuevo).

## Tests
- Nuevo: `__tests__/spec297EnVivoSinCajas.test.js` (CA-1 a CA-8).
- Revisados sin cambios (siguen en verde): `spec200CasillaSerie` (el círculo sigue siendo el primer ancestro con `borderWidth`), `anillosYLeyenda` (`inputSerie` sigue con `borderControl`), `liveModeArreglos` (Agregar serie ≥ 48 sin `height`), `heatmapV2` (sin hex ni rgba). Ningún test ni snapshot necesitó actualizarse.
