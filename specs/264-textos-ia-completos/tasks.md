# Tareas Spec 264
- [ ] `conTildes` y `recortarTextoIA` en `src/utils/textoIA.js` (CA-1, CA-3)
- [ ] Red de tildes en `humanizarFechasEnRespuesta` (`dateUtilsLocal.js:195`) y en `interpretarComida` para el plato y los ingredientes (CA-2)
- [ ] Sustituir las seis copias de recorte por `recortarTextoIA`: análisis de sesión, plan de repaso, explicar progreso, resumen del día, explicar semana y consejo (CA-3)
- [ ] Análisis de sesión: validar con los límites de lectura (240/160) y pintar entero en `TarjetaAnalisisSesion` (CA-4)
- [ ] `FRASES_ANIMO_IA` y regla del ánimo en `textosCheckin.js`; líneas de ánimo del resumen del día y del consejo (CA-5)
- [ ] Sesión: series sin peso como «N repeticiones», «(con su peso corporal)», récord previo sin cifras repetidas ni «0 kg», récord de hoy con una sola cifra y reglas 11 y 12 (CA-6, CA-7)
- [ ] Resumen del día: kcal por encima de la meta y regla de cierre coherente (CA-8)
- [ ] `__tests__/spec264.test.js` (CA-1 a CA-8); adaptar `spec149AnalisisCorto.test.js` y `spec254.test.js` (CA-9)
- [ ] `npm run gate` una vez al final
- [ ] Actualizar `MEMORY.md` (red de tildes y recorte único en `textoIA.js`)

## Notas
- Hallazgos de los mismos informes que no entran aquí: ver «Fuera de alcance» en `spec.md`.
