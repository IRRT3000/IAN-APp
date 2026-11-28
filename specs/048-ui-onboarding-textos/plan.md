# Plan — Spec 048

## Archivos
- `src/components/onboarding/base.js` (pilares y textos), `renderEscenaHero.js`, `renderCabeceraWizard.js`, `renderPaso1Identidad.js` a `renderPaso4Objetivo.js`, `renderEscenaCelebracion.js` y, si los textos de botones o etiquetas viven allí, `useDerivadosOnboarding.js` / `useAccionesOnboarding.js`: sustitución literal según la tabla de RF-1, con un script que falla si algún «Antes» no se encuentra exactamente una vez por archivo esperado (para no dejar restos ni tocar de más).
- `__tests__/caracterizacionOnboarding.test.js`: las dos consultas que cambian («Configurar mi Perfil» → «Empezar», «Guardar y Calibrar IA» → «Guardar perfil») y una comprobación de que ningún texto «Antes» aparece.
- Snapshots de `caracterizacionOnboarding` regenerados tras revisar el diff.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- Se añaden a la tabla «CALIBRACIÓN GEMINI IA ACTIVA · X» → «OBJETIVO · X» y la variante femenina del texto de sexo (ya contemplada).
- La cabecera ya muestra «PASO 0N / 04»: los rótulos de cada paso quedan sin «PASO N DE 4 ·» («SOBRE TI», «ESTATURA Y PESO», «EXPERIENCIA», «OBJETIVO») para no duplicarlo.
- «Volver con Perfil Actualizado» aparece dos veces (se cambian ambas); «Guardar y Calibrar IA» vive en `OnboardingBienvenidaModal.jsx`. El modo edición pasa de «Guardar Cambios» a «Guardar cambios» (mismo estilo que el resto).
- «Hombre / Mujer (para calcular tus calorías)» se resolvió como subtítulo corto «Para estimar tus calorías» bajo «Hombre» o «Mujer».

## Decisiones
- Solo textos: la estructura del onboarding por escenas se mantiene (rehacerlo «una pregunta por pantalla» de `diseno.md` queda como propuesta).
- Los textos con saltos de línea en JSX (párrafo del héroe) se sustituyen por bloque completo.

## Riesgos
- Algún texto puede estar partido en varias líneas de JSX: el script lo detecta (no encontrado) y se edita a mano.
