# Plan: Spec 110, pantallas apretadas

Se implementa después de la Spec 107, que toca `BarraNavegacionInferior`. En los archivos largos, usa grep y lee solo rangos. No pases prettier sobre archivos completos.

## 1. Pestañas, solo icono (RF-1)
- Nueva función pura `utils/barraPestanas.js` (el archivo ya existe; añádela ahí):
  - `pestanasSoloIcono({ anchoVentana, escala, etiquetas })` devuelve un booleano.
  - Estima el ancho de cada etiqueta como `longitud × anchoMedioCaracter × tamañoFuente × escala` (con `anchoMedioCaracter` de unos 0,55 em) y lo compara con `anchoVentana / nPestañas − padding`.
  - Es más robusto que medir con `onLayout`, porque no parpadea.
- `BarraNavegacionInferior.jsx`:
  - usa `useWindowDimensions` y `useEscalaEfectiva`, que ya existe (Spec 103);
  - con `soloIcono`, no pinta el `Text` de la etiqueta y sube un poco el icono o lo centra;
  - quita `numberOfLines` cuando sí se pinta la etiqueta, porque la función ya garantiza que cabe.
- Con el zoom del navegador al 200 %, el ancho en CSS de la ventana se reduce a la mitad y `useWindowDimensions` lo refleja.

## 2. Tira de días (RF-2)
- `SelectorSemanal.jsx`:
  - cada celda de día tiene `minWidth` de 40 y sin `flex: 1` que la estreche;
  - la tira, que es un FlatList u horizontal, se desplaza;
  - el texto del rango (línea ~137) pierde `numberOfLines={1}` o pasa a 2.

  Antes de cambiar nada, revisa el layout actual para no romper el centrado a 390 px.

## 3. Chips (RF-3)
- `base/Chip.jsx:30`: quita `numberOfLines={1}` y añade `textAlign: 'center'`.
- Revisa que los grupos de chips tengan `flexWrap: 'wrap'`; empieza por los de Estudio y Físico.

## 4. Gráfica de peso (RF-4)
- `GraficaPeso.jsx`:
  - `lleveFecha(indice)`: una función pura nueva `cadaCuantasFechas({ puntos, anchoGrafica, escala })` decide el paso de modo que cada etiqueta tenga unos 44 px × escala.
  - La etiqueta de fecha mantiene `numberOfLines={1}` pero con un ancho suficiente, o usa la posición absoluta centrada en su punto con `width` fijo.
  - `Cifra`: con `anchoDisponible / 4 < umbral × escala`, la fila de cifras pasa a 2×2 (`flexWrap` con `width: '50%'`). Se quita `adjustsFontSizeToFit`, que en la web no funciona.
  - La fila de rangos (línea ~293) también pasa a `flexWrap` o pierde `numberOfLines`.

## 5. Hoy en el mapa (RF-5)
- `waterGlassEngine.js:171`: la paleta sale de `nivelDeTokens`. Busca los tokens de nivel en `theme/tokens`.
- Nueva función pura de contraste en `utils/contraste.js`, siguiendo WCAG: luminancia relativa de colores hex.
- Sube el fondo del nivel 1 hasta un contraste de 3:1 o más frente al nivel 0 y comprueba que los niveles 2–4 siguen aumentando. Si eso obliga a cambiar demasiado la paleta, añade solo al día de hoy un borde de contraste 3:1 (ya tiene `borderFocus`) y anótalo.
- La leyenda (`LeyendaNiveles`) usa la misma paleta.

## 6. Reducir movimiento en la web (RF-6)
- `movimiento.jsx`: en `iniciarSuscripcion`, si `Platform.OS === 'web'` y existe `window.matchMedia`:
  - lee `matchMedia('(prefers-reduced-motion: reduce)')`;
  - llama a `emitir(mql.matches)`;
  - escucha `change`.

  Comprueba antes en node_modules si RNW ya lo hace. Si lo hace, el fallo está en otro sitio, en la nota de `SeccionPantalla.jsx:55`, y hay que reproducirlo con Playwright usando `emulateMedia({ reducedMotion: 'reduce' })`.

## 7. Tests y cierre
- Tests puros:
  - `pestanasSoloIcono`
  - `cadaCuantasFechas`
  - `contraste`
  - `matchMedia` simulado
- Snapshots: hay que justificar los que cambien.
- `npm run gate`.
- Capturas en Chromium de las 3 configuraciones del apartado 4 de la spec.
- Video de 30 s o menos.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. RF-5, cómo se consigue el 3:1.** Hoy el nivel 0 (#121211) y el nivel 1 (#2C2B28) tienen un contraste de 1,32:1, y los bordes de los niveles 0 a 2 son el mismo #706D67. Subir solo el fondo del nivel 1 hasta 3:1 lo deja más claro que el nivel 2, y rehacer toda la escala junta los niveles 2, 3 y 4. **Decisión: no cambiar los fondos.**
  - Los días con nivel 1 o más llevan un **borde de actividad**: el color de acento salvia (`TOKENS.colors.accent`) o un token nuevo `heatmap.bordeActividad` con al menos 3:1 frente al fondo del nivel 0 y al fondo de la tarjeta.
  - El nivel 0 conserva su borde gris.
  - El día de hoy sigue con `borderFocus` y su grosor mayor. Si hoy tiene actividad, se combinan: borde de foco por fuera o anillo, a elegir y anotar. Lo importante es que hoy con actividad se vea distinto de hoy sin actividad.
  - La leyenda (`LeyendaNiveles`) muestra el mismo borde en los niveles 1 a 4.
  - Nuevo **CA-5**: una función de contraste comprueba 3:1 o más entre el borde de actividad y el fondo del nivel 0. Un test comprueba que una celda de nivel 1 lleva ese borde y una de nivel 0 no. Ningún `TINTA_NIVEL` cambia.
  - **Hay que avisar a ian:** su D2 hablaba de subir el nivel 1; esta solución cumple el objetivo (distinguir el día con registros) sin romper el orden de la paleta.
- **I2. `pestanasSoloIcono`.** Usar `escala = min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta)`, el tamaño y el peso reales de `etiquetaTab`, 0,55 em más el `letterSpacing` y un padding horizontal concreto. Test con «Nutrición» a 390 px (etiqueta visible con escala 1) y a 320 px con «Más grande» (solo icono).
- **I3.** El `indicador`, que hoy mide 56 px fijos, pasa a `width: Math.min(56, anchoPestaña − 4)`. Con 195 px de ancho CSS, ninguna pestaña se sale de la pantalla. CA-1 comprueba además que todas las pestañas están dentro de la vista.
- **I4. `SelectorSemanal`.**
  - `filaDias` pasa a `ScrollView horizontal` con `contentContainerStyle={{ flexGrow: 1 }}` y celdas con `flex: 1` y `minWidth: 40`.
  - Al cambiar de día o de semana, `scrollTo` centra el día elegido.
  - Al rango (:134-141) se le quita `numberOfLines`.
  - A 390 px el reparto sigue igual que hoy.
- **I5. `GraficaPeso`.**
  - `anchoGrafica` se mide con `onLayout` sobre `styles.grafica`, con un valor por defecto antes de medir.
  - `cadaCuantasFechas` tiene en cuenta `cruzaAnio`: unos 48 px por etiqueta con año y 40 sin él, multiplicados por la escala, con tope en `compacta`.
  - Las fechas pasan a posición absoluta, centradas bajo su barra y con ancho fijo. Las de los extremos se alinean hacia dentro, como en la Spec 030.
  - Las cifras pierden `adjustsFontSizeToFit`. Cuando el ancho medido entre 4 es menor que el ancho del título más largo («CAMBIO») a esa escala, pasan a una rejilla 2×2 con `flexBasis: '48%'` y `flexWrap`.
- **M6. RF-6.** RNW ya lee `prefers-reduced-motion`, así que no se añade otro `matchMedia`.
  - Primero se reproduce con Playwright usando `emulateMedia({ reducedMotion: 'reduce' })` y se mira si sale la nota de Configuración.
  - Solo si falla, se corrige `usePreferenciaMovimiento` (`leer`, `valorArranque`).
  - CA-6 pasa a ser: reproducción con Playwright más un test con `AccessibilityInfo` simulado.
- **M7. Chip.** El `Text` lleva `flexShrink: 1`, y el chip usa `minHeight`, sin alto fijo.
- **M8.** Las tareas 1 y 3 parten de la versión de `BarraNavegacionInferior` que dejó la Spec 107. Antes, revisar `git log` y `git diff`.
- **Tests con nombre:**
  - `barraPestanas.test.js`
  - `graficaPesoEtiquetas.test.js`
  - `contraste.test.js`
  - `heatmapBordeActividad.test.js`

  Los snapshots que cambien (barra, chips, mapa) se justifican en `tasks.md`.
- **Re-revisión (manda sobre B1).** No usar `TOKENS.colors.accent`: según la Spec 074, el salvia solo significa «meta cumplida». En su lugar va un token nuevo `heatmap.bordeActividad`, neutro y claro: #B5B2AB, que ya está en la paleta y da unos 8:1 frente a #121211. En el nivel 4 (fondo #EDEBE6) ese borde casi no se ve, pero el fondo ya distingue el día; queda anotado. En M8, «git diff» quiere decir leer el archivo tal como lo dejó la 107.
