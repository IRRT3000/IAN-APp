# Tareas Spec 267
- [ ] Proteína sin pesas (CA-1, CA-2): `PROTEINA_SIN_PESAS_POR_OBJETIVO` y `sinPesas(perfil)` en `utils/metaNutricional.js`; parámetro `sinPesas` en `repartoMacros`; pasarlo en `detalleMetaNutricional` y en `metaPropuesta` (`utils/gastoAdaptativo.js`).
- [ ] Opción «No hago pesas» y texto (CA-3): `'sin_pesas'` en `PREFERENCIAS_PROTEINA_VALIDAS` (`services/storage.js:101`), en `CATALOGO_PROTEINA` (`onboarding/base.js`) y subtítulo nuevo en `renderPasosMeta.js:171`.
- [ ] Cardio (CA-4): frase «Tu meta ya cuenta tu actividad.» en `entrenamientos/TarjetaCardio.jsx` cuando hay estimación.
- [ ] Aviso por pesaje (CA-5): `avisoMetaPorPeso` en `utils/useMetaNutricionActiva.js`; usarlo en `guardarPesoRapido` (`cambioFisico/useAccionesCambioFisico.js`) con `anunciar` y `mostrarConfirmacion`.
- [ ] Bug meta de estudio (CA-6): `guardarMetas` (`onboarding/useAccionesMetas.js:205`) solo toca la meta semanal si `cargarMetaCuenta()` es `'entreno'`.
- [ ] Bug Entrenos (CA-7): condición `celebraEntreno &&` en `EntrenamientosView.jsx:1141`.
- [ ] Experiencia con comas (CA-8): `calcularTiempoEntrenando` (`services/storage.js:331`).
- [ ] Sin «Recién iniciado» (CA-9): `'fechaInicioEntreno'` en `METAS_RESPONDIBLES` (`storage.js:94`); fecha vacía en `useEstadoOnboarding.js:339` si no está respondida; guardar `metasRespondidas` en `useAccionesOnboarding.js:536-546`; tarjeta solo con fecha en `renderPaso3Antiguedad.js`.
- [ ] «Paso 5» (CA-10): verificar en la web con Playwright (360 px) que viene de la región de anuncios; `vaciarAnuncios` en `utils/accesibilidad.js`; `RegionAnuncios.jsx` limpia con texto vacío; `transicionarAEscena` la llama al pasar a la celebración.
- [ ] Tests: `__tests__/spec267.test.js` (CA-1 a CA-10); actualizar `spec123MetaSemanal.test.js:148` (CA-7).
- [ ] Regenerar snapshots afectados con justificación (paso de proteína; paso de experiencia en «Terminar mis metas»).
- [ ] `npm run gate` una vez al final; actualizar `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Notas
- Hallazgo 8 («Paso 5»): el código nativo no pinta el contador en la celebración; la causa propuesta (región `aria-live` de la web) se verifica antes de cambiar nada.
