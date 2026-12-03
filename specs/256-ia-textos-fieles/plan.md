# Plan Spec 256

1. `src/utils/textoIA.js` (CA-1): `export const REGLA_ORTOGRAFIA`.
2. Añadir `REGLA_ORTOGRAFIA` como regla al final de cada prompt (CA-1): en `src/services/gemini.js` (comida foto, comida texto, físico, comparación, estudio del día; buscar con grep sus `construirPrompt…`), `utils/planRepaso` (o donde esté su prompt), `utils/consejoDiario.js`, `utils/analisisSesion.js`, `utils/explicacionSemana.js`, `utils/resumenDiaIA.js`, `utils/explicacionProgreso.js`.
3. `src/utils/resumenDiaIA.js` (CA-2, CA-3): el contexto toma `areas` de `datos` (`utils/resumenDia.js` ya las recibe; si `datos` no las trae, añadir `areas` al objeto que devuelve resumenDia con la lista usada) y guarda `areasActivas`; el prompt filtra las líneas por área (`entreno`, `comida` → calorías, `agua`, `sueno`, `animo`, `estudio`); cambiar la regla 2 a «Frases claras y cortas» y añadir la regla de cifras.
4. `src/utils/explicacionSemana.js` + `src/utils/constancia.js` `datosSemanaPasada` + `src/services/constancia.js` (CA-4): `datosSemanaPasada` añade `diasEntreno` (días con `hasWorkout`); el servicio pasa `areas` (leer con `cargarAreasActivas` o el lector de `preferenciaAreas.js`) a `construirContextoSemana(datos, objetivo, areas)`; el prompt filtra.
5. `src/utils/explicacionProgreso.js` (CA-5): si `c.metrica === 'mejor1RM'`, línea extra en el prompt.
6. `src/utils/analisisSesion.js` (CA-6): nueva regla.
7. Tests `__tests__/spec256.test.js` para CA-1 a CA-6 (textos de prompt y contextos). Adaptar solo los tests existentes que comparan el texto exacto de un prompt.

## Correcciones tras la revisión del plan (ronda 1)
- Paso 4: `diasEntreno` cuenta los días con `resumen[f]?.entrenamientos?.length > 0` (como `hayActividad`), no `hasWorkout`.
- Las áreas se leen con `cargarAreas()` de `services/preferenciaAreas.js` en `services/constancia.js` (semana) y en `services/resumenDia.js` (resumen del día). `datosResumenDia` pasa a devolver `areas` (la lista con que filtró) y `construirContextoResumenDia` la copia como `areasActivas`.
- El prompt de semana usa `de ${c.diasPosibles ?? 7}` desde ya (la 258 rellenará `diasPosibles`).
- Actualizar el comentario de `textoIA.js:2-3` (ya se usa también en el resumen del día) y revisar `spec153NumerosCifras.test.js`.
- El prompt de «estudio del día» es `construirPromptEstudioDelDia` en `gemini.js` (y el de plan de repaso, `construirPromptPlanRepaso`); anotar en tasks.md dónde quedó cada `REGLA_ORTOGRAFIA`.
- La 260 deberá conservar la línea del 1RM estimado en `explicacionProgreso.js`.
