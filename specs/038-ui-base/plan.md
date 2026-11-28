# Plan — Spec 038

## Archivos
- **`src/theme/tokens.js`**: valores de `diseno.md` §2. Tipografía nueva en `typography` (display, title1, title2, headline, body, callout, caption, label, metricXL, metricL, metricM). Alias v1 = spread del nuevo + su `color` v1 (`hero` blanco, `subtitle`/`labelCategory`/`metricLabel` en textSecondary nuevo, `title`/`metricValue` blanco). `label` lleva `textTransform: 'uppercase'`; `metric*` llevan `fontVariant: ['tabular-nums']`.
- **Nuevos en `src/components/base/`** (un archivo por componente, sin lógica de negocio):
  - `Pulsable.jsx` interno: `Pressable` con escala 0.97 animada (Reanimated) salvo con movimiento reducido (`usePreferenciaMovimiento`), y estilo según `pressed`. Lo usan Boton, Chip y Tarjeta con `onPress`.
  - `EncabezadoPantalla.jsx` (usa `useSafeInsets` para `paddingTop`; prop `sinInsetSuperior` para vistas que ya lo aplican).
  - `Tarjeta.jsx`, `EncabezadoSeccion.jsx`, `Metrica.jsx`, `FilaMetricas.jsx` (usa `useWindowDimensions().fontScale`), `Boton.jsx`, `Chip.jsx`, `EstadoVacio.jsx`, `BannerHistorial.jsx` (fecha con `etiquetaFecha`), `BarraProgreso.jsx`.
  - `index.js` con los exports.
- **`BarraNavegacionInferior.jsx`**: reescritura de estilos y render según §4; se quita la pastilla deslizante y la medición. El indicador activo hace opacidad/escala 0.9→1 en 160 ms con Reanimated (instantáneo con movimiento reducido).
- **`SelectorSemanal.jsx`**: estilos según `TiraSemana`; se elimina `fechaCorta` del render (se conserva en el cálculo por si algún test lo usa) y el texto «HOY».
- **`paddingBottom: 110`**: `MenuBienvenida`, `EntrenamientosView`, `NutricionView`, `HeatmapView`, `cambioFisico/estilosParte1` y Estudio (`insets.bottom + 140` y el `bottom + 68` del botón). Se localizan con `grep` y se cambian por rangos.
- **Tests nuevos**: `__tests__/tokensV2.test.js` (CA-1, CA-3) y `__tests__/componentesBase.test.js` (CA-2), con `test-utils/setupComponentes`.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet)
- **BLOQUEANTE resuelto:** `surfaceInteractive` se queda en `#222222` (v1). Con `#262626`, `textMuted` daba 4.4:1 y fallaba `contrasteTokens.test.js`. Ese test suma los pares nuevos: `accent` sobre canvas, surface, surfaceElevated y accentSubtle, y `textInverse` sobre accent y accentWhite.
- **CA-4 redefinido:** no había tests de render de la barra ni de la tira. Se añaden en `__tests__/barraYTiraV2.test.js`: roles tab/radio, `aria-selected`/`aria-checked`, «9+» desde 10, sin «HOY» ni «22/11», pulsar llama a `onCambiarVista` / `onSeleccionarFecha`.
- **Accesibilidad estática:** `Pulsable` se añade a `ENVOLTORIOS_TACTILES` de `accesibilidadEstatica.test.js`, así cada uso exige rol y nombre. `Pulsable` reenvía las props con spread. `Chip` lleva `aria-checked` literal. Nada de `accessibilityState`.
- **Fórmula única de la barra:** nuevo `src/utils/barraPestanas.js` con `altoBarraPestanas(insetsBottom) = TOKENS.touchTarget.barHeight + Math.max(insetsBottom, 8)`. La usan la barra y el botón fijo de Estudio (`bottom: altoBarraPestanas(insets.bottom) + 12`). Las listas usan `TOKENS.layout.bottomBarClearance + insets.bottom`, que siempre es mayor.
- Snapshots que cambian: `caracterizacionCambioFisico`, `caracterizacionOnboarding` y `humoComponentes`. Hex `#0A0A0A` que quedan en `CatalogoEjerciciosModal` y `DetalleSesionEstudioModal`: se limpian en sus fases.

## Decisiones
- La vista no cambia de estructura en esta fase: lo visible es el cambio de paleta, radios, barra y tira. Así los snapshots cambian solo en estilos.
- `Pulsable` centraliza la micro-interacción de presión (diseno §6.1) para que las fases siguientes no la repitan.
- Estudio coloca su botón fijo en `bottom: barHeight + insets.bottom + 12` con la barra anclada.

## Riesgos
- Cambiar `radii.md` de 14 a 12 y `lg` de 20 a 16 afecta a toda la app; es el efecto buscado.
- Barra anclada: la altura total cambia; se revisa el hueco al final de cada lista en el emulador.
- Los snapshots de caracterización cambian en masa por colores; se revisa el diff por muestreo (solo líneas de estilo).
