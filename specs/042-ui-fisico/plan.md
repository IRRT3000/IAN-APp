# Plan — Spec 042

## Archivos
- **`src/components/CambioFisicoView.jsx`**: `EncabezadoPantalla` (con `sinInsetSuperior`) en lugar del encabezado propio; `EstadoVacio` en `ListEmptyComponent`; `fechaHoy` (con `obtenerFechaLocal`) añadido a `ctxRender` para el banner.
- **`src/components/cambioFisico/renderCabeceraLista.js`**: nuevo render con `SelectorSemanal`, `BannerHistorial`, tarjeta «Tu perfil» (`Tarjeta`, `EncabezadoSeccion`, `FilaMetricas` con `pie` para los subtítulos, `Chip`), `GraficaPeso`, tarjeta «Nuevo chequeo» (con `Boton`) y `EncabezadoSeccion` de la lista. Se conservan intactos los bloques de previa de fotos, carga y error. Lo que desestructura de `ctx` debe estar en el `Object.assign` (test de `contextoRender`); `onAbrirEdicionPerfil` deja de leerse aquí.
- **`src/components/cambioFisico/estilosParte*.js`**: se añaden los estilos nuevos y se ajustan colores y radios a tokens; se borran los que queden sin uso (comprobado con un script que cruce `styles.x` usados contra los definidos en los cuatro archivos de render).
- **`src/components/cambioFisico/renderizarTarjetaCambio.js`**: solo valores de estilo si hiciera falta (sin cambiar estructura).
- **Tests**: nuevo `__tests__/fisicoV2.test.js` (CA-1); snapshots de `caracterizacionCambioFisico` regenerados tras revisar el diff (CA-2).

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- `fechaHoy` sale de `obtenerFechaLocal()` en cada render, la misma fuente que usa `useEstadoCambioFisico` para `esHoy`.
- Desvío de `diseno.md` §5: no hay tarjeta «Peso» con `metricL` ni primario «Nuevo chequeo con fotos». Se mantiene `GraficaPeso` (Spec 032) como bloque del peso y, en «Nuevo chequeo», «Cámara» es el único primario (mediano) y «Galería (1–10)» secundario: así hay una sola acción destacada.
- Los chips de objetivo van dentro de un `radiogroup` «Objetivo».
- El script de huérfanos cruza los estilos usados en `renderCabeceraLista`, `renderizarTarjetaCambio`, `renderModalBascula` y `CambioFisicoView` contra las tres partes de estilos.
- Los snapshots de caracterización se regeneran a propósito (anotado en el commit).

## Decisiones
- Botón «Galería (1–10)» conserva el texto (lo usa la caracterización y explica el límite).
- El perfil sigue editable desde Físico (acción del encabezado), Configuración e Inicio cuando falta.

## Riesgos
- Snapshots grandes: se revisa el diff por muestreo de líneas no de estilo (textos y orden).
- `ctxRender`: añadir `fechaHoy` y quitar `onAbrirEdicionPerfil` del render sin romper el contrato.
