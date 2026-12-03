# Spec 283: metas y perfil que respetan lo que elegiste

## Por qué
Ronda de testers del 2026-12-02, ronda 4 (`testers/ronda-20261202/hallazgos.json`). Todo cae en las metas de nutrición y en el formulario del perfil (alta y «Editar perfil»).
- **R4-11 (molesto, Sofía; verificado):** una menor de 17 años en «Mantener» (1840 kcal) toca «Perder grasa y ganar músculo» en Físico. La meta baja a 1660 kcal sin el aviso de menor que sí sale con «Bajar de peso» (Spec 274, CA-5). El aviso solo mira `'Definición'` (`useAccionesCambioFisico.js:63`), y «Recomposición» también es déficit (`AJUSTE_POR_OBJETIVO`, `metaNutricional.js:27`). La subida de proteína de 62 a 83 g con «No hago pesas» es lo previsto (Spec 267, y la 274 lo deja escrito): no cambia.
- **R4-14 (menor, Raúl; verificado):** adulto de 82 kg con proteína «Alta, 2 g por kilo». En «Tus metas», paso 6, pulsar «Bajar 50 kilocalorías» 25 veces baja la proteína de 160 a 85 g, y al mínimo guarda 48 g. Los macros se reescalan en proporción a las kcal (`reescalarMacros`, `useAccionesMetas.js:89-92`), sin respetar los g/kg elegidos ni la grasa mínima.
- **R4-15 (menor, Sofía, Valeria, Mateo y Raúl):** la estatura «161,5» sale en la tarjeta del paso como «161.5 cm», con punto (`renderPaso2Antropometria.js:165`), y al guardar queda en 162 sin avisar. El redondeo lo pide la Spec 277 (CA-7), pero los cuatro lo leen como que la app no les hizo caso.
- **R4-16 (menor, Valeria y Sofía):** «Editar perfil» pone como «Peso de hoy» el peso del alta (`useEstadoOnboarding.js:327` lee `pesoKgBase` primero). Al guardar sin tocarlo, el peso actual del perfil vuelve a ese valor (`storage.js:513-517`) y deja de coincidir con el último pesaje (74,6 frente a 74,3).

## Qué cambia
1. **Aviso de menor con cualquier déficit.** Para una persona menor de edad, cualquier objetivo con ajuste negativo de kcal pregunta antes, con el nombre del objetivo en el título: «Perder grasa y ganar músculo con menos de 18 años».
2. **Bajar kcal no baja la proteína.** En «Tus metas», cuando la persona cambia las kcal con «+» o «−», los macros se vuelven a repartir con su regla: la proteína en g/kg según su elección y la grasa con su mínimo. Los carbohidratos se quedan con lo que sobra (pueden llegar a 0).
3. **La estatura que se guarda.** La tarjeta del paso de medidas muestra la estatura redondeada a centímetros («162 cm»), que es lo que se guarda. El IMC se sigue calculando con el decimal (Spec 277).
4. **«Peso de hoy» es el de hoy.** En «Editar perfil», el campo «Peso de hoy» trae el peso actual del perfil (el último pesaje). Si no se toca, guardar no cambia ni el peso actual ni el del alta. Si se cambia, se guarda como peso actual y el peso del alta queda igual.

## Criterios de aceptación
- CA-1 (R4-11): en `cambiarObjetivo` (`useAccionesCambioFisico.js:63`), la condición es `(AJUSTE_POR_OBJETIVO[nuevoObjetivo] ?? 0) < 0 && esMenorConPerfilReal(perfilActivo)`. El título es `${etiquetaObjetivo(nuevoObjetivo)} con menos de 18 años`: con «Definición» sale «Bajar de peso con menos de 18 años», igual que hoy. El texto y los botones no cambian. Con la menor del caso, tocar «Perder grasa y ganar músculo» abre «Perder grasa y ganar músculo con menos de 18 años». «Cancelar» deja «Mantener» y 1840 kcal. Con un adulto, o con «Ganar músculo», no sale ninguna pregunta.
- CA-2 (R4-14): función nueva `macrosParaKcal(perfil, calorias, fechaReferencia = new Date())` en `src/utils/metaNutricional.js`. Devuelve `repartoMacros` con el peso, el peso de referencia, el objetivo, la preferencia, `prudente` y `sinPesas` del perfil, igual que dentro de `detalleMetaNutricional`. `detalleMetaNutricional` la usa para sus macros, así que hay un solo cálculo y su resultado no cambia.
- CA-3 (R4-14): en `useAccionesMetas`, `macrosResumen` con kcal distintas a las calculadas es `macrosParaKcal(perfilBorrador, kcalResumen)` en lugar de `reescalarMacros`. Con el caso del verificador (hombre, 31 años, 179 cm, 82 kg, Mantener, Ligera, 4 días, proteína Alta), tras 25 «Bajar 50 kilocalorías» la proteína sigue en 160 g y la grasa no baja de 48 g. Al guardar, `@fitness_tracker_meta_nutricion_v1` queda con esos macros.
- CA-4 (R4-15): en `renderPaso2Antropometria.js:165`, la estatura de la tarjeta es `Math.round(estaturaCm)` cuando es número. Con «161,5», la tarjeta dice «162 cm» y el IMC usa 161,5 (con 52 kg, 19,9). Con «175», «175 cm» como hoy. El campo sigue mostrando «161,5».
- CA-5 (R4-16): con `modoEdicion`, el peso inicial del formulario es `pesoKgActual ?? pesoKgBase ?? pesoInicialKg` (en el alta, el orden de hoy). `useAccionesOnboarding` recibe `pesoPerfilInicial` (el peso con que se rellenó el campo). Al guardar en edición (`modoEdicion` y perfil ya completo):
  - Si el peso redondeado es igual a `pesoPerfilInicial`, el payload no lleva `pesoKgBase` ni `pesoInicialKg` y lleva `actualizarPesoActual: false`.
  - Si cambió, no lleva `pesoKgBase` ni `pesoInicialKg` y lleva `pesoKgActual: <peso nuevo>`.
  En el alta, el payload es el de hoy. Con un perfil de base 74,6 y actual 74,3: el campo muestra 74,3; guardar sin tocar deja 74,3 y 74,6; cambiar a 74,0 deja 74,0 de actual y 74,6 de alta.
- CA-6: los tests existentes siguen en verde. Los que fijan el reescalado de «Tus metas», el peso del alta en «Editar perfil» o la estatura con decimal en la tarjeta se actualizan a propósito y se anotan en `tasks.md`.

## Fuera de alcance
- Aviso de meta muy baja para adultos (R4-13: función nueva, propuesta para Ian).
- Aviso suave para un peso objetivo bajo en menores (R4-12: propuesta para Ian).
- El reescalado de «Editar meta diaria» (`ModalMetaNutricion.jsx:126`, Spec 029 CA-4): no se reportó y su meta propia es manual.
- Anotar un pesaje nuevo al cambiar el peso en «Editar perfil».
