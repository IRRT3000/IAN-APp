# Plan — Spec 045

## Archivos
- **Nuevo `src/components/base/EntradaSuave.jsx`**: `Animated.View` con `entering={yaVista ? undefined : FadeInDown.duration(220).delay(retraso).easing(Easing.out(Easing.quad)).withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] })}`. El registro de claves vistas es un `Set` de módulo; la clave se marca en un efecto al montar (para que un re-render no la anime). Se exporta `__reiniciarEntradasParaTests`. Se añade a `base/index.js`.
- **`src/components/base/BarraProgreso.jsx`**: `useSharedValue` para la fracción y para «cumplida» (0/1); `useEffect` que las lleva al valor nuevo con `withTiming(300, Easing.out)` o directo si `usePreferenciaMovimiento().reducir`. Estilo animado con `width: \`${p * 100}%\`` y `backgroundColor: interpolateColor(c, [0, 1], [accentWhite, accent])`. Los `aria-*` siguen calculándose en JS.
- **Vistas**: envolver los bloques de RF-2 en `MenuBienvenida`, `EntrenamientosView` (dentro del `ListHeaderComponent`), `NutricionView` (cabecera de la lista) y `cambioFisico/renderCabeceraLista`.
- **Tests**: `__tests__/entradaSuave.test.js` (CA-1); ajustar `componentesBase.test.js` si el estilo del relleno pasa a animado (comprobar el valor final con el estilo resuelto de Reanimated en Jest).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- Sin `interpolateColor` (en el mock de Jest es un no-op): el color del relleno se elige en JS (`cumplida ? accent : accentWhite`) y solo se anima la anchura con `withTiming`. El cambio de color al cruzar la meta es instantáneo.
- CA-3 pasa a «snapshots regenerados con el diff justificado solo por el contenedor de `EntradaSuave`» (en el mock, `Animated.View` es un `View` más).
- La clave se marca en el primer render (inicializador de `useState`), no en un efecto, para que un remontaje inmediato bajo `ListHeaderComponent` no la anime dos veces.
- El fundido de 180 ms de `App.js` y la entrada de las tarjetas se suman en la primera carga: aceptado y anotado en CA-4.
- CA-1 incluye claves distintas y `__reiniciarEntradasParaTests`.

## Decisiones
- `FadeInDown` ya respeta `ReducedMotionConfig`; no hace falta otra rama.
- El `Set` de módulo vive lo que vive el proceso de la app: «primera vez en la sesión».

## Riesgos
- Reanimated en Jest: los estilos animados se resuelven con el valor inicial; si el test del color final falla, se comprueba el valor de la animación resuelta o se mockea `withTiming` como inmediato.
- Snapshots de caracterización de Físico: `EntradaSuave` añade un `View` animado alrededor del perfil (cambio de estructura). Se revisa el diff.
