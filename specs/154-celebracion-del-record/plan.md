# Plan — Spec 154

1. `entrenamientos/FranjaMetaCumplida.jsx` (y el aviso de Live Mode que la usa): valores compartidos de escala/opacidad con `withSequence(withTiming, withSpring)`.
2. Contador de la cifra con `useDerivedValue` + texto animado; chispas como 6–8 `Animated.View` absolutas (sin librerías nuevas).
3. Unificar el háptico del récord en Live Mode (uno solo) y ajustar `__tests__/avisoRecord.test.js`.
4. Tests `__tests__/spec154CelebracionRecord.test.js`.
5. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Háptico único al asentarse:** `FranjaMetaCumplida` recibe `onAsentado` y el háptico se mueve allí: `comprobarRecord` (`EntrenamientosView.jsx` ~620-640) deja de llamar a `vibrarExito` y pasa a `vibrarExito` solo desde `onAsentado`. Se quita la guarda `if (!reducirMovimiento)` (Spec 151): con «Quitar animaciones» se vibra igual, porque la preferencia de hápticos ya la controla `haptics.js` (`sinHapticos()`). Si Live Mode dispara además `vibrarEjercicioCompletado` en el mismo guardado, se omite cuando hay récord. Se ajusta `__tests__/avisoRecord.test.js`.
- **Contador:** se extiende `base/ContadorAnimado.jsx` (Spec 075) con props `desde` (valor inicial, por defecto 0) y `duracion` (por defecto 400); no se crea `CifraAnimada`. Lo comparten la 154 y la 156.
- **Movimiento reducido:** con `reducir` de `usePreferenciaMovimiento` (`utils/movimiento.jsx`), los valores compartidos arrancan en su estado final, no se montan las chispas y el contador muestra el valor final. La escala nueva (0.92 → 1.12 → 1) sustituye a la actual (0.9 → 1); se actualizan los tests que fijen la anterior.
