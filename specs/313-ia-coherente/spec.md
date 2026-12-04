# Spec 313: la IA no se contradice con lo que registraste

## Por qué
En la ronda 3 de testers (noche del 3 al 4 de diciembre), con IA real, tres de cuatro testers vieron textos de la IA que chocan con lo que acababan de hacer:
- El consejo del día seguía diciendo «Anota tu primera comida» después de guardar 608 kcal (Valeria).
- El día 2 por la mañana decía «Empieza tu primer entreno» cuando ya había entrenado el día 1, y mezclaba áreas: «entrena para sumar 250 ml de agua» (Rosa).
- El plan de repaso mostraba el tema cortado a mitad de palabra: «…todos los ejercicios del examen del añ» (Camila).
- El resumen de estudio con IA es largo y pesado para alguien de 17 años (Valeria), y el análisis de la sesión de entreno repite las cifras que ya se ven en pantalla.

## Criterios de aceptación
- **CA-1** Consejo del día. En la firma de hitos, las comidas cuentan como «hay comida hoy o no» (`c0` / `c1`), no como número de comidas. El consejo guardado se puede renovar hasta **3** veces por franja (antes 1) cuando cambia la firma. Con la misma firma no se vuelve a pedir.
- **CA-2** Prompt del consejo. Dos reglas nuevas:
  - (a) Si en los últimos 7 días ya hay días con entreno, comida o estudio, no se habla de «primer» o «primera» entreno, comida o sesión de esa área.
  - (b) La acción que propone el consejo es de una sola área y coherente con ella; por ejemplo, entrenar no suma agua.
- **CA-3** Plan de repaso. Cuando el tema llegó recortado al largo máximo (120 caracteres), la tarjeta lo muestra cortado en el último espacio y con «…», nunca a mitad de palabra. Los temas más cortos se ven igual que antes.
- **CA-4** Resumen de estudio con IA más breve:
  - el prompt pide `puntosClave` de 1 a 2 y `recomendacionesManana` de 1 a 2;
  - cada elemento es una sola frase de 110 caracteres como máximo;
  - `resumenSimple` tiene como máximo 2 oraciones.
  - Los resúmenes guardados con más elementos se siguen mostrando como están.
- **CA-5** Análisis de la sesión de entreno. Regla nueva en el prompt: los puntos interpretan la sesión (progreso, constancia, qué cambió) y no repiten la lista de series ni el total de kilos que ya se ven en la pantalla. Usan solo la cifra que hace falta para la observación. La regla 9 (citar el peso real de cada serie cuando se menciona) se mantiene.
- **CA-6** Tests:
  - `__tests__/spec313IaCoherente.test.js` cubre CA-1 a CA-5;
  - se actualizan a propósito los tests que fijaban una sola renovación o el número de comidas en la firma;
  - `npm run gate` en verde.
