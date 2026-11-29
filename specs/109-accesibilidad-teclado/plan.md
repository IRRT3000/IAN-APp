# Plan: Spec 109, accesibilidad II

Se implementa después de la Spec 107, que toca `BarraNavegacionInferior`. Para los archivos largos (`SesionEstudioModal`, `CatalogoEjerciciosModal`, `App.js`), localiza con grep y lee solo el rango que necesites. No pases prettier sobre archivos completos.

## 1. Gestor de teclado (RF-1)
- Nuevo `src/utils/tecladoGrupos.js`, lógica de DOM pura y testeable con jsdom. Exporta:
  - `instalarTecladoGrupos(documento)`. Pone un único oyente de `keydown` en `document`, en fase de captura, y devuelve una función para quitarlo. Si el evento sale de un `[role="radio"]` o un `[role="tab"]`:
    - busca su grupo con `closest('[role="radiogroup"],[role="tablist"]')`;
    - obtiene los miembros del mismo grupo con `miembros(grupo)`: los descendientes con ese rol cuyo `closest(grupo)` sea él y que no tengan `aria-disabled="true"`;
    - con las flechas, Inicio y Fin, calcula el destino, llama a `preventDefault()` y ejecuta `destino.focus()` y luego `activar(destino)`;
    - con Espacio en un radio, llama a `preventDefault()` y ejecuta `activar(elemento)`.
    - Enter no se toca: RNW ya lo trata.
  - `activar(el)`: `el.click()`. Antes hay que comprobar en Chromium que los `Pressable` y `TouchableOpacity` de RNW 0.21 disparan `onPress` con un `click` sintético. Si no lo hacen, se emite un `keydown` de Enter sobre el elemento. Anota en `tasks.md` cuál funcionó.
  - `sincronizarItinerante(raiz)`. Para cada grupo de `raiz` pone `tabindex` 0 en el miembro con `aria-checked="true"` o `aria-selected="true"` (o, si no hay ninguno, en el primero) y -1 en los demás. Se llama desde un `MutationObserver` sobre `#root` y sobre el `body` de los modales, con los atributos `aria-checked` y `aria-selected` y `childList` en todo el subárbol. Se agrupa en un `requestAnimationFrame` para no recalcular en cada cambio.
- Se instala una sola vez en `App.js`, dentro de un `useEffect`, solo con `Platform.OS === 'web'`.
- Dentro de un modal, el modal está fuera de `#root` porque es un portal de RNW. Por eso el observador se pone sobre `document.body`.

## 2. Grupos que faltan (RF-2)
- `SesionEstudioModal.jsx:~532`: un contenedor `radiogroup` con `accessibilityLabel="Tiempo dedicado"`.
- `CatalogoEjerciciosModal.jsx`: el filtro de grupo muscular, con nombre «Filtrar por grupo muscular».
- `SelectorSemanal.jsx`: la tira de días, con nombre «Día de la semana».
- Con un grep de `accessibilityRole="radio"` (también en `Chip` con `rol` por defecto), se comprueba en cada sitio que el contenedor tiene `radiogroup`. Se añade donde falte y se anota la lista.

## 3. Mapa (RF-3)
- Se extiende `tecladoGrupos.js` con un modo de rejilla de fechas:
  - Un contenedor con `data-rejilla-fechas` (en RNW, `dataSet={{ rejillaFechas: 'mes' }}`, que sale como `data-rejilla-fechas`) agrupa las celdas.
  - Cada celda lleva `data-fecha="YYYY-MM-DD"`.
  - Con las flechas, el destino es la fecha ±1 o ±7, calculada con utilidades locales (`sumarDias` de dateUtilsLocal). No se usa `toISOString`.
  - Se busca `[data-fecha="…"]` dentro del contenedor raíz del mapa (`data-mapa-calor`), así que se cruza entre meses en el anual.
  - Si el destino no existe, no se hace nada.
  - Con las flechas solo se mueve el foco, sin activar. Enter y Espacio activan, haciendo `click`.
  - Inicio y Fin van al primer y al último `data-fecha` del mismo mes.
- Foco itinerante del mapa: dentro de cada `data-mapa-calor`, la celda con `tabindex` 0 es la del último foco o, al principio, la de hoy. Si hoy no está, la última no futura. El resto tiene -1.
- `HeatmapDayCell.jsx`: añadir `dataSet={{ fecha: fechaStr }}`.
- `MonthBlock.jsx`: el contenedor de la cuadrícula lleva `accessibilityRole="group"`, `accessibilityLabel` «Mapa de {mes} de {año}» y `dataSet={{ rejillaFechas: 'mes' }}`.
- El mapa de Inicio y `MapaCalorAnual` llevan `dataSet={{ mapaCalor: '1' }}`. Para encontrar el mapa mensual de Inicio, grep de `MonthBlock` o `HeatmapDayCell` en `components/inicio`.
- Comprueba que `dataSet` llega al DOM en RNW 0.21. Si no, usa la prop `data-*` directamente, o `nativeID` más un mapa.

## 4. Estructura (RF-4)
- `App.js:~614`: `{renderizarVistaActiva()}` va envuelto en `<View accessibilityRole="main" style={{ flex: 1 }}>`. Comprueba que el layout no cambia (flex).
- `EncabezadoPantalla.jsx:34`: `aria-level={1}`.
- `EncabezadoSeccion.jsx`: `aria-level={2}`.
- Con un grep de `accessibilityRole="header"`, pon `aria-level={2}` a los títulos de tarjeta y de modal (unos 35 sitios). Si hay un título de pantalla que no sea `EncabezadoPantalla`, lleva 1.

## 5. Objetivos (RF-5)
- `SesionEstudioModal.jsx`: el contenedor de «Otro» (`contenedorInputMinutosManual`) lleva `minHeight: TOKENS.touchTarget.minSize`, y el `TextInput` llena el alto con `alignSelf: 'stretch'`, de modo que toda la zona es pulsable.
- `HeatmapDayCell.jsx:129`: `celdaGrande` pasa a 40×40 con margen 3. Revisa `tamanoCelda` y `estiloAnchoGrande` en `MonthBlock`, que pueden calcular el tamaño según el ancho, y asegúrate de que a 320 px la cuadrícula cabe.

## 6. Tests y cierre
- `__tests__/tecladoGrupos.test.js` con jsdom: CA-1 y los casos de la rejilla de fechas, con un DOM construido a mano.
- Ajustar los snapshots que cambien por `aria-level` o por `dataSet`, y justificarlo.
- `npm run gate`.
- Comprobar en Chromium CA-2, CA-4, CA-5 y CA-6, con capturas.
- Grabar un video de 30 s como máximo navegando solo con el teclado.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. Doble activación en el mapa.** Los días son `role="button"`, y RNW ya activa Enter y Espacio en ellos. En la rejilla el gestor solo maneja las flechas, Inicio y Fin, que mueven el foco. En general, el gestor nunca trata Enter, y Espacio solo en `role="radio"`.
- **B2. Tests de DOM.** No se usa el docblock `@jest-environment jsdom`, porque falla con jest-expo. El test construye el DOM con `const { JSDOM } = require('jsdom')` y pasa `window.document` (y su `MutationObserver`) a `instalarTecladoGrupos`. Hay que añadir `jsdom` como devDependency con `npx expo install --dev jsdom`, o, si `expo install` lo rechaza, con `npm i -D jsdom@26.1.0`, y anotarlo.
- **B3. 40 px no cabe a 320 px.** Esto respeta D3 («comprobando que cabe»).
  - En `MonthBlock.jsx`, `MARGEN_CELDA_GRANDE` pasa de 7 a 6 y `ANCHO_MAX_COLUMNA_GRANDE` de 41 a 46. Así la celda llega a 40 desde unos 408 px de ancho y se reduce, por ejemplo a unos 27 px a 320, sin desbordarse.
  - Hay que ajustar a la vez `textoDiaSemanaGrande.marginHorizontal` (de 3.5 a 3) y `celdaGrande` y `celdaVaciaGrande` en `HeatmapDayCell.jsx:~127-146`, para que la cabecera L–D no se desalinee.
  - Nuevo CA-6: la celda mide 40 con un ancho de 408 o más, y a 320 no hay desbordamiento (`scrollWidth <= clientWidth`).
- **I4.** El manejador ignora el evento si está `defaultPrevented`, si `isComposing` es true o si lleva Ctrl, Alt, Meta o Shift.
- **I5. `activar`.** No se llama si el destino es el elemento actual o ya está marcado (`aria-checked` o `aria-selected` en true). Los miembros se filtran con `miembro.closest(SEL) === grupo`.
- **I6. Foco itinerante del mapa.** Se actualiza en el momento: el destino pasa a `tabindex` 0 y el anterior a -1, al mover con las flechas y en `focusin`. Solo se escribe en el DOM si el valor cambia. Si la celda recordada se desmonta, el foco vuelve a hoy o a la última no futura. Los días futuros (deshabilitados) se enfocan por script.
- **I7. Observador.** Uno solo sobre `document.body`, con `subtree`. El `attributeFilter` es `['aria-checked', 'aria-selected']`, nunca `tabindex`. Se procesan solo las mutaciones que añaden nodos elemento, se agrupan con `rAF` y se ejecutan una vez al instalar.
- **I8. Lista obligatoria de radios sin grupo** (tarea 2):
  - `GestionMateriasModal.jsx:209,230,299,320`
  - `CalculadoraPesoModal.jsx:119,138`
  - `CatalogoEjerciciosModal.jsx:351,506,522`
  - `SesionEstudioModal.jsx:334,392,415,500,537`
  - `renderModalBascula.js:130`
  - `renderPasoSexo.js:32`
  - `renderPaso4Objetivo.js:35`
  - `onboarding/base.js:260`
  - `ModalProgresoEjercicio.jsx:162`

  En `SelectorSemanal` (FlatList horizontal) solo se navega entre los días montados; queda anotado.
- **I9.** `data-mapa-calor` también va en el mapa de Inicio (`MenuBienvenida.jsx:359`).
- **M10.** `sumarDias` está en `utils/tendenciaPeso.js:33`.
- **M11. Pestañas.** Solo izquierda y derecha, más Inicio y Fin, con `aria-orientation="horizontal"`. Arriba y abajo no se capturan, para no romper el desplazamiento; sigue siendo el patrón de D1. En los `radiogroup` sí valen las cuatro flechas.
- **M12.** El nombre del mes va en minúscula en «Mapa de noviembre de 2026».
- **M13.** Las secciones 1 y 4 se implementan después de la 107. Antes de editar `App.js` y `BarraNavegacionInferior`, hay que revisar `git diff` y `git log`. Hay que comprobar que las pestañas siguen siendo enfocables, porque `role="tab"` no lo es por defecto en RNW.
- **Re-revisión (I7).** El observador procesa las mutaciones de `childList` que añaden nodos elemento **y también** las de `attributes` incluidas en el filtro (`aria-checked` y `aria-selected`).
