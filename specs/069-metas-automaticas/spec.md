# Spec 069: Metas automáticas desde el onboarding

> Redactada por Claude Code el 2026-11-28, después de que el dueño probó la app en su celular.

## 1. Problema
La app ya calcula una meta «automática» de calorías y macros (`utils/metaNutricional.js`, Spec 028), pero con datos fijos: un factor de actividad de 1,55 para todo el mundo, ajustes por objetivo en porcentaje y 2 g de proteína por kilo. Por eso el número no se parece al de cada persona y el dueño acaba escribiendo su meta a mano. La meta de agua (Spec 066) es siempre 2000 ml hasta que se cambia a mano.

Al terminar el onboarding, la app debe calcular la meta de calorías, los macros (proteína, carbohidratos y grasa) y el agua diaria a partir del perfil, con unas pocas preguntas más que hoy no se hacen.

## 2. Datos que faltan y por qué
Lo que hacen las apps de referencia (MacroFactor, Cronometer, MyFitnessPal, Fitbod) y las guías (ISSN para proteína; EFSA para agua):
- **Actividad diaria fuera del gimnasio** (trabajo sentado, de pie, físico). Es lo que más mueve el gasto de un día.
- **Días de entreno por semana.** Separarlo de la actividad diaria evita contar dos veces el gimnasio.
- **Ritmo del objetivo** (por ejemplo, perder 0,25 o 0,5 kg por semana). Sin ritmo, el déficit es un porcentaje que no significa nada para el usuario.
- **Preferencia de proteína** (normal, alta, muy alta). Dentro de lo que dicen las guías, cambia según la persona.
- **% de grasa corporal, opcional.** Si se sabe, el gasto basal es más preciso (Katch-McArdle).

La edad, el sexo, la estatura, el peso y el objetivo ya los pide el onboarding.

## 3. Fórmulas (documentadas aquí y en el código)
1. **Gasto basal.** Mifflin-St Jeor: `10 × peso + 6,25 × estatura − 5 × edad + 5` (hombre) o `− 161` (mujer). Si el usuario dio su % de grasa (5–60 %): Katch-McArdle, `370 + 21,6 × masa magra`, con masa magra = `peso × (1 − %grasa / 100)`.
2. **Factor de actividad.** Base por actividad diaria: sedentaria 1,2; ligera 1,3; activa 1,4; muy activa 1,5. Más 0,05 por cada día de entreno a la semana (0–7). Se limita entre 1,2 y 1,9. Ejemplo: ligera y 3 días = 1,45.
3. **Gasto diario** = basal × factor.
4. **Ajuste por objetivo.**
   - Mantenimiento: 0.
   - Recomposición: −10 % del gasto.
   - Definición: déficit = ritmo × 1100 kcal/día (7700 kcal por kg ÷ 7). Ritmos: 0,25, 0,5 (por defecto) o 0,75 kg/semana.
   - Volumen: superávit = ritmo × 1100 kcal/día. Ritmos: 0,25 (por defecto) o 0,5 kg/semana.
5. **Límites seguros.**
   - Adultos: el déficit no pasa del 25 % del gasto y el superávit no pasa del 15 %. Las calorías nunca bajan del basal ni de 1500 (hombre) o 1200 (mujer).
   - **Menores de 18:** el déficit y el superávit no pasan del 10 % del gasto, las calorías nunca bajan del 90 % del gasto ni del basal, y en el paso del ritmo solo se ofrece 0,25 kg/semana. En el resumen se muestra: «Tienes menos de 18 años: usamos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.»
   - Las calorías se redondean a 10 y quedan entre 800 y 8000 (límites de la meta).
6. **Proteína (g por kg de peso).** Normal 1,6; alta 2,0; muy alta 2,2. «Según mi objetivo» (por defecto): Definición y Recomposición 2,0; Volumen 1,8; Mantenimiento 1,6.
7. **Grasa.** El 25 % de las calorías, con un mínimo de 0,6 g/kg.
8. **Carbohidratos.** Lo que queda: `(kcal − proteína × 4 − kcal de grasa) / 4`, nunca negativo.
9. **Agua.** `35 ml × peso + 500 ml × días de entreno / 7`, más 250 ml (activa) o 500 ml (muy activa). Se redondea a la opción de 500 en 500 más cercana entre 1500 y 3500 ml, que son las que admite la meta de agua (Spec 066).

**Compatibilidad.** Un perfil guardado antes de esta spec (sin actividad, días, ritmo ni preferencia de proteína) da los mismos números que hoy (factor 1,55, ajustes en porcentaje y 2 g/kg), salvo los límites para menores y los pisos de seguridad en casos extremos, que se aplican siempre. Los pisos de calorías solo actúan cuando hay déficit.

## 4. Requerimientos Funcionales
- **RF-1. Cinco preguntas nuevas** en el primer onboarding (v3), después de «Objetivo», una por pantalla. «Editar perfil» sigue con sus 6 pasos; las preguntas nuevas se responden con «Recalcular» (RF-5). En el primer onboarding, el perfil se guarda al pasar el paso 6 (como hoy), así que salir a mitad de las preguntas nuevas no pierde nada:
  1. Actividad diaria (4 opciones con ejemplos; por defecto «Ligera»).
  2. Días de entreno por semana (selector 0–7; por defecto la meta semanal de entrenos, que ya existe y por defecto es 3).
  3. Ritmo (solo si el objetivo es Definición o Volumen; con Mantenimiento y Recomposición el paso no aparece y el contador no lo cuenta).
  4. Proteína (Según mi objetivo / Normal / Alta / Muy alta).
  5. % de grasa (opcional: «No lo sé» por defecto, o un valor de 5 a 60 con +/−).
- **RF-2. «Saltar».** Cada pregunta nueva se puede saltar: se queda el valor por defecto y se pasa a la siguiente. En el primer onboarding, el botón «Saltar» de la cabecera hace esto en las preguntas nuevas (en las 6 primeras sigue cerrando el onboarding sin guardar, Spec 050). En los modos de edición, la cabecera conserva su «×» y debajo de las opciones aparece «Saltar esta pregunta».
- **RF-3. Resumen editable «Tu meta diaria».** Último paso antes de guardar. Muestra las calorías, la proteína, los carbohidratos, la grasa y el agua calculados, con una línea que explica de dónde salen («Gasto estimado 2670 kcal · objetivo −550 kcal»). Las calorías se ajustan con +/− de 50 en 50 (los macros se reescalan como en el editor de metas) y el agua con +/− de 500. Para menores de 18 se ve el aviso del punto 5.
- **RF-4. Guardar.** Con «Guardar perfil» (o «Guardar metas» en el modo metas) se guarda el perfil con los datos nuevos, la meta de agua y la meta de calorías: modo automático si no se tocaron las calorías y meta propia si se ajustaron. Si el usuario tenía una meta propia, el resumen lo avisa («Reemplaza tu meta propia de 2400 kcal») y al guardar se reemplaza.
- **RF-5. Recalcular.** Los usuarios que ya existen pueden recalcular sus metas:
  - desde Configuración, con «Recalcular mis metas»;
  - desde el editor de metas de Nutrición, con «Recalcular con preguntas».

  Las dos opciones abren el mismo asistente solo con las preguntas nuevas y el resumen (modo metas). Al guardar, Nutrición y la tarjeta de agua se actualizan sin salir de la pantalla.
- **RF-6. Perfil.** Campos nuevos en el perfil, saneados al cargar: `nivelActividad` (`sedentaria`, `ligera`, `activa`, `muy_activa`), `diasEntrenoSemana` (0–7), `ritmoKgSemana` (0,25, 0,5 o 0,75; o `null`), `preferenciaProteina` (`auto`, `normal`, `alta`, `muy_alta`) y `porcentajeGrasa` (5–60 o `null`). Un valor inválido se descarta.

## 5. Fuera de alcance
- Ajustar la meta con el peso real de las semanas siguientes (meta adaptativa).
- Calcular la proteína sobre la masa magra.

## 6. Criterios de Aceptación
- **CA-1:** Tests puros de `calcularMetaNutricional` con un caso a mano: hombre de 30 años, 80 kg y 180 cm, ligera, 4 días, Definición 0,5 → basal 1780, factor 1,5, gasto 2670, 2120 kcal, proteína 160 g, grasa 59 g, carbohidratos 238 g y agua 3000 ml. También Katch-McArdle con % de grasa, el tope del 25 % y el piso de 1500/1200.
- **CA-2:** Menor de 18 (16 años) con Definición: el déficit no pasa del 10 % del gasto y solo se ofrece el ritmo 0,25. Hay test puro y de UI, y el aviso aparece en el resumen.
- **CA-3:** Compatibilidad: con un perfil antiguo, el resultado es igual al de la fórmula de la Spec 028 (test con 4 perfiles adultos) y, en un perfil extremo, actúa el piso de seguridad.
- **CA-4:** Onboarding: con Mantenimiento hay 11 pasos y con Definición 12; el contador lo refleja; «Saltar» en una pregunta nueva avanza con el valor por defecto, y el perfil guardado lleva los campos nuevos. El snapshot del perfil enviado cambia solo por los campos nuevos.
- **CA-5:** Al guardar, el peso actual del perfil no cambia, y se llama a `guardarMetaAgua` con el valor del resumen y a `guardarMetaNutricion` con `{ modo: 'auto' }`, o con la meta propia si se ajustaron las calorías.
- **CA-6:** «Recalcular mis metas» (Configuración) y «Recalcular con preguntas» (editor de metas) abren el modo metas, que empieza en «Actividad diaria»; al guardar se recargan la meta de Nutrición y la de agua.
- **CA-7:** `npm run gate` en verde. Los snapshots que cambian se justifican. Se prueba en el emulador el flujo completo y el aviso para menores.
