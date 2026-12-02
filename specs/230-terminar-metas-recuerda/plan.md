# Plan 230
1. `src/components/OnboardingBienvenidaModal.jsx`: pasar `metasPendientes: perfilInicial?.metasPendientes === true` y `metasRespondidasPrevias: perfilInicial?.metasRespondidas` a `useAccionesOnboarding`.
2. `src/components/onboarding/useAccionesOnboarding.js` (~551): condición `((altaNueva && modo !== 'metas') || (modo === 'metas' && metasPendientes))`. En modo metas, `metasRespondidas` = unión sin repetidos de `metasRespondidasPrevias` (si es array) y las claves que ya escribe hoy; en el alta, igual que hoy.
3. Sin cambios en `useEstadoOnboarding` (la 189 ya marca lo respondido al abrir).
4. Test en `__tests__/spec230a233.test.js`: modo metas con `metasPendientes`, elegir actividad y seguir guarda `nivelActividad` y la clave; «Recalcular» no guarda.
