# Plan Spec 205
1. `src/components/onboarding/useAccionesOnboarding.js:~461`: `momentoDia: ''`. Comprobar que `clonarCambioFisico` (storage.js ~1547) conserva '' (usa `??`, sí) y que la carga no lo rellena.
2. `src/components/cambioFisico/renderizarTarjetaCambio.js:46`: unir hora y momento solo con los que haya (`[hora, momento].filter(Boolean).join(' · ')`).
3. Tests: el alta guarda el peso sin momento (test del alta que ya mira ese registro, o nuevo), y la tarjeta de Físico con `momentoDia: ''`.
