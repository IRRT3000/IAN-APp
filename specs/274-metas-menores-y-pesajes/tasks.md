# Tareas Spec 274

- [x] Correr antes `metaNutricional`, `metaNutricionalV2`, `metaNutricionModal`, `objetivoDeshacer`, `spec267` (línea base en verde)
- [x] `metaNutricional.js`: `esMenorConPerfilReal` y `kcalMinimaMetaPropia` (CA-1, C1)
- [x] `ModalMetaNutricion.jsx`: `validarMetaEditada` con `kcalMin`, mínimo de menor al guardar y línea `linea-meta-menor` (CA-2, CA-3, CA-4)
- [x] `useAccionesCambioFisico.js`: pregunta antes de «Bajar de peso» siendo menor (CA-5)
- [x] `useMetaNutricionActiva.js`: `UMBRAL_AVISO_META_KCAL` en `avisoMetaPorPeso` (CA-6)
- [x] `__tests__/spec274.test.js` (CA-1 a CA-6)
- [x] Ajustar el peso «después» del test CA-5 de `spec267.test.js` para que la meta cambie 50 kcal o más (cambio de test, no de regla)
- [x] Correr después las suites de la tabla de impacto y eslint sobre lo tocado (CA-7)
- [ ] Revisión del código y commit

## Notas
- Propuesta para Ian (no se implementa): calcular la meta con la tendencia del peso (`tendenciaPeso.js`) en vez del último pesaje. Anotada en `specs/PROPUESTAS-funcionalidades.md`.
- Línea base (5 suites, 74 tests) en verde antes de tocar código.
- Cambio de test, no de regla (CA-7): en `spec267.test.js` (CA-5) el peso «después» pasó de 71,1 a 66 kg. Con 71,1 kg la meta de Lupita pasaba de 1670 a 1660 kcal (10 kcal), que ahora es ruido y no se avisa.
- `aplicarObjetivo` es el cuerpo de antes de `cambiarObjetivo`, movido sin cambios; `cambiarObjetivo` conserva las guardas `analizando` y «mismo objetivo» antes de la pregunta.
- Después: 18 suites de la tabla de impacto (1005 tests) en verde y eslint limpio sobre lo tocado. Falta `npm run gate` (ronda) y la revisión del código.
