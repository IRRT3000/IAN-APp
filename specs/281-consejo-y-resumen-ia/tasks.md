# Tareas Spec 281

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `services/consejoDiario.js`: devolver el guardado con la renovación agotada (CA-1)
- [x] `TarjetaConsejoDelDia.jsx`: sin botón en descanso (CA-2)
- [x] `utils/consejoDiario.js`: `corregirTildesComunes` en `validarConsejo` y regla de kcal (CA-3, CA-4)
- [x] `utils/resumenDia.js`, `MenuBienvenida.jsx`, `utils/resumenDiaIA.js` y `services/resumenDia.js`: proteína, objetivo y hora (CA-5 a CA-7)
- [x] `__tests__/spec281.test.js`
- [x] Actualizar `spec263.test.js:92` y anotar aquí el cambio
- [x] Mismas suites otra vez y eslint sobre lo tocado
- [ ] Revisión del código y commit

## Notas de implementación
- Línea base: 12 suites, 161 tests en verde. Después: 13 suites, 174 tests en verde (más `spec123Inicio`, que también usa `datosResumenDia`: 10 en verde). ESLint limpio en lo tocado.
- `spec263.test.js:92` cambiado a propósito (CA-8): el tercer cambio de hitos en la franja ya no da `null`, da el consejo guardado; `pedir` sigue en 2 llamadas.
- CA-7, caso «Mantenimiento a las 14»: el test usa 140 g de proteína (meta cumplida) para que tampoco salga la regla de proteína, que depende solo de la proteína y no del objetivo.
- No se usó Prettier: reformatea archivos enteros y rompe los cambios quirúrgicos.
