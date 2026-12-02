# Tareas Spec 257
- [x] pesoReferencia (`src/utils/metaNutricional.js`; estatura válida 100–250 cm)
- [x] Proteína y grasa con peso de referencia (`repartoMacros` con `pesoRef`; `detalleMetaNutricional` y `gastoAdaptativo.metaPropuesta`)
- [x] Agua 30 ml/kg de referencia (`calcularMetaAgua`)
- [x] Sugerencia de proteína según hora y calorías restantes (`siguienteAccion.js`; `hora` ya estaba en el ámbito)
- [x] Tests spec257 y esperados actualizados

## Esperados actualizados (cambio intencionado)
- Agua 80 kg y 4 días pasa de 3 L a 2,5 L (y 95 kg de 3,5 L a 3 L): `metaAguaAuto`, `metaNutricionalV2`, `inicioConectado`, `metaDiariaCompleta`, `tarjetaAgua`, `registroRapido`, `mapaCalorCompleto`, `onboardingMetas` y el snapshot de `caracterizacionOnboarding` («Agua: 2,5 litros»).
- Proteína con IMC > 25: `metaNutricionalV2` (fórmula 028 con peso de referencia) y `spec144AltaFocoProteina` (Ramón 175 cm y 92,5 kg: 111 → 92 g y 185 → 153 g).
- `siguienteAccion.test.js`: los casos de proteína llevan `kcal: 1000` para que queden calorías (CA-4).
- `metaNutricional.test.js` no necesitó cambios.

## Ajustes tras revisión de código
- [x] `pesoReferencia(perfil, fechaReferencia)`: el tope de IMC 25 solo en adultos (`esMenorDeEdad`); en menores, el peso actual. `detalleMetaNutricional` y `metaPropuesta` pasan su `fechaReferencia`. Test en `spec257.test.js`.
