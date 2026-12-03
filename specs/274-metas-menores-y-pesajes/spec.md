# Spec 274: metas seguras para menores y un aviso de meta que no salta con cada pesaje

## Por qué
Ronda de testers del 2026-12-02, ronda 3 (`testers/ronda-20261202/hallazgos.json`).
- **R3-29 (bloqueante, Sofía):** con un perfil de 17 años y 52 kg, en Nutrición → «Editar meta diaria» → «Meta propia» se puede guardar 1000 kcal. La app dice «Meta guardada» sin ningún aviso. El único mínimo es el general de 800 kcal (`LIMITES_META_NUTRICION`), el mismo que para un adulto. En el alta y en «Tus metas», en cambio, un menor nunca baja del 90 % de su gasto (`useAccionesMetas.js:77-83`) y ve el aviso «Tienes menos de 18 años: usamos un ajuste suave…».
- **R3-30 (molesto, Sofía):** siendo menor, cambiar el objetivo a «Bajar de peso» en Físico solo muestra el aviso con «Deshacer». No sale el aviso de menor que sí sale en «Tus metas». La meta automática sí respeta los topes de menor (`caloriasConObjetivo`, déficit de 10 % como mucho); la proteína sube de 62 a 83 g porque la tabla de la Spec 267 sin pesas da 1,6 g/kg para bajar de peso (antes 1,2 g/kg para mantener). Esto último es lo previsto y no cambia.
- **R3-5 (menor, Andrés, Diego y Nico):** al anotar el peso cada día (72,8 → 72,6 → 73,0), la meta automática cambia unos 10 kcal y cada vez sale «Tu meta se ajustó a 2950 kcal por tu nuevo peso», luego a 2940 y otra vez a 2950. Un cambio tan pequeño es ruido del pesaje diario, no una noticia.

## Qué cambia
1. **Mínimo de meta propia para menores.** En el editor de la meta diaria, si el perfil es de un menor de 18 años, la meta propia no puede bajar del mismo mínimo que usa «Tus metas»: el 90 % de su gasto diario, redondeado a 10 hacia arriba, y nunca menos de 800. El editor lo dice antes de que la persona escriba, con el mismo texto suave del alta.
2. **Aviso al cambiar a «Bajar de peso» siendo menor.** Antes de guardar el objetivo, la app pregunta con el mismo mensaje de menor. Si la persona confirma, se guarda como hoy (con «Deshacer»); si cancela, nada cambia.
3. **Aviso de meta solo con cambios que importan.** Tras un pesaje, el aviso «Tu meta se ajustó a … kcal» solo sale si la meta automática cambia 50 kcal o más. La meta sigue calculándose igual (con el último peso); solo se deja de avisar del ruido.

## Criterios de aceptación
- CA-1 (R3-29): nueva función pura `kcalMinimaMetaPropia(perfil, fechaReferencia)` en `src/utils/metaNutricional.js`. También exporta `esMenorConPerfilReal(perfil, fechaReferencia)`: true solo si el alta está completada (`onboardingCompletado === true`), la fecha de nacimiento es una fecha local válida y la edad es menor de 18. Para un adulto, sin perfil, sin fecha válida o con el perfil sin completar (el perfil por defecto, aunque su fecha dé 16 años), `kcalMinimaMetaPropia` devuelve `LIMITES_KCAL.min` (800). Para un menor (`esMenorConPerfilReal`) devuelve `max(800, ceil(gasto × 0,9 / 10) × 10)`, con el `gasto` de `detalleMetaNutricional(perfil)`. Con el perfil de Sofía (Mujer, 17 años, 52 kg, 160 cm, Mantenimiento, actividad ligera, 3 días) el valor es mayor que 1000.
- CA-2 (R3-29): `validarMetaEditada(valores, { kcalMin })` usa `kcalMin` como mínimo cuando se pasa (por defecto, el de `LIMITES_META_NUTRICION`). Con un menor, guardar 1000 kcal en «Meta propia» muestra el error «Por tener menos de 18 años, la meta no baja de N kcal.», lo anuncia y no llama a `onGuardar`. Con N kcal o más, guarda como hoy. Un adulto, alguien sin perfil o con el perfil sin completar puede seguir guardando 1000 kcal.
- CA-3 (R3-29): con un perfil menor, el editor muestra bajo «Meta propia» (`testID="linea-meta-menor"`) el texto «Tienes menos de 18 años: tu meta no baja de N kcal. Antes de hacer dieta, consúltalo con un profesional de la salud.». Con un adulto, sin perfil, sin fecha de nacimiento o con el perfil sin completar, no sale.
- CA-4 (R3-29): «Usar meta automática» y un guardado sin tocar las cifras (solo el agua) no cambian para nadie.
- CA-5 (R3-30): en Físico, si el perfil es de un menor (`esMenorConPerfilReal`) y el objetivo nuevo es `Definición`, antes de llamar a `actualizarObjetivoPerfil` sale `mostrarAlerta('Bajar de peso con menos de 18 años', 'Usaremos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.', [Cancelar, Cambiar objetivo])`. «Cancelar» no guarda nada. «Cambiar objetivo» sigue el camino de hoy (guardado, aviso con «Deshacer»). Con un adulto, con el perfil sin completar, sin fecha de nacimiento o con otro objetivo, no hay pregunta.
- CA-6 (R3-5): `avisoMetaPorPeso` devuelve el aviso solo si `|kcal después − kcal antes| ≥ 50` (`UMBRAL_AVISO_META_KCAL = 50`, exportado). Con 10 kcal de diferencia devuelve null. El resto de casos de la Spec 267 (meta manual, perfil incompleto, sin cambio) siguen dando null.
- CA-7: los tests existentes siguen en verde; solo se ajusta el test de `spec267` que usaba un cambio de menos de 50 kcal, si lo hay (se anota en `tasks.md`).

## Fuera de alcance
- Calcular la meta con la tendencia del peso en lugar del último pesaje (anotado como propuesta para Ian).
- Cambiar la tabla de proteína de la Spec 267 para menores.
- Avisos de menor en otras pantallas.
