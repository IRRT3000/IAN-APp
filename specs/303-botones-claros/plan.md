# Plan de la Spec 303

Una parte. Archivos de más de 500 líneas: grep y rangos.
1. **CA-1** `base/Boton.jsx` (~66-75): calcular el fondo y el borde deshabilitados por variante: `primario` → `accentDisabled`; `secundario` → `v.fondo`/`v.borde`; resto → `'transparent'`. El texto sigue en `textMuted`.
2. **CA-2** `nutricion/TarjetaAgua.jsx`: con `incrustada`, quitar `botonVaso` de la cabecera; en `filaBotones` el orden `botonVaso`, `+500`, `−250`, `BotonOtraCantidad`, todos `secundario` (en `incrustada`); `filaBotones` con `justifyContent: 'flex-start'` en incrustada (estilo `filaBotonesIncrustada`). `BotonOtraCantidad` acepta `chip` para pintar fondo `surfaceInteractive` (y texto `textMuted` si está deshabilitado) y lo usa la versión incrustada.
3. **CA-3** `onboarding/estilosParte1.js` (`sexCard*`) y `estilosParte2.js` (`objectiveCard*`, `objectiveIconBox*`, `objectiveRadioOuter*`, `objectiveTitleText*`, `objectiveSubText*`): chip tenue sin raya izquierda; activo con `accentWhite` y textos e iconos `textInverse`. En `renderPasoSexo.js`, `renderPaso4Objetivo.js` y `renderPasosMeta.js`, los colores de iconos activos a `textInverse`. Actualizar `spec300AltaSinCajas` a propósito y `cajasPermitidas.json`.
4. **CA-4** Localizar con grep «Elige tu sexo» y la condición que lo muestra; que dependa del sexo actual (no de un intento previo de avanzar).
5. **CA-5** `SesionEstudioModal.jsx`: grep «Añadir» en el panel de nueva materia y su `variante`/estilo; pasar a `Boton` `primario` (o su estilo a `accent` con texto `onAccent`).
6. **CA-6** `base/InterruptorFila.jsx`: `trackColor.false` y `thumbColor` apagado con tokens que den ≥ 3:1 (comprobar con el cálculo de contraste del test de la Spec 295).
7. **CA-7** `configuracion/SeccionPantalla.jsx`: ver cómo se decide la opción marcada; que sin preferencia guardada marque «Como el sistema» y que la marca coincida con el valor leído.
8. Test nuevo y gate.
