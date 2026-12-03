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
- [ ] Fotos (CA-6)
- [ ] Historial en filas con detalle desplegable (CA-7)
- [ ] Perfil abajo y hoja de objetivo (CA-8)
- [ ] Tests y snapshots de la Parte B (anotar aquí)
- [ ] gate

- Revisión del plan, ronda 1: tests que faltaban (spec162Esqueletos, pesoDiaPasado, spec203a206, tecladoYFoco), etiqueta «Anotar peso sin fotos» en la barra, frase exacta del CA-5 (`fraseRitmo`), `objetivoActivo` en Perfil, `usePesoObjetivo` en `src/utils` con `metaTocadaRef`, fila Meta en la Parte A, tamaños a tokens, hueco inferior como Inicio, `extraData`, hoja de objetivo que cierra antes de la alerta, «Comparar» con el mismo anterior que la fila y oculto sin clave, «Nuevas» deshabilitada con el límite.
