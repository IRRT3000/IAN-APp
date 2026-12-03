# Tareas Spec 283

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `useAccionesCambioFisico.js`: aviso de menor con cualquier déficit (CA-1)
- [x] `metaNutricional.js`: `macrosParaKcal` y uso en `detalleMetaNutricional` (CA-2)
- [x] `useAccionesMetas.js`: macros con `macrosParaKcal` (CA-3)
- [x] `renderPaso2Antropometria.js`: estatura redondeada en la tarjeta (CA-4)
- [x] `useEstadoOnboarding.js`, `OnboardingBienvenidaModal.jsx` y `useAccionesOnboarding.js`: «Peso de hoy» en edición (CA-5)
- [x] `__tests__/spec283.test.js`
- [x] Actualizar los tests o snapshots que fijan lo viejo y anotar aquí cada cambio
- [x] Mismas suites otra vez y eslint sobre lo tocado
- [ ] Revisión del código y commit

## Notas
- `reescalarMacros` sigue en uso en `ModalMetaNutricion.jsx` (fuera de alcance; no es código muerto).
- Línea base (12 suites, 154 tests) en verde antes de tocar código; después, 13 suites y 169 tests en verde, más 17 suites de onboarding, perfil y físico (176 tests). eslint limpio en lo tocado.
- No hizo falta actualizar ningún test ni snapshot: ninguno fijaba el reescalado de «Tus metas», el peso del alta en «Editar perfil» ni «161.5 cm» (CA-6).
- `spec283.test.js`: 15 tests. Comprobado que 4 fallan sin los cambios de `useAccionesMetas`, `renderPaso2Antropometria` y `useEstadoOnboarding`.
- `pesoPerfilInicial` es un estado en `useEstadoOnboarding`, fijado junto a la foto inicial (`fijarInstantanea`).
- La carpeta real es `specs/283-metas-y-perfil-coherentes/` (la orden decía `283-283-…`).
