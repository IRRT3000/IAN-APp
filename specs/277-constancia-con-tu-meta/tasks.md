# Tareas Spec 277

- [x] Línea base en verde con las suites de la sección «Tests» del plan (más `validacionAlta` y `spec181BorradorAlta`)
- [x] `constancia.js`: `metaDiasEntreno`, `metaEntreno`, línea nueva y regla nueva de la sugerencia (CA-1 a CA-3)
- [x] `MenuBienvenida.jsx`: pasar `metaDiasEntreno` con cuenta entreno (CA-4)
- [x] `useAccionesOnboarding.js`: guardar la meta semanal al pulsar «Continuar» en el paso de días (CA-5, CA-6)
- [x] `renderPaso2Antropometria.js`: `decimales={1}` en la estatura (CA-7)
- [x] `useAccionesOnboarding.js` (validación de `PASO_MEDIDAS`) y `reanudarAlta.js`: validar la estatura redondeada (CA-7, corrección B1)
- [x] `__tests__/spec277.test.js` (incluye 175,5 / 119,4 / 230,6, reanudar con 175.5, sin `diasElegidos` no se guarda la meta, tope de 3 líneas)
- [x] Mismas suites otra vez y eslint sobre lo tocado (CA-8)
- [ ] Revisión del código y commit

## Notas
- El bloque «guardar la meta semanal si cuenta entrenos» queda repetido en `useAccionesOnboarding.js` y `useAccionesMetas.js:206-212`. No se unifica en esta spec (cambio quirúrgico); candidato a limpieza si se vuelve a tocar.
- Desvío del plan (CA-7, «175,5 cm» pegado da 175,5): en `renderPaso2Antropometria.js` la estatura pasa de `maxLength={3}` a `maxLength={5}`, además de `decimales={1}`. Con 3, la rama de unidad de `CampoNumeroAlta` (`interpretado.slice(0, maxLength)`) dejaba «175». No afecta al tecleo (con `unidad`, el `TextInput` usa 10 caracteres y la estatura no pasa `alCompletar`). Efecto lateral: «1755 cm» pegado ahora da el error de rango en vez de cortarse a 175 sin avisar.
- Snapshot actualizado (`caracterizacionOnboarding`): solo el teclado de la estatura, `number-pad` → `decimal-pad` (CA-7).
- Test de M3: con los días ya respondidos (`metasRespondidas` con `diasEntrenoSemana`), porque sin ellos «Continuar» pide elegir una opción y no llega al guardado.
- Suites corridas antes y después en verde (436 tests): las de §4, `validacionAlta`, `spec181BorradorAlta`, `spec095*`, `spec144*`, `mensajesHonestos`, `sinRachas`, `hooksExtraidos` y todas las que usan `OnboardingBienvenidaModal`. eslint limpio sobre lo tocado. Falta `npm run gate` completo.
