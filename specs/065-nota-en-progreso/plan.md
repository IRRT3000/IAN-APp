# Plan — Spec 065

## Archivos
- **`src/components/entrenamientos/ModalProgresoEjercicio.jsx`**:
  - Estado `nota` (texto o null).
  - Un `useEffect([visible, nombreEjercicio])` que, con `visible`, llama a `cargarNotasEjercicio()` y se queda con `mapa[normalizarNombre(nombreEjercicio)]?.texto`. Se protege con una bandera `vigente` en el cleanup del efecto.
  - Cuando hay nota, se pinta debajo del `<Text style={styles.titulo}>`, dentro del mismo bloque de cabecera: un `View` horizontal con `accessible` y `accessibilityLabel={`Nota: ${nota}`}`, el icono `edit-3` (14) y el texto.
  - Estilo `nota` con `typography.callout` (o `caption`), color `textSecondary` y `marginTop: spacing.xs`, solo tokens.
- **Tests**: nuevo archivo `__tests__/notaEnProgreso.test.js`, montado como `progresoEjercicioUI.test.js`, con AsyncStorage simulado y la nota sembrada con `guardarNotaEjercicio`.
  - Añadir el modal a `tokensV2` o a `escala4pt` si ya está en esas listas. Si no lo está, no se añade.

## Riesgos
- Si el efecto pone el estado y lint marca la regla `react-hooks/set-state-in-effect`, se hace como en `NotaEjercicio`: el `setState` va dentro del `then` de la promesa, que está permitido.
