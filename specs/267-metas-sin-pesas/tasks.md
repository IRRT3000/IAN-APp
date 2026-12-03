# Tareas Spec 267
- [x] Proteína sin pesas (CA-1, CA-2): `PROTEINA_SIN_PESAS_POR_OBJETIVO` y `sinPesas(perfil)` en `utils/metaNutricional.js`; parámetro `sinPesas` en `repartoMacros`; pasarlo en `detalleMetaNutricional` y en `metaPropuesta` (`utils/gastoAdaptativo.js`).
- [x] Opción «No hago pesas» y texto (CA-3): `'sin_pesas'` en `PREFERENCIAS_PROTEINA_VALIDAS` (`services/storage.js:101`), en `CATALOGO_PROTEINA` (`onboarding/base.js`) y subtítulo nuevo en `renderPasosMeta.js:171`.
- [x] Cardio (CA-4): frase «Tu meta ya cuenta tu actividad.» en `entrenamientos/TarjetaCardio.jsx` cuando hay estimación.
- [x] Aviso por pesaje (CA-5): `avisoMetaPorPeso` en `utils/useMetaNutricionActiva.js`; usarlo en `guardarPesoRapido` (`cambioFisico/useAccionesCambioFisico.js`) con `anunciar` y `mostrarConfirmacion`.
- [x] Bug meta de estudio (CA-6): `guardarMetas` (`onboarding/useAccionesMetas.js:205`) solo toca la meta semanal si `cargarMetaCuenta()` es `'entreno'`.
- [x] Bug Entrenos (CA-7): condición `celebraEntreno &&` en `EntrenamientosView.jsx:1141`.
- [x] Experiencia con comas (CA-8): `calcularTiempoEntrenando` (`services/storage.js:331`).
- [x] Sin «Recién iniciado» (CA-9): `'fechaInicioEntreno'` en `METAS_RESPONDIBLES` (`storage.js:94`); fecha vacía en `useEstadoOnboarding.js:339` si no está respondida; guardar `metasRespondidas` en `useAccionesOnboarding.js:536-546`; tarjeta solo con fecha en `renderPaso3Antiguedad.js`.
- [x] «Paso 5» (CA-10) (código y tests; la verificación en la web queda pendiente, ver desviaciones): verificar en la web con Playwright (360 px) que viene de la región de anuncios; `vaciarAnuncios` en `utils/accesibilidad.js`; `RegionAnuncios.jsx` limpia con texto vacío; `transicionarAEscena` la llama al pasar a la celebración.
- [x] Tests: `__tests__/spec267.test.js` (CA-1 a CA-10); actualizar `spec123MetaSemanal.test.js:148` (CA-7).
- [x] Regenerar snapshots afectados con justificación (paso de proteína; paso de experiencia en «Terminar mis metas»).
- [ ] `npm run gate` una vez al final; actualizar `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Notas
- Hallazgo 8 («Paso 5»): el código nativo no pinta el contador en la celebración; la causa propuesta (región `aria-live` de la web) se verifica antes de cambiar nada.

## Hecho por el implementador
- Código: `utils/metaNutricional.js`, `utils/gastoAdaptativo.js`, `services/storage.js` (`sin_pesas`, `fechaInicioEntreno` en `METAS_RESPONDIBLES`, experiencia con comas), `onboarding/base.js`, `onboarding/renderPasosMeta.js`, `entrenamientos/TarjetaCardio.jsx`, `utils/useMetaNutricionActiva.js` (`avisoMetaPorPeso`), `cambioFisico/useAccionesCambioFisico.js`, `onboarding/useAccionesMetas.js`, `EntrenamientosView.jsx`, `onboarding/useEstadoOnboarding.js`, `onboarding/useAccionesOnboarding.js`, `onboarding/renderPaso3Antiguedad.js`, `utils/accesibilidad.js` (`vaciarAnuncios`), `base/RegionAnuncios.jsx`.
- Tests nuevos: `__tests__/spec267.test.js` (21 casos, CA-1 a CA-10).
- Tests existentes cambiados a propósito (CA-11):
  - `spec123MetaSemanal.test.js`: con meta de estudio, Entrenos ya no muestra «Meta cumplida · 1 día con estudio» (CA-7).
  - `spec144AltaFocoProteina.test.js` (CA-6 y CA-8): Ramón tiene 0 días de entreno, así que pasa a «sin pesas»: 123 g (1,6 g/kg × 76,6 kg) en lugar de 153 g (CA-1, riesgo «proteína legada» del plan).
  - `altaRespeta.test.js`, `onboardingMetas.test.js`, `spec189MetasRespondidas.test.js`, `spec230a233.test.js`: en «Terminar mis metas» se elige «Empecé hoy» antes de «Continuar» en la experiencia, porque la fecha ya no viene puesta (CA-9).
  - `spec249.test.js` (CA-3): el perfil lleva `metasRespondidas: ['fechaInicioEntreno']` para que la fecha guardada salga elegida y se vuelva a guardar (CA-9).
- Instantáneas regeneradas (`caracterizacionOnboarding.test.js.snap`, 2): «escena 5 - experiencia» de «Terminar mis metas» sin fecha ni tarjeta «Tiempo entrenando» (CA-9) y «escena 10 - proteina» con la opción «No hago pesas» y el subtítulo nuevo (CA-3).
- Comprobado: `npx jest --findRelatedTests` sobre los archivos tocados (237 suites, 2898 tests en verde) y `eslint` sin avisos. `npm run gate` no se ha corrido (queda para el final).

## Desviaciones
- CA-10, paso 0 del plan (verificar en la web con Playwright a 360 px): en esta sesión no hay Playwright (ni MCP ni paquete), así que no se pudo verificar en la web. Se implementaron los pasos 1 a 3 del punto 8 según la causa deducida del código; la parte «verificado en la web» de CA-10 queda pendiente.
- CA-9: la condición de `renderPaso3Antiguedad.js` (tarjeta solo con fecha) vale para cualquier modo, como dice el plan; en el alta y la edición solo cambia algo si la fecha está vacía o a medias.
