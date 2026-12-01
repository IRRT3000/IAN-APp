# Plan — Spec 152

1. `utils/siguienteAccion.js`, `NutricionView.jsx`, `ModalMetaNutricion.jsx`: un solo aviso de perfil.
2. `components/onboarding/base.js:74`: texto nuevo.
3. `EntrenamientosView.jsx` (archivo grande: por rangos) y la tarjeta del ejercicio: menú «…» con Editar/Borrar.
4. Ícono de información reutilizando un componente base existente (grep `Ayuda`/`Info` en `components/base`).
5. `npm test` completo, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Ícono de información:** no existe en `components/base`. Se crea `base/BotonInfo.jsx` (`accessibilityRole="button"`, `accessibilityLabel="Más información"`, objetivo táctil ≥ 44) que abre el texto en una hoja reutilizando el patrón de `HojaGlosario`.
- **Borrar en el menú «…»:** el menú (botón con `accessibilityRole="button"`, label «Más opciones de {ejercicio}», `accessibilityState.expanded`) contiene Editar y Borrar; Borrar conserva `BotonBorrar` (pulsación/confirmación actual) y `AvisoDeshacer`.
- **Tests afectados a actualizar:** `registrarYSaltar.test.js`, `spec123Onboarding.test.js`, `caracterizacionOnboarding.test.js.snap` (se regenera y se justifica), `spec112LenguajeClaro.test.js` si busca esos textos. El texto «Son N preguntas» sale de `components/onboarding/base.js:74`.
