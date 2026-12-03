# Tareas Spec 264
- [x] `conTildes` y `recortarTextoIA` en `src/utils/textoIA.js` (CA-1, CA-3)
- [x] Red de tildes en `humanizarFechasEnRespuesta` (`dateUtilsLocal.js:195`) y en `interpretarComida` para el plato y los ingredientes (CA-2)
- [x] Sustituir las seis copias de recorte por `recortarTextoIA`: análisis de sesión, plan de repaso, explicar progreso, resumen del día, explicar semana y consejo (CA-3)
- [x] Análisis de sesión: validar con los límites de lectura (240/160) y pintar entero en `TarjetaAnalisisSesion` (CA-4)
- [x] `FRASES_ANIMO_IA` y regla del ánimo en `textosCheckin.js`; líneas de ánimo del resumen del día y del consejo (CA-5)
- [x] Sesión: series sin peso como «N repeticiones», «(con su peso corporal)», récord previo sin cifras repetidas ni «0 kg», récord de hoy con una sola cifra y reglas 11 y 12 (CA-6, CA-7)
- [x] Resumen del día: kcal por encima de la meta y regla de cierre coherente (CA-8)
- [x] `__tests__/spec264.test.js` (CA-1 a CA-8); adaptar `spec149AnalisisCorto.test.js` y `spec254.test.js` (CA-9)
- [x] `npm run gate` una vez al final (319 suites, 4909 tests en verde)
- [x] Actualizar `MEMORY.md` (red de tildes y recorte único en `textoIA.js`)

## Notas
- Hallazgos de los mismos informes que no entran aquí: ver «Fuera de alcance» en `spec.md`.
- Desviaciones de la implementación:
  - La Spec 263 (ya en la rama) había cambiado el consejo a «Ánimo medio: bien» y «Ánimo de hoy: mal» con `palabraAnimo` y la regla «No escribas el ánimo como número.». Se sustituyó `palabraAnimo` por `fraseAnimo` (quedó sin uso, igual que el import de `ETIQUETAS_ANIMO` en `consejoDiario.js`) y se mantiene la regla de la Spec 263 junto a la nueva. Por eso también se adaptaron las aserciones de ánimo de `spec263.test.js` (no listado en CA-9).
  - `spec115Logica.test.js` comprobaba que el veredicto se corta a 90 (`LARGO_VEREDICTO_SESION`); se adaptó a 240 (`LARGO_RESUMEN_SESION`) por CA-4 (no listado en CA-9).
  - Récord de hoy cuando la cifra previa es 0 (p. ej. primer día con peso tras días sin peso): se omite «(antes 0 kg)» para no enviar una cifra 0; el resto sigue CA-7.
  - Corrección tras la revisión de código: el récord de repeticiones de hoy cuenta las series asistidas, como `maxReps` (Spec 260); antes caía en la frase del 1RM. Sin peso hoy, el respaldo es «Hoy supera su récord previo.» en vez del 1RM. Tests nuevos: caso asistido (8 → 10) y corte a 90 por palabra de la imagen para compartir (CA-4).
  - Interpretación de CA-6 («las de calentamiento se escriben como hoy»): se conserva el sufijo « (calentamiento)»; una de calentamiento sin peso sale «10 repeticiones (calentamiento)», igual que las demás sin peso, en lugar de «peso corporal × 10 (calentamiento)».
  - En el resumen del día las reglas nuevas se numeran 9 y 10 (o solo 9 si no hay ánimo), tras `REGLA_ORTOGRAFIA`.
- Tests corridos: `spec264` (nuevo, 17), los adaptados (`spec149AnalisisCorto`, `spec254`, `spec263`, `spec115Logica`) y los relacionados con el código tocado (unas 40 suites, todas en verde, snapshots de caracterización sin cambios). ESLint limpio en los archivos tocados.
