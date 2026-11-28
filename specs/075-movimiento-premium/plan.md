# Plan — Spec 075

## Archivos
- **`src/services/haptics.js`**:
  - `vibrarToqueLigero()` con `Haptics.selectionAsync`, un límite de 80 ms (marca de tiempo del módulo), nada en la web y nada si `preferenciasHapticos.activos === false`;
  - la preferencia vive en el objeto de preferencias compartido (`sonidos.js`: `leerPreferencias`/`CLAVE_PREFERENCIAS`), como `hapticos` (por defecto `true`), con una caché en memoria y una suscripción (patrón de `preferenciaMetaSemanal`).
- **Nuevo `src/services/preferenciaHapticos.js`**: `cargarHapticos`, `guardarHapticos` y `suscribirHapticos`. Viaja en el respaldo porque las preferencias ya viajan.
- **`src/components/base/Pulsable.jsx`**: prop `haptico`; en `onPressIn` llama a `vibrarToqueLigero()` si `haptico === 'ligero'` y no está `disabled`.
- **`src/components/base/Boton.jsx`**: `haptico="ligero"` en `primario`. `Tarjeta` tocable: buscar con grep si existe `onPress` en `Tarjeta`; si no, lo aplican quienes usen `Pulsable` (fuera de esta spec).
- **Nuevo `src/components/base/ContadorAnimado.jsx`**:
  - `useSharedValue` con `withTiming(valor, { duration: 400, easing: Easing.out(Easing.cubic) })`;
  - `useAnimatedReaction` sobre `Math.round` → `runOnJS(setTexto)` solo si cambia el entero;
  - con «reducir», `setTexto(valor)` directo;
  - `formato` opcional (función), estilo y `accessibilityLabel` del padre (se pinta con `Texto`).
- **`src/components/base/Metrica.jsx`**: si `animar` y el valor es numérico (string de dígitos), pinta `ContadorAnimado`; si no, el `Text` de siempre.
- **Nuevo `src/components/base/ConfirmacionGuardado.jsx`** y **`src/utils/confirmacionGuardado.js`** (un emisor de módulo):
  - `mostrarConfirmacion(texto)`;
  - el componente, montado una vez en `App.js` encima de la barra de pestañas, escucha y anima con `entering`/`exiting` de Reanimated (`ZoomIn` con resorte / `FadeIn` si se reduce);
  - `pointerEvents="none"`, `accessibilityElementsHidden` (el anuncio ya lo hace quien guarda);
  - abajo, con `bottom: altoBarraPestanas + spacing.md`.
- **Llamadas**: `NutricionView` (al guardar desde el modal, el manual y el reciente) y el guardado de peso en Físico (grep `abrirModalPeso` / guardado del peso en `useAccionesCambioFisico`).
- **`BarraProgreso`**: `useEffect` sobre `cumplida`; al pasar de `false` a `true`, la opacidad del relleno hace `withSequence(0.7, 1)` (sin repetir mientras siga cumplida).
- **`PanelConfiguracionLateral`**: el interruptor «Vibraciones» junto a «Sonidos de la interfaz» (mismo patrón, leer por rangos).

## Tests
- `__tests__/movimientoPremium.test.js`: CA-1 a CA-4, con `expo-haptics` simulado, `jest.useFakeTimers` y la preferencia de movimiento simulada (patrón de `movimiento.test.js`).
- `configuracionV2`: el interruptor «Vibraciones».

## Riesgos
- `runOnJS` en Reanimated 4: comprobar si sigue disponible o si hay que usar `scheduleOnRN` (grep en `node_modules/react-native-reanimated`).
- Jest y Reanimated: el mock de `setupComponentes` ya resuelve las animaciones; los contadores se comprueban con su etiqueta accesible.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 1 BLOQUEANTE)
- **Contador probable (BLOQUEANTE).** Se mantiene en el hilo de UI: `useAnimatedReaction` + `runOnJS` (existe en Reanimated 4.7.1; `scheduleOnRN` no está en el mock de Jest). Con el mock, `useAnimatedReaction` no hace nada, así que CA-2 comprueba la etiqueta accesible final, el texto final con «reducir movimiento» y que el texto inicial es el de partida. El avance real se comprueba en el emulador.
- **Alcance de «Vibraciones».** El interruptor apaga **todos** los hápticos de la app (pulsación, éxito, error, celebraciones), que es lo que espera quien lo apaga. La comprobación va en `haptics.js` (una función común `hapticosActivos()`). La preferencia se carga al arrancar (junto a `inicializarSonidos` en `App.js`) y se vuelve a leer tras restaurar un respaldo (como `recargarMetaSemanal`).
- **Confirmación de guardado.** Calcula su posición con `altoBarraPestanas(insets.bottom)` de `utils/barraPestanas.js` y `useSafeInsets`. Se monta en `App.js` solo cuando la barra de pestañas se ve (no en Live Mode); los modales a pantalla completa la tapan, lo cual es correcto.
- **`Tarjeta`** ya usa `Pulsable` con `onPress`: lleva `haptico="ligero"` directamente.
- **Pulso de la barra.** Se usa una `ref` con el valor anterior de `cumplida`, para pulsar solo al pasar de `false` a `true` (nunca al montar). El test espía `withSequence`. No se usa `withRepeat`, así que la regla estática de `movimiento.test.js` no cambia.
