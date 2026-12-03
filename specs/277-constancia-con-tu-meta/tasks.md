# Tareas Spec 277

- [ ] Línea base en verde con las suites de la sección «Tests» del plan
- [ ] `constancia.js`: `metaDiasEntreno`, `metaEntreno`, línea nueva y regla nueva de la sugerencia (CA-1 a CA-3)
- [ ] `MenuBienvenida.jsx`: pasar `metaDiasEntreno` con cuenta entreno (CA-4)
- [ ] `useAccionesOnboarding.js`: guardar la meta semanal al pulsar «Continuar» en el paso de días (CA-5, CA-6)
- [ ] `renderPaso2Antropometria.js`: `decimales={1}` en la estatura (CA-7)
- [ ] `__tests__/spec277.test.js`
- [ ] Mismas suites otra vez y eslint sobre lo tocado (CA-8)
- [ ] Revisión del código y commit

## Notas
- El bloque «guardar la meta semanal si cuenta entrenos» queda repetido en `useAccionesOnboarding.js` y `useAccionesMetas.js:206-212`. No se unifica en esta spec (cambio quirúrgico); candidato a limpieza si se vuelve a tocar.
