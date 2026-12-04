# Plan de la Spec 306

Una parte. Archivos de más de 500 líneas (`LiveModeModal`, `NutricionView`, `SesionEstudioModal`, `ResumenEstudioCard`): grep y rangos.
1. **CA-1** `nutricion/HojaAnotarComida.jsx`: si `sinClave`, pintar la `FilaLista` de Manual antes del `map` de Foto y Galería (sin `ultima`; la última fila pasa a ser Galería). Igualar sangría e icono de `FilaLista` con `BotonIA forma="fila"` (comparar sus estilos de padding y tamaño de icono en `base/`).
2. **CA-2** `LiveModeModal.jsx` (~1777, `campoActivo`): en web, índice de los ± = `campoActivo?.idx` o, sin foco, el de la primera serie sin `hecha`. Pintar la fila de ± en ese índice.
3. **CA-3** Grep «Más o menos» y `ESTILOS_COMPRENSION` en `SesionEstudioModal.jsx` y `ResumenEstudioCard.jsx` para hallar el selector de comprensión; segmentos con `flex: 1`, `minHeight` de `touchTarget.minSize`, texto centrado con el mismo `numberOfLines` para todos.
4. **CA-4** `ModalComidaManual.jsx` (campos de macros, `ejemplo`) y `entrenamientos/ModalCardio.jsx` (~251, `placeholder="2,5"` → «Ej. 2,5»): `minHeight` `touchTarget.minSize` en los campos; placeholder `textMuted` y con «Ej.».
5. **CA-5** `onboarding/renderPasoNacimiento.js`, `renderPaso3Antiguedad.js` (~131, `MESES_CORTOS`), `onboarding/CampoNumeroAlta.jsx` y el selector de fecha de la meta (grep `mm` en Tus metas o `ModalPesoObjetivo`): ancho fijo igual por columna y alineación de los botones; quitar el subrayado que sobra bajo «mm».
6. **CA-6** `SesionEstudioModal.jsx:327`, `CatalogoEjerciciosModal.jsx:295` y grep de títulos de modales en Title Case (`accessibilityRole="header"` y `titulo=`); objetivo de Ajustes con `numberOfLines={2}` (grep en `configuracion/`).
7. **CA-7** `cambioFisico/GraficaPeso.jsx` (~185-200): `heroe` con el último peso; la línea de tendencia existente debajo. Añadir dos `Text` de ejes (máximo arriba y mínimo abajo a la izquierda, `fontSize` pequeño de tokens, `textMuted`) a partir de `escala.max` y `escala.min`, y las fechas de `periodo` en los extremos. Actualizar las etiquetas accesibles.
8. **CA-8** `EstadisticasEstudioCard.jsx` (~108-128, estilos ~175-182): `zonaBarra` con línea base (`borderBottomWidth` hairline, `borderDefault`); `barra` con `maxWidth` de tokens y `alignSelf: 'center'`; valor de la semana elegida encima de su barra.
9. Test nuevo y gate.
