# Spec 104 — Anillos con meta visible, leyenda del mapa y contraste de los controles

Origen: pruebas con 7 perfiles (2026-11-29), hallazgo 19 y la tabla de accesibilidad. Los seis anillos de Inicio muestran «0», «351», «250 ml» sin la meta a la vista: la meta solo está en el nombre accesible. El mapa de calor no tiene leyenda en Inicio, y sus niveles se distinguen solo por el tono de gris. «Tu año» dice «Entreno, comida, agua y estudio» y su pie dice «6 áreas». Con zoom al 200 % los anillos se solapan y las etiquetas se cortan («CALO…», «ENTRE…»), y en el resumen de metas del alta «CARBOHIDRAT/OS» se parte a media palabra. Los bordes de los campos dan 1,31:1, las celdas vacías del mapa 1,15:1 y la pista de los anillos unos 1,5:1. Al cambiar el año en «Tu año» el lector no dice qué año queda. Los anillos llevan `aria-valuenow` sin rol (axe, 6 casos).

Don Ernesto (68 años): «Los círculos de arriba y el calendario de colores no sé qué significan». Laura (baja visión): «Con zoom los anillos se montan y no sé si dice Calorías o Calo».

## 1. Objetivo
Que cada anillo diga cuánto llevas y cuánto es la meta, que el mapa explique sus niveles con texto, que el número de áreas sea el mismo en todas partes, y que anillos, celdas y campos se vean con al menos 3:1 de contraste. Todo debe seguir legible con letra grande o zoom, con la paleta sobria «Grafito y salvia» (sin colores nuevos brillantes).

## 2. Requisitos
- **RF-1. Meta bajo cada anillo:** debajo de cada anillo, la línea de cifra muestra el valor y la meta. El valor va en el estilo actual (`headline`) y « / meta» en `caption` con `textSecondary`. Si no cabe en una línea, la meta pasa a la siguiente; nunca se corta con «…».
  - **Calorías:** «351 / 1690». Sin meta: «351».
  - **Agua:** «750 ml / 2 L» con `formatearCantidadAgua` en los dos lados. Sin meta: «750 ml».
  - **Estudio:** «20 / 60 min».
  - **Ánimo:** «3 / 5». Sin registro: «–».
  - **Sueño:** «6,5 / 7 h». Sin registro: «–».
  - **Entreno:** no tiene meta numérica (la cifra cuenta registros, Spec 097). Muestra «Hecho» con al menos un registro hoy y «–» sin ninguno.
  - Los nombres accesibles de los anillos no cambian (ya incluyen la meta; el de Entreno sale de `textoEntrenoDia`, Spec 097).
- **RF-2. Anillos que se reorganizan:** el número de columnas sale del ancho real de la fila (medido con `onLayout`) y de la escala de letra, no de un umbral fijo de pantalla.
  - Ancho mínimo de una celda: 96 × escala, donde escala es `fontScale` acotado entre 1 y `TOKENS.escalaTexto.max`.
  - 3 columnas si caben; si no, 2; si no, 1.
  - Las etiquetas («CALORÍAS», «ENTRENO») ya no llevan `numberOfLines={1}`: con el ancho mínimo caben enteras, y si el texto crece más pasan de línea por palabras.
  - Funciona con cualquier escala de letra, también la que añada la Spec 103 (Configuración, tamaño de texto): la regla recibe la escala como parámetro.
- **RF-3. Rol de los anillos:** `AnilloProgreso` expone `accessibilityRole="progressbar"` con `aria-valuemin` 0, `aria-valuemax` 100 y `aria-valuenow` (el porcentaje que ya calcula). Nunca `accessibilityState`.
- **RF-4. Contraste de 3:1 o más (WCAG 1.4.11):** un token nuevo `borderControl` (`#706D67`, gris cálido de la misma familia) que da 4,07:1 sobre `canvas`, 3,63:1 sobre `surface`, 3,34:1 sobre `surfaceElevated` y 3,16:1 sobre `surfaceInteractive`.
  - **Pista de los anillos:** usa `borderControl`. El trazo en curso es `accentWhite` en los seis anillos (4,3:1 sobre la pista); el agua deja su tono azulado solo en el anillo, porque daría 2,2:1 sobre la pista. Al cumplir, el trazo sigue en salvia con su check.
  - **Celdas del mapa:** el borde de los niveles 0, 1 y 2 pasa a `borderControl` (antes 1,15:1, 1,68:1 y 2,99:1 sobre `surface`). Los niveles 3 y 4 ya superan 3:1 con su fondo. Las celdas futuras y los huecos no cambian.
  - **Campos de texto:** el borde en reposo de todo `TextInput` de la app pasa a `borderControl`. Los bordes de error (`danger`) y de foco no cambian.
  - Las barras de progreso (`BarraProgreso`, `TarjetaMotivacion`) y los bordes de tarjetas no cambian.
- **RF-5. Leyenda del mapa:** un componente `LeyendaNiveles` con cinco muestras, cada una con su texto debajo: «Nada», «Poco», «La mitad», «Casi», «Completo». Debajo, una línea: «Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.».
  - Aparece bajo el mapa del mes en Inicio y sustituye a la «ESCALA DE CONSISTENCIA» de «Tu año».
  - Las muestras usan la misma paleta de niveles que las celdas (`PALETA_NIVELES_VASO`), con el borde nuevo.
  - Es un solo elemento para el lector: «Leyenda del mapa: nivel 0, nada; nivel 1, poco; nivel 2, la mitad; nivel 3, casi; nivel 4, completo. Cada día suma 6 áreas: …». Así coincide con el «nivel 3 de 4» de cada celda.
  - Con letra grande, las muestras pasan a otra fila (`flexWrap`) en lugar de encogerse.
- **RF-6. El mismo número de áreas en todas partes:** la lista de áreas vive en una constante `AREAS_DEL_DIA` en `utils/waterGlassEngine.js`, junto a `calcularAreasDia`. La leyenda, el subtítulo de «Tu año» («Las 6 áreas de cada día») y el pie salen de ella. El texto «Entreno, comida, agua y estudio de cada día» desaparece.
- **RF-7. Anunciar el año:** al pulsar «Año anterior» o «Año siguiente» en «Tu año» se llama a `anunciar('Mostrando 2025')` con el año nuevo. El año visible tiene el nombre accesible «Año 2026». Los nombres de los botones no cambian.
- **RF-8. Macros del resumen de metas del alta:** en el resumen final del onboarding, Proteína, Carbohidratos y Grasa pasan de tres columnas estrechas a tres filas (nombre a la izquierda y gramos a la derecha), para que ningún nombre se parta a media palabra con ninguna escala. Los nombres accesibles no cambian.

## 3. Fuera de alcance
- La pantalla «Cómo leer esto» y la ayuda «?» que pidió Don Ernesto.
- Un patrón dentro de cada celda del mapa: el nivel lo explican la leyenda con texto y el nombre accesible de cada celda.
- Recorrer el mapa anual con flechas o por meses (hallazgo 5 de accesibilidad) y el tamaño de 14 × 14 de sus celdas.
- «ENTRENANDO Hoy» en Físico y «Recién iniciado» en Configuración: no son de los anillos. Salen de `fechaInicioEntreno` igual a hoy; la Spec 095 hace tecleable esa fecha y la 093 muestra «—» sin perfil completo.
- La diferencia 1690 / 1700 kcal entre Inicio y Nutrición y los dos pesos del mismo día (hallazgo 20): necesita su propia investigación.
- El contraste de `BarraProgreso`, de los bordes de tarjetas y de las celdas futuras; el «+» flotante sobre los anillos con zoom (Spec 093); las pestañas cortadas («Entr…»).
- Un tamaño de texto propio de la app (Spec 103).

## 4. Criterios de Aceptación
- **CA-1 Texto de meta:** `textoCifraAnillo` devuelve:
  - calorías 351 con meta 1690 → `{ valor: '351', meta: ' / 1690' }`; sin meta → `meta: null`;
  - agua 750 con meta 2000 → «750 ml» y « / 2 L»;
  - estudio 20 con meta 60 → «20» y « / 60 min»;
  - ánimo 3 → «3» y « / 5»; ánimo `null` → «–» sin meta;
  - sueño 6,5 → «6,5» y « / 7 h»;
  - entreno 0 → «–»; entreno 2 → «Hecho»; los dos sin meta.
- **CA-2 Columnas:** `columnasAnillos({ ancho, escala })` da 3 con (358, 1), 2 con (358, 1,4), 3 con (288, 1), 2 con (288, 1,4), 1 con (163, 1) y 1 con ancho 0. Una escala de 2 se acota a `TOKENS.escalaTexto.max`.
- **CA-3 Inicio (UI):** con 351 kcal y meta 1690 se ve «351» y « / 1690» bajo el anillo de calorías. Tras un evento `layout` de 163 de ancho, cada celda ocupa el 100 %; con 358, el 33,33 %. Ninguna etiqueta de anillo tiene `numberOfLines`.
- **CA-4 Rol:** el `testID` `anillo-progreso` tiene `accessibilityRole` `progressbar`, `aria-valuemin` 0, `aria-valuemax` 100 y `aria-valuenow` igual al porcentaje; el test de la Spec 097 que lee `aria-valuenow` sigue en verde.
- **CA-5 Contraste:** en `contrasteTokens.test.js`, `borderControl` ≥ 3:1 sobre `canvas`, `surface`, `surfaceElevated` y `surfaceInteractive`; `accentWhite` ≥ 3:1 sobre `borderControl`; el borde de los niveles 0 a 2 y el fondo de los niveles 3 y 4 ≥ 3:1 sobre `surface`.
- **CA-6 Pista y celdas (UI):** el primer `Circle` de `AnilloProgreso` tiene `stroke` igual a `borderControl`. Una celda de nivel 0 tiene `borderColor` `borderControl` y la de hoy sigue con `borderFocus`.
- **CA-7 Campos:** en `ModalAnotarPeso`, `ModalComidaManual`, `SesionEstudioModal`, `ModalMetaNutricion` y el buscador del catálogo, cada `TextInput` en reposo tiene `borderColor` `borderControl` (con `StyleSheet.flatten`). Con error, sigue en `danger`. Una búsqueda `grep` de los estilos de `TextInput` listada en `tasks.md` no deja ninguno con `borderDefault`, `borderStrong` ni `borderSubtle`.
- **CA-8 Leyenda:** en Inicio y en «Tu año» se ven los cinco textos «Nada», «Poco», «La mitad», «Casi» y «Completo» y la línea de las 6 áreas. Su nombre accesible es el de RF-5. «ESCALA DE CONSISTENCIA» ya no aparece.
- **CA-9 Áreas:** `AREAS_DEL_DIA.length` es igual a `Object.keys(calcularAreasDia({}, null)).length` (6). El subtítulo de «Tu año» es «Las 6 áreas de cada día». Ningún archivo de `src/components` contiene «Entreno, comida, agua y estudio».
- **CA-10 Año:** en «Tu año» de 2026, pulsar «Año anterior» llama a `onYearChange(2025)` y a `anunciar('Mostrando 2025')`. Con 2025, «Año siguiente» anuncia «Mostrando 2026». El año visible tiene el nombre «Año 2026».
- **CA-11 Macros del alta:** en el resumen de metas, «CARBOHIDRATOS» está en un `Text` cuya fila usa `flexDirection: 'row'` con el valor a la derecha, y las tres filas van en columna. Los nombres «Carbohidratos: N gramos» siguen.
- **CA-12 Reglas:** ningún archivo tocado usa `accessibilityState`, `toISOString`, `new Date('AAAA-MM-DD')` ni `console.warn`. Márgenes y tamaños nuevos en la escala de 4 pt y con `TOKENS`.
- **CA-13:** `npm run gate` en verde; los snapshots que cambien, justificados en `tasks.md`.
