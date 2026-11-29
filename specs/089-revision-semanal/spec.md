# Spec 089: Revisión semanal con gasto calórico adaptativo

> Redactada por Claude Code el 2026-11-29. Idea M del documento de ideas: «Revisión semanal: TDEE adaptativo que propone nueva meta de kcal». Sin IA (la clave propia es temporal): todo es cálculo local.

## 1. Problema
La meta de calorías sale de fórmulas (Spec 069) que pueden fallar ±20 % para una persona concreta. Con las comidas y el peso que ya registra el usuario se puede medir su gasto real (como MacroFactor) y proponerle una meta ajustada.

## 2. Requerimientos
- **RF-1. Gasto estimado** (`utils/gastoAdaptativo.js`, puro). Hoy queda fuera: solo cuentan datos hasta ayer.
  - Peso: los pesajes de los últimos 28 días (uno por día, `seriePeso`). Hacen falta 4 o más y 14 días o más entre el primero y el último. Ese intervalo es el **tramo**. El cambio de peso es la pendiente por mínimos cuadrados de los pesos crudos multiplicada por los días del tramo (la media exponencial de la Spec 081 se retrasa y sesgaría el cálculo).
  - Comida: solo los días del tramo (del primer pesaje, incluido, al último, excluido). Un día cuenta como completo si suma al menos `max(800, 50 % de la meta activa)` kcal. Hacen falta 10 días completos o más y que sean al menos el 70 % del tramo. La media de kcal sale de esos días.
  - Gasto = media de kcal − cambio × 7700 / días del tramo, redondeado a 10. Fuera de 1000–6000 → sin estimación (`falta: 'datos'`, con un texto neutro).
  - Devuelve `{ gasto, mediaKcal, diasComida, diasTramo, cambioKg }` o `{ falta: 'comidas' | 'peso' | 'datos' }`.
  - Limitaciones conocidas: con pocos pesajes el ruido del agua puede mover el gasto unas ±200 kcal; el filtro del 50 % descarta días en que el usuario de verdad comió poco y sesga la media al alza. Se acepta porque el tope de ±300 kcal por revisión frena los errores grandes.
- **RF-2. Meta propuesta.** Se aplica al gasto medido el mismo cálculo de la meta automática: `caloriasConObjetivo` (ajuste por ritmo u objetivo, topes del 25 % / 15 % sobre ese gasto), luego el cambio frente a la meta activa se limita a ±300 kcal, luego el piso de la app (`aplicarPisoKcal`: basal y 1500 hombre / 1200 mujer) y el redondeo a 10. Macros con `repartoMacros` y el peso actual del perfil, cada uno con tope de 1000 g. Solo se ofrece si hay perfil completo, el usuario es mayor de edad y la diferencia con la meta activa es de 100 kcal o más.
- **RF-3. Tarjeta «Revisión semanal»** en Nutrición, debajo de la media de la semana, solo viendo hoy.
  - Con estimación: «Tu gasto real estimado: 2450 kcal al día» y el detalle («En 18 días comiste 2150 kcal de media y tu peso bajó 0,9 kg.»). Si hay propuesta, el botón «Usar 2300 kcal como meta» (secundario) con la nota «Pasará a ser tu meta propia; puedes volver a la automática en Editar meta». Si no hay propuesta: «Tu meta ya encaja con tu gasto real.» Al pulsar, `guardarMetaNutricion({ modo: 'manual', … })`, háptico de éxito y anuncio «Meta actualizada a 2300 kcal». Si falla, `mostrarAlerta`. Un segundo toque mientras guarda no hace nada.
  - Sin estimación: una línea con lo que falta (comidas: al menos 10 días en 2 semanas; peso: al menos 4 veces en 2 semanas).
  - Nota fija: «Funciona mejor si registras todo lo que comes.»
- **RF-4.** Los pesos se leen con `cargarCambiosFisicos` dentro de la tarjeta (Nutrición no los tiene), con bandera `vigente`.

## 3. Fuera de alcance
Resumen con IA, avisos o programación semanal, historial de revisiones, ajuste automático sin tocar.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `estimarGasto`: caso normal (número exacto), menos de 10 días completos o menos del 70 % del tramo, días bajo el mínimo fuera, comidas fuera del tramo ignoradas, menos de 4 pesos o tramo < 14 días, fuera de rango, pesos y comidas de hoy excluidos.
- **CA-2:** Tests de `metaPropuesta`: ajuste por objetivo, piso, tope de ±300, umbral de 100, macros con tope de 1000 g, sin perfil completo o menor de edad → null.
- **CA-3:** Test de UI: con datos aparece el gasto y el botón; pulsar guarda la meta manual con sus macros; doble toque guarda una sola vez; si falla avisa; sin perfil completo no hay botón; sin datos aparece lo que falta.
- **CA-4:** `npm run gate` en verde; snapshots sin cambios o justificados.
