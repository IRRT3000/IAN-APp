# Tareas de la Spec 290
## Parte A
- [x] `usePesoObjetivo` y GraficaPeso sin carga de meta (la fila «Meta de peso» y su modal viven ya en `CambioFisicoView`, sección «Perfil» al pie)
- [x] Cifra principal, gráfica de línea, rangos, columnas y frase (CA-1 a CA-5)
- [x] Barra fija «Anotar peso» y estado vacío sin botón (CA-9)
- [x] Tests de la Parte A:
  - Nuevo `spec290FisicoSinCajas` (CA-1 a CA-5, `fraseRitmo` con sus casos, CA-9).
  - `graficaPesoUI`: barras → coordenadas de la línea SVG; con 1 peso, la cifra en lugar de «Un registro…»; cifras sin «Actual».
  - `graficaPesoMeta`: «Tendencia: … kg por semana» → frase del CA-5; el botón «Fijar meta / Meta: X kg» → fila «Meta de peso» de la vista; la meta llega a la gráfica por la prop `pesoObjetivo`.
  - `graficaPesoEtiquetas`: el eje de fechas se prueba desde `utils/ejeFechas` (la gráfica ya no lo reexporta); salen las pruebas de `columnasCifras`/`columnasRangos`/`columnasQueCaben` (sin cajas no hay 2×2); la medida pasa al ancho de la línea.
  - `spec124Grafica`: fuera la comprobación de que GraficaPeso reexporta `cadaCuantasFechas` (ya no tiene eje de fechas).
  - `spec190RangoTendencia`: sin leyenda «Tendencia» ni línea «Tendencia: …»; la tendencia se lee en el nombre de la gráfica y en «kg de tendencia».
  - `fisicoV2` y `spec168Encabezado`: frase del vacío nueva y sin botón propio.
  - `tecladoYFoco`: Físico suma la barra fija al `scrollPaddingBottom`.
  - `tokensV2`: `layout` tiene la clave nueva `graficaAlto: 140` (alto de la gráfica de peso).
  - Snapshots de `caracterizacionCambioFisico` regenerados (3): sin botón del vacío ni primario en la cabecera, pie «Perfil», hueco inferior 190 (pestañas + barra + md), gráfica que no se pinta sin pesos.
  - Sin cambios y en verde: `spec164UnaAccion` (la barra cuenta como el primario fijo), `pesoDiaPasado`, `pesoRapido`, `registroRapido`, `spec120SaltoPeso`, `spec162Esqueletos`, `spec203a206`, `spec208a211`, `contextoRender`.
- [x] gate
- Notas de la Parte A para la B: `layout.miniaturaFoto` se añade en la B (aquí no se usa); el `marginRight: 6` de «Continuar a báscula» (renderCabeceraLista) se pasa a token al rehacer las fotos; `ModalPesoObjetivo`/`objetivoDeshacer`/`spec107UI` con `cambiarObjetivo` tras `setTimeout` necesitarán timers falsos o `waitFor`. `GraficaPeso.jsx` queda en ~350 líneas, sin necesidad de sacar `fraseRitmo` a `src/utils`.
## Parte B
- [x] Fotos (CA-6): sección «Fotos» con «Comparar» (2+ chequeos, con clave y sin análisis en curso), casilla «Nuevas» (`layout.miniaturaFoto` 86×114) y hasta 8 miniaturas; lo de fotos elegidas sin `Tarjeta` y con «n/10 fotos» solo si hay elegidas.
- [x] Historial en filas con detalle desplegable (CA-7): `primeroDelDia` en `itemsLista`, `expandidos` (Set) y `alternarExpandido` en `useEstadoCambioFisico`, `extraData` = `{ claveIA, expandidos }`; las acciones reciben el registro guardado (sin `primeroDelDia`). `EncabezadoSeccion`/`Seccion` aceptan `etiquetaAccesible` («Historial, N registros»).
- [x] Perfil abajo y hoja de objetivo (CA-8): `renderPieLista.js` y `HojaObjetivo.jsx`; `objetivoActivo` pasa a `CambioFisicoView`; la hoja se cierra y `cambiarObjetivo` va tras `RETARDO_TRAS_ALERTA_MS`.
- [x] CA-10: estilos de la cabecera, las filas y el detalle con tokens (sin fondos de bloque); `hitSlop` con `TOKENS.hitSlop.textoCompacto`; fuera los `style={{ marginRight: … }}`.
- [x] Tests y snapshots de la Parte B:
  - `spec290FisicoSinCajas`: CA-6 (miniaturas, «Nuevas» en nativo y web, límite, «Comparar»), CA-7, CA-8 (filas, sin perfil, hoja con retardo, meta) y CA-10 estático.
  - `borrarDeshacer`, `pesoRapido`, `spec115Apartados`: el «Borrar»/«Comparar» del chequeo está en su detalle; se abre la fila antes.
  - `objetivoDeshacer`, `spec107UI`, `spec274`, `spec283`, `spec112LenguajeClaroUI`: los chips «Objetivo X» pasan a la fila «Objetivo, …» y a la hoja (radios con el nombre visible); se espera `RETARDO_TRAS_ALERTA_MS` con temporizador real.
  - `spec107UI`, `spec162Esqueletos`, `registrarYSaltar`, `spec115Apartados`, `caracterizacionCambioFisico`: «Cámara»/«Galería» pasan a «Nuevas» (en nativo, `mostrarAlerta` con Cámara/Galería).
  - `fisicoV2`, `spec168Encabezado`, `pesoDiaPasado`: «N chequeos» → encabezado «Historial, N registros»; encabezados de fecha → columna de fecha; «Editar perfil» → filas Estatura y Edad; la celda «Peso» → cifra principal; los chequeos ya no muestran el chip del momento.
  - `spec112LenguajeClaroUI` (CA-3): el registro pasa a peso suelto, porque la fila de un chequeo ya no lleva el momento.
  - `tarjetaPerfil`, `configuracionPantalla`, `registrarYSaltar`: la tarjeta 2×2 pasa a las filas de «Perfil» («Completar perfil» es una sola fila).
  - `tokensV2`: `layout.miniaturaFoto`.
  - Snapshots de `caracterizacionCambioFisico` regenerados (3): sin «Tu perfil», chips ni caja de fotos; «Fotos», «Historial» y «Perfil»; el de 2 registros se fija con los dos chequeos abiertos.
  - Sin cambios y en verde: `spec164UnaAccion`, `contextoRender` (se añadió `renderPieLista.js`), `graficaPesoMeta`, `spec262`.
- [x] gate
- Ajeno, sin tocar: `abrirModalPeso`, `alturaMetrosPerfil` y `fechaSeleccionada` van en `ctxRender` pero ningún `render*.js` los lee (ya era así); `etiquetaPerfil` y `textoPesoCorto` de `utils/textosPerfil.js` solo los usan sus tests; `FilaMetricas` lo usan otros.

- Revisión del plan, ronda 1: tests que faltaban (spec162Esqueletos, pesoDiaPasado, spec203a206, tecladoYFoco), etiqueta «Anotar peso sin fotos» en la barra, frase exacta del CA-5 (`fraseRitmo`), `objetivoActivo` en Perfil, `usePesoObjetivo` en `src/utils` con `metaTocadaRef`, fila Meta en la Parte A, tamaños a tokens, hueco inferior como Inicio, `extraData`, hoja de objetivo que cierra antes de la alerta, «Comparar» con el mismo anterior que la fila y oculto sin clave, «Nuevas» deshabilitada con el límite.
- Tras la revisión de código (sesión principal): la línea de pesos reales usa `borderControl` (≥ 3:1) en lugar de `borderStrong` (1,9:1); las columnas tienen `minWidth` para pasar a otra fila a 320 px o con letra grande; un chequeo sin uris guardadas cuenta `cantidadFotos` (snapshot de caracterización regenerado: «0 fotos» → «1 foto»).
