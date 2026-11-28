# Spec 073: Meta diaria completa (calorías, macros y agua juntos)

> Redactada por Claude Code el 2026-11-28 a pedido del dueño: la meta diaria debe salir de sus respuestas y de su perfil físico e incluir el agua.

## 1. Problema
- La meta de calorías y macros ya se calcula con fórmulas a partir de las respuestas y del perfil (Spec 069), y se recalcula sola cuando cambia el perfil (por ejemplo, el peso actual). Pero el **agua** va aparte:
  - tiene su propia tarjeta y su propio selector de meta;
  - la meta es un número fijo (2 L por defecto) que no sigue al perfil.
- En **Inicio**, el bloque «Hoy» muestra entreno, calorías y estudio, pero no el agua.
- Hay **dos editores**: uno para kcal y macros (Nutrición), y otro, en línea, para el agua.

## 2. Requerimientos Funcionales
- **RF-1. Agua automática.** Si el usuario no eligió una meta de agua, la meta es la calculada con `calcularMetaAgua(perfil)` (Spec 069: 35 ml/kg más el extra por entrenos y actividad, a la opción de 500 en 500 más cercana entre 1,5 y 3,5 L). Al cambiar el peso o las respuestas, cambia sola.
  - En las preferencias, `metaAguaMl` ausente o `null` significa «automática».
  - Si hay un valor válido, es una meta propia.
  - Hay una función pura `resolverMetaAgua(guardada, perfil)`.
- **RF-2. Un solo bloque en Nutrición.** La tarjeta de la meta diaria muestra, en este orden:
  - las calorías, con su barra;
  - los 3 macros;
  - una sección «Agua» con «X de Y», su barra y los botones «− 250 ml» y «+ 250 ml»;
  - la nota «Meta automática según tu perfil…» o «Meta propia…».

  Desaparece la tarjeta de agua separada y su selector en línea («Cambiar meta»).
- **RF-3. Un solo editor.** El editor «Meta diaria» suma una sección «AGUA», con las opciones «Automática (X L)», 1,5, 2, 2,5, 3 y 3,5 L.
  - «Usar meta automática» pone en automático las calorías **y** el agua.
  - «Guardar meta» guarda las dos cosas.
- **RF-4. Inicio.** El bloque «Hoy» suma «Agua» («1,25 L / 3 L» con barra), en rejilla 2×2 (Entreno, Calorías, Agua, Estudio). Usa `FilaMetricas columnas={2}` (Spec 068).
- **RF-5. Recalcular (Spec 069).** El resumen del asistente guarda el agua como automática si no se tocó, y como propia si se ajustó con +/−.
- **RF-6. Compatibilidad.**
  - Quien ya eligió una meta de agua en la Spec 066 la conserva (es un valor válido).
  - Quien no eligió ninguna pasa de 2 L fijos a la automática.
  - El respaldo sigue llevando las preferencias.

## 3. Fuera de alcance
- Meta adaptativa por el peso real de varias semanas.
- Que la IA calcule o revise la meta (el dueño puede pedirlo después).

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `resolverMetaAgua`:
  - `null` → la calculada;
  - `2500` → 2500;
  - un valor inválido → la calculada;
  - al cambiar el peso del perfil, cambia la automática.
- **CA-2:** `guardarMetaAgua(null)` borra la meta propia y `cargarMetaAgua()` devuelve `null`. Un valor inválido sigue lanzando error.
- **CA-3:** Nutrición: una sola tarjeta con las calorías, los macros y el agua; no aparece «Cambiar meta de agua»; «+ 250 ml» sigue sumando y anunciando.
- **CA-4:** Editor: elegir 3 L y guardar llama a `guardarMetaAgua(3000)`; «Usar meta automática» llama a `guardarMetaNutricion({ modo: 'auto' })` y a `guardarMetaAgua(null)`; la tarjeta se actualiza sin salir de la pantalla.
- **CA-5:** Inicio muestra «Agua» con el agua de hoy y la meta resuelta, en 2×2.
- **CA-6:** Resumen de la Spec 069: sin tocar el agua, se guarda `null`; con +/−, el valor.
- **CA-7:** `npm run gate` en verde y prueba en el emulador al 100 % y al 130 %.
