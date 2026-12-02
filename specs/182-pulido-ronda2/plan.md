# Plan · Spec 182

1. CA-1: `EntrenamientosView` marca `primera: true` en el resumen si `listaActualizada` no tiene entrenos con fecha anterior; `resumenRutina.js` conserva `primera` solo si es `true`; `TarjetaResumenRutina` lo pasa a `textoRecordsRutina(records, primera)`.
2. CA-2: dos textos de `pasosEjercicio.js`.
3. CA-3: `InterruptorFila` con `activeThumbColor={C.canvas}`.
4. CA-4: `BarraNavegacionInferior` sin props `contador*`, sin badge ni sufijo en la etiqueta ni sus estilos; `App.js` deja de pasarlos y quita `cambiosFisicosDeHoy` (solo servía para eso); glosario sin la entrada «Número en las pestañas».
5. CA-5: `TarjetaConstancia` sin la línea de 8 semanas; `textoDiasActivosVentana` con un solo día devuelve «1 día activo».
6. CA-6: `textoVentana` con «desde tu primer registro».
7. Tests: `spec182PulidoRonda2` nuevo; actualizar spec139 (caso con historial y caso «Primera sesión hecha»), barraYTiraV2, barraPestanas, spec136, spec150 y los de spec116 con la frase nueva.
