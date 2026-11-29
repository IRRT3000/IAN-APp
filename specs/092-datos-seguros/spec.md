# Spec 092: Datos seguros al teclear y metas bien contadas

> Redactada por Claude Code el 2026-11-29 a partir del informe de los 7 testers (hallazgos 1, 6 y 7, y el 4 y el 10 de qa-límites).

## 1. Problema
- Escribir «82,5» en el peso de una serie guarda 825 kg: la coma se borra. Lo vieron 3 testers.
- La app acepta valores absurdos (99 999 kg × 99 999 reps, 26 series, 99 999 kcal) y algunos inválidos se corrigen en silencio.
- «Meta cumplida» sale en verde aunque te pases de calorías.

## 2. Requerimientos
- **RF-1. Peso de la serie** (`LiveModeModal`):
  - Acepta coma y punto. Se guarda con un solo separador, y se ignoran un segundo separador y lo que no sea número.
  - Teclado `decimal-pad`.
  - Las reps siguen siendo enteras.
  - La limpieza vive en una función pura `limpiarDecimal(texto, { decimales })` en `utils/entradaNumerica.js`, que reusan Físico y Nutrición si les hace falta.
- **RF-2. Topes de la serie.**
  - Peso entre 0 y 1000 kg; reps entre 1 y 200; hasta 20 series (al llegar, «Agregar serie» se desactiva con el texto «Máximo 20 series»).
  - Si algo queda fuera, la serie se marca y el mensaje dice qué falla, por ejemplo «Serie 2: el peso va de 0 a 1000 kg.». El mensaje se anuncia al lector de pantalla y no se guarda nada.
- **RF-3. Nombre de ejercicio nuevo:** como mucho 60 caracteres (`maxLength`).
- **RF-4. Comida manual** (`ModalComidaManual`):
  - Cada número acepta coma o punto.
  - Vacío cuenta como 0.
  - Un valor que no es número, es negativo o pasa el tope (kcal 10 000; cada macro 1000 g) muestra el error bajo el campo, desactiva «Guardar» y se anuncia una vez.
  - Ya no se convierte en 0 en silencio. La lógica va en `validarCamposComida(valores)` en `utils/validacionComida.js`.
- **RF-5. Minutos de estudio «Otro»:** si el texto tiene algo que no sea dígito, o queda en 0 o por encima de 720, el campo muestra «Escribe minutos enteros entre 1 y 720.» y no se guarda. Hoy «12,5» se convierte en 125.
- **RF-6. Estado de una meta** (`utils/estadoMeta.js`, puro): `estadoMeta(valor, meta, tipo)` devuelve `'sin-meta' | 'en-curso' | 'cumplida' | 'por-encima'`.
  - Tipo `'rango'` (calorías, carbohidratos y grasas): cumplida entre el 90 % y el 110 % de la meta; por encima de 110 %, `por-encima`.
  - Tipo `'minimo'` (proteína, agua, entreno, estudio): cumplida desde el 100 %.
- **RF-7. Dónde se usa:**
  - Nutrición: la métrica de calorías, su barra y las de carbohidratos y grasas usan el tipo `rango`; proteína usa `minimo`.
  - Inicio: el anillo de Calorías usa `rango`.
  - Con `por-encima` no hay check ni verde y la barra queda llena en su tono normal. Se mantiene «+X kcal sobre la meta» y para los macros sale «Por encima de la meta». No se usa rojo.
  - `AnilloProgreso`, `BarraProgreso` y `Metrica` aceptan `cumplida` desde fuera; sin esa prop siguen como hoy.

## 3. Fuera de alcance
La revisión de la foto con IA (sus números ya pasan por el saneado), Físico, el «Vas al día» de Inicio (Spec 104) y el aviso «¿seguro?» con valores grandes pero posibles.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `limpiarDecimal`: «82,5» → «82.5», «82.5» → «82.5», «8,2,5» → «8.2» (se ignora el segundo separador y se recorta a 1 decimal), «82.» → «82.», vacío o null → «», «abc12» → «12», con `decimales: 0` se quitan los separadores.
- **CA-2:** Test de UI de la serie: teclear «82,5» guarda 82,5 kg; 1001 kg o 201 reps muestran su mensaje, se anuncian y no guardan; la serie 21 no se puede añadir.
- **CA-3:** Tests de `validarCamposComida` y de UI: «12,5» se acepta, «abc», «-3» y «10001» muestran error y desactivan Guardar.
- **CA-4:** Test de minutos «Otro» con «0», «12,5» y «721».
- **CA-5:** Tests de `estadoMeta` en los bordes (89 %, 90 %, 110 %, 111 %, sin meta) y de UI: 1890 de 1740 kcal (108 %) cumplida; 2000 de 1740 (115 %) sin check y con «+260 kcal sobre la meta»; proteína al 150 % cumplida; anillo de Inicio igual.
- **CA-6:** `npm run gate` en verde; snapshots que cambien, justificados.
