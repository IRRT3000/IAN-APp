# Plan de la Spec 113

1. **Campo grande** (`src/components/onboarding/estilosParte3.js:341`, `campoNumeroGrande`): quitar `alignSelf: 'auto'` y dar un ancho fijo acotado, por ejemplo `width: 112`, con `maxWidth: '100%'`, `minWidth: 0` y `flexShrink: 1`. La fila contenedora es `instrumentReadoutRow` en `renderPaso2Antropometria.js:42,86,132`: comprobar que el texto de la unidad tiene `flexShrink: 0` y que la fila no fuerza el desborde. Medir en Chromium antes y después. Si cambia el snapshot `caracterizacionOnboarding`, que sea solo en ese estilo.
2. **Catálogo** (`src/constants/catalogoEjercicios.js`): aplicar la tabla de RF-2 con `nombresAnteriores` y `sinonimos`, igual que en la 112. Comprobar con el test de la 112 que los nombres normalizados siguen siendo únicos y que ningún nombre viejo choca con otro ejercicio. Revisar `imagenesEjercicios.js` y `plantillasRutina.js`, por si alguno se busca por nombre: deben usar `normalizarNombre`.
3. **Gemini** (`src/services/gemini.js`, líneas 215, 268, 276, 314, 323, 423, 430, 447, 450 y 522): crear `const objetivoTexto = etiquetaObjetivo(objetivo)` y usarlo en las frases de redacción (276, 323, 447, 450, 543 y similares). En las líneas «Objetivo actual: …» de contexto también se puede usar la etiqueta, porque la IA no necesita el valor interno. No cambian los esquemas JSON.
4. **Tests:** ampliar `__tests__/spec112LenguajeClaro.test.js` o crear `__tests__/spec113.test.js` con CA-2 y CA-3. CA-1 se comprueba con Playwright.
5. **Cierre:** `tasks.md`, una línea en MEMORY.md y el gate.

## Ajustes tras la revisión (mandan sobre lo anterior)
- **B1, campo grande.** No se quita `alignSelf: 'auto'`, porque la base `campoNumero` lleva `stretch` y la fila `instrumentReadoutRow` alinea por línea base (`baseline`) con «CM/KG». En `campoNumeroGrande` se quita solo `minWidth: 96` y, **solo en la web** (`Platform.OS === 'web'`), se pone `width: 112` con `minWidth: 0`. Así el nativo no cambia y su snapshot tampoco. La causa es que RNW da `size=20` al `<input>`, que con 28 px de fuente son unos 479 px.
- **CA-1, ampliado.** Mide las tres filas: estatura (42), peso (86) y peso objetivo (132). Con los valores máximos («250», «300,0»), a 320, 390 y 412 px. A 320 px la fila de peso objetivo tiene que caber con su etiqueta y «KG». Si no cabe, se le da `flexShrink: 1` al bloque izquierdo de `instrumentTopRow`.
- **Tests que hay que ajustar (tarea 4):**
  - `__tests__/spec112LenguajeClaro.test.js:98` deja de fijar `toHaveLength(12)` y comprueba que todos los `nombresAnteriores` resuelven a su nombre nuevo.
  - En `__tests__/rutinas.test.js:223`, «Face pull en polea alta 15» pasa a «Jalón a la cara en polea alta 15».
  - Se revisan los snapshots.
- **CA-2, precisado.** La comprobación mira solo `e.nombre`, sin distinguir mayúsculas. En `sinonimos`, y en el nombre viejo de `nombresAnteriores`, «Smith» y «Crunch» siguen. Los 11 cambios se listan en el test. «Smith» va en `sinonimos` de los dos press en máquina guiada.
- **Gemini, ampliado.**
  - Se corrigen las líneas: las de redacción son 215, 268, 276, 314, 323, 423, 430, 447 y 522. La 543 es un literal del esquema y no se toca.
  - `etiquetaObjetivo` se aplica después del `||` del valor por defecto (líneas 212, 522 y 978).
  - También se cambia el prompt de `src/utils/consejoDiario.js:156` («- Objetivo: …»), solo en esa línea, sin tocar `c.objetivo` ni `OBJETIVOS_CONSEJO`.
  - CA-3 cubre `gemini.js` y `consejoDiario` con la llamada simulada y comprueba sobre el texto del prompt que no aparece «Definición».
  - Se revisan los tests que usan 'Volumen' o 'Hipertrofia' y comparan el prompt exacto.
