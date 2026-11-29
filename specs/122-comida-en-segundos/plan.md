# Plan de la Spec 122

`NutricionView.jsx` tiene 1179 líneas: se localiza con `grep` y se lee por rangos.

## Pasos
1. **Datos** (`src/data/platosComunes.js`).
   - Es un array congelado de `{ id, nombre, porcion, kcal, proteinas, carbohidratos, grasas, grupo, sinonimos }`. `grupo` es uno de: `desayuno`, `plato`, `sopa`, `guarnicion`, `bocadillo`, `rapida`, `fruta`, `lacteo`, `bebida`, `snack` o `postre`.
   - Se escribe a mano, con valores de referencia generales y redondeados. No se copia ninguna base con licencia restrictiva.
   - Debe incluir platos de España (tortilla de patatas, paella, lentejas, gazpacho…) y de Latinoamérica (arepa, tacos al pastor, empanada, gallo pinto, arroz con frijoles, ceviche, chilaquiles…), además de básicos (huevo cocido, pan, plátano, yogur natural, café con leche, refresco…).
   - Cabecera con un comentario: «Valores aproximados por porción típica. No sustituyen una etiqueta nutricional».
2. **Búsqueda** (`src/utils/buscarPlatos.js`).
   - `normalizarBusqueda(t)` usa `normalizarTextoEjercicio` si es genérica. Si no, hace NFD, quita las marcas diacríticas, pasa a minúsculas y colapsa los espacios.
   - `buscarPlatos(texto, { misComidas = [], max = 20 })`:
     - Parte el texto en palabras.
     - Un plato coincide si todas las palabras aparecen en su nombre o en algún sinónimo, como prefijo de una palabra o como subcadena.
     - Ordena así: primero Mis comidas, después las coincidencias que empiezan igual que el nombre y, por último, el orden alfabético.
     - Devuelve `{ id, nombre, porcion, kcal, proteinas, carbohidratos, grasas, origen: 'mias' | 'comun' }`.
   - `platosDestacados()` devuelve 8 ids fijos.
   - `escalarPlato(plato, factor)` acepta los factores ½, 1, 1½ y 2. Redondea las kcal a entero y los macros a 1 decimal, como `normalizarComidaNueva`.
3. **Mis comidas: almacenamiento** (`src/services/misComidas.js`).
   - Clave: `@fitness_tracker_mis_comidas_v1`. Guarda una lista de `{ id, nombre (1–80), kcal (0–10000), proteinas, carbohidratos, grasas (0–1000), creadoEn }`. El tope es `MAX_MIS_COMIDAS = 50`.
   - Funciones:
     - `cargarMisComidas()`: tolerante, descarta las entradas que no son válidas.
     - `guardarEnMisComidas(comida)`: lanza `ErrorTopeMisComidas` al llegar a 50. Si ya hay una con el mismo nombre normalizado, la actualiza en lugar de duplicarla.
     - `quitarDeMisComidas(id)`.
     - `restaurarEnMisComidas(item, indice)`, para «Deshacer».
   - Las escrituras usan `encolarClave` (de `storage.js`, si se exporta; si no, una cola local igual) y son inmutables.
   - Respaldo:
     - Se añade a `CLAVES_EXACTAS` (`respaldo.js:73`).
     - Se añade un saneador a `SANEADORES` (`respaldo.js:104`) que filtra con `esMiComidaValida`, para que una entrada mala no invalide el respaldo. Hay que comprobar en `validarRespaldo` que la clave con un array pase la validación por tipo; si existe una lista de validadores por clave, se añade allí uno laxo (`Array.isArray`).
     - «Borrar todo» la cubre por el prefijo `@fitness_tracker_`.
4. **Hoja «Buscar plato»** (`src/components/nutricion/HojaBuscarPlato.jsx`).
   - `ModalAccesible` con título «Buscar plato» y un `TextInput` con `autoFocus`, `accessibilityLabel="Buscar plato"` y `returnKeyType="search"`.
   - Debajo va una `FlatList` (o un `map` dentro de un `ScrollView`, porque son como mucho 20 filas más Mis comidas). Cada fila es un `Pulsable` con la etiqueta completa: «Arroz con pollo, 1 plato mediano, unas 600 kilocalorías, aproximado».
   - Encabezados «Mis comidas» y «Platos comunes» con `role="header"` / `aria-level={3}`.
   - Botón «Editar Mis comidas» / «Listo». En modo edición, cada fila de Mis comidas muestra «Quitar», con «Deshacer» usando el patrón de `deshacer.js` que ya usa la lista de comidas.
   - Si hay texto, la última fila es `BotonIA` con el texto «Calcular "<texto>" con IA», que llama a `onCalcularConIA(texto)`.
   - Sin resultados ni Mis comidas, se muestra el texto «No está en la lista. Prueba con otra palabra o calcúlalo con IA».
5. **Selector de porción en `HojaAnadirReciente`**. Se añade la prop opcional `conPorcion`. Si está activa, muestra un `radiogroup` de 4 `Chip` (½, 1, 1½, 2) y la línea «≈ 900 kcal» actualizada. `onAnadir(momento, factor)`. Si no está activa, todo queda igual que hoy (sin cambios para «Recientes»).
6. **NutricionView.**
   - Se añade un botón `botonBuscar = { icono: 'search', texto: 'Buscar plato', etiqueta: 'Buscar plato en la lista de platos comunes', onPress: abrirBuscar }` a `secundarios`, en todos los casos, también en días pasados y sin clave. Hay que comprobar que la fila de secundarios admite 3 botones a 390 px y con letra grande. Si no caben, pasa a 2 filas con el patrón de la Spec 110.
   - Al elegir un plato, se abre `HojaAnadirReciente` con `conPorcion` y el plato. Al añadir, se llama a `escalarPlato`, luego a `guardarComida({ ...escalado, tipo: momento, fecha: fechaSeleccionada, detalles: 'Valor aproximado (lista de IXN)' })` y se refresca la lista, con el mismo camino que `anadirReciente`.
   - `onCalcularConIA(texto)` cierra la hoja y abre `ModalComidaManual` con `nombreInicial={texto}` y `calcularAlAbrir`.
   - **«Guardar en Mis comidas».** Hay que localizar con `grep` el menú de acciones de cada comida (editar o borrar) y añadir esa acción. Si no hay menú y solo existen botones sueltos, se añade dentro del modal de edición (`ModalComidaManual` en modo edición), como un botón secundario. Al guardar, se anuncia «Guardada en Mis comidas».
   - **Nota «aproximado».** En la fila de la comida, si `detalles` empieza por «Valor aproximado», se muestra una etiqueta pequeña «aproximado».
7. **`ModalComidaManual`**: se añaden las props `nombreInicial` y `calcularAlAbrir`.
   - `nombreInicial` solo se usa si no hay `comidaInicial`.
   - `calcularAlAbrir` lanza `calcular()` una sola vez en el primer efecto, solo si hay clave (`useClaveIA`) y el texto no está vacío.
   - El aviso de «cambios sin guardar» (096) toma ese nombre como valor inicial, así que cerrar sin tocar nada no pregunta.
8. **Tests:**
   - `__tests__/spec122Platos.test.js`: CA-1 y CA-2, puros.
   - `__tests__/spec122MisComidas.test.js`: servicio y respaldo.
   - `__tests__/spec122BuscarPlato.test.js`: RNTL de la hoja, la porción y la IA con mocks.
   - Se actualizan los snapshots de NutricionView si cambian los botones, explicándolo en el diff.
9. **Playwright y video** a 390 px.

## Riesgos
- **Exactitud de los valores.** Son aproximados por diseño y van etiquetados. La comprobación de macros frente a kcal (CA-1) detecta errores gordos. ian o un tester pueden revisar la lista más adelante.
- **Tamaño del paquete.** 150 objetos pequeños ocupan unos 20 KB y no se nota.
- **Botón en la fila de acciones.** La fila de acciones de Nutrición ya está apretada (Spec 110), así que se prueba con letra grande.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 3 bloqueantes y 8 menores. Todos quedan resueltos aquí.

**B1. Respaldo.**
- La clave `@fitness_tracker_mis_comidas_v1` entra en `CLAVES_EXACTAS` (`respaldo.js:75`) con la forma `esLista`, y no se añade a `SANEADORES`.
- Al restaurar, las entradas no válidas se filtran con `TOPES_POR_CLAVE` (`respaldo.js:122`), usando `esMiComidaValida` mediante `filtrarEnRango`. Así se cuentan como omitidas, igual que los entrenos o las comidas fuera de tope.
- Tests:
  - Un array con una entrada no válida da `ok`, restaura solo las válidas y cuenta 1 omitida.
  - Un objeto en lugar de un array da `danado`.
  - Con «Borrar todo», la clave desaparece. Está cubierta por `PREFIJO_CLAVES_APP` (`borrarTodo.js:19`).

**B2. «Deshacer» dentro de la hoja.**
- «Quitar» no usa `ofrecerDeshacer`, porque su aviso queda detrás del modal.
- En modo edición, al quitar una fila, esta se cambia en su sitio por «Quitada · Deshacer» durante 5 s, con su propio temporizador. El temporizador se limpia al desmontar o al cerrar la hoja; si se cierra antes, la eliminación ya está hecha.
- La eliminación se guarda al momento, con `quitarDeMisComidas`. «Deshacer» llama a `restaurarEnMisComidas(item, indice)`.
- Hay un anuncio en `aria-live` con «Quitada de Mis comidas».

**B3. Cálculo al abrir.**
- La función que se llama es `calcularConIA` (`ModalComidaManual.jsx:99`), y la condición sigue siendo la prop `conIA`.
- NutricionView le pasa `conIA={tieneClave === true}`, como hoy. Si la 115 ya está implementada, se usa su `useClaveIA`, que manda.
- `calcularAlAbrir` se activa con un efecto que depende de `[conIA]` y de un `useRef` `yaCalculoAlAbrir`. Dispara una sola vez, cuando `conIA` pasa a `true` y `textoParaIA(nombre, descripcion)` no está vacío.
- Con la clave aún desconocida, el efecto espera. Si al final no hay clave, nunca dispara.
- Tests:
  - La clave llega tarde (`conIA` pasa de `false` a `true` con `rerender`) y hay exactamente 1 llamada.
  - Con más `rerender` y en StrictMode, sigue habiendo 1 llamada.
  - Sin clave, hay 0 llamadas.

**Menores**
- **M4. Dónde va «Buscar plato».** No entra en `secundarios`. Es una fila propia de ancho completo, justo debajo de la fila de acciones (`NutricionView.jsx:~1126`), que se ve siempre: hoy, días pasados, sin clave y con la clave desconocida. Así no se aprieta la fila de acciones (INC-036). La spec dice «debajo de los botones de añadir». Hay un test con la letra más grande.
- **M5. Rótulo «aproximado».** `esAproximado(detalles)` (en `textosNutricion.js`) es verdadero si `detalles` empieza por «Valor aproximado». En ese caso, la fila de la comida no pinta «Nota de la IA» (`NutricionView.jsx:1030-1034`) y muestra la etiqueta «aproximado». Hay un test.
- **M6. «Guardar en Mis comidas».**
  - Es un botón secundario dentro de `ModalComidaManual` en modo edición, con la prop nueva `onGuardarEnMisComidas(valores)`.
  - Guarda los valores **guardados** de la comida (`comidaInicial`), no los del formulario. Si hay cambios sin guardar, el botón pide primero «Guarda los cambios antes».
  - Si ya existe una con el mismo nombre normalizado, se actualiza y se anuncia «Actualizada en Mis comidas».
  - Con 50 guardadas, sale el aviso del RF-4.
  - Hay tests de los tres casos.
- **M7. Campos al escalar.** `escalarPlato` devuelve `{ nombre, calorias, proteinas, carbohidratos, grasas }`, con `calorias` redondeadas y los macros a 1 decimal. Así encaja con `normalizarComidaNueva`. La CA-3 dice «macros escalados con 1 decimal».
- **M8. Cola de escritura.** `encolarClave` (`storage.js:782`) se exporta y `misComidas.js` lo usa.
- **M9. Porción.** Con `conPorcion`, `HojaAnadirReciente` llama a `onAnadir(momento, factor)`. Los `Chip` llevan `rol="radio"` dentro de un `radiogroup`, con el patrón de `SelectorMomento.jsx:13`. El factor empieza en 1 en cada apertura, gracias a la `key`. Hay un test con 1,5.
- **M10. Dependencia de la 115.** La 115 es un **prerrequisito duro**: se implementa antes. El test de la CA-5 sin clave comprueba que el `onPress` no llama a nada, no que el foco esté bloqueado. `BotonIA` no usa `disabled` en la web.
- **M11. Normalizar el texto.** `buscarPlatos.js` usa su propia `normalizarBusqueda`, de 3 líneas, para no importar el catálogo de ejercicios.
