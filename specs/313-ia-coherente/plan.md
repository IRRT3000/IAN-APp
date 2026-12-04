# Plan de la Spec 313

1. **CA-1** `src/utils/consejoDiario.js`, dentro de `firmaHitos`: cambiar `` `c${Math.round(num(comidasHoy))}` `` por `` `c${num(comidasHoy) > 0 ? 1 : 0}` ``.
   - `src/services/consejoDiario.js`:
     - añadir la constante `MAX_RENOVACIONES_FRANJA = 3`;
     - en `resolver`, sustituir `if ((guardado.renovaciones || 0) >= 1) return consejoGuardado; renovaciones = 1;` por: si `(guardado.renovaciones || 0) >= MAX_RENOVACIONES_FRANJA`, devolver el guardado; si no, `renovaciones = (guardado.renovaciones || 0) + 1`.
   - Actualizar los comentarios de Spec 263 y 281 que dicen «una sola vez».
2. **CA-2** `construirPromptConsejo`, en `reglasExtra`:
   - (a) añadir la regla de «primer» o «primera» cuando `diasUso > 0` y (`s.diasEntreno > 0` o `s.mediaComidasPorDia > 0` o `s.diasEstudio > 0`). El texto nombra solo las áreas activas que tienen días, por ejemplo: «Ya registró entreno y comida en días anteriores: no hables de su primer entreno ni de su primera comida.»;
   - (b) añadir siempre: «La acción que propones es de una sola área y tiene sentido en ella (por ejemplo, entrenar no suma agua).»
3. **CA-3** `src/components/estudio/TarjetaPlanRepaso.jsx`:
   - añadir un helper local `temaVisible(t)`: si `Array.from(t).length >= 120`, cortar en el último espacio (si existe después del carácter 60) y añadir «…»;
   - usarlo en la línea 116. Exportar `LARGO_TEMA` desde `utils/planRepaso.js` (hoy es `const`) para no repetir el 120.
4. **CA-4** `src/services/gemini.js`, en `construirPromptEstudioDelDia`:
   - reglas 4, 9 y 10: `resumenSimple` de 1 a 2 oraciones; `puntosClave` de 1 a 2 frases cortas de 110 caracteres como máximo; `recomendacionesManana` de 1 a 2 acciones de 110 caracteres como máximo;
   - actualizar el ejemplo JSON del prompt si muestra 3 elementos.
   - No tocar el validador (`slice(0, 5)`), para que los guardados viejos sigan viéndose.
5. **CA-5** `src/utils/analisisSesion.js`, en el prompt: añadir la regla 13 con el texto del CA-5.
6. **CA-6** Tests:
   - nuevo `__tests__/spec313IaCoherente.test.js`:
     - firma con 1 y 2 comidas igual, con 0 y 1 distinta;
     - renovación 2 y 3 pide, con 3 ya devuelve el guardado;
     - reglas en el prompt del consejo con y sin historial;
     - `temaVisible` con 120 caracteres termina en «…» sin palabra partida y con un tema corto queda igual;
     - el prompt de estudio contiene «1 a 2» y el de sesión la regla nueva;
   - actualizar `__tests__/spec263.test.js` (comidasHoy 2 frente a la base) y `__tests__/spec281.test.js` (renovaciones 1 ya no corta; usar 3);
   - después, `npm run gate`.
