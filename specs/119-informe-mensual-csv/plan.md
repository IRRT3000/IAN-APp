# Plan de la Spec 119

## Pasos
1. **Dependencia.** `npx expo install expo-print`. Funciona en Expo Go (no necesita una build nueva). En los tests se simula en `jest.setup` o en el propio test, igual que `expo-sharing`.
2. **Utilidad del mes** (`src/utils/informeMes.js`, función pura):
   - `mesesDisponibles(hoy)` devuelve 12 entradas `{ clave: 'AAAA-MM', etiqueta: 'noviembre de 2026' }`, del mes actual hacia atrás. La fecha es local (`obtenerFechaLocal`), sin `toISOString`.
   - `datosInformeMes({ mes, entrenamientos, comidas, agua, metaAgua, metaNutricion, cambiosFisicos, checkins, sesionesEstudio, materias })` filtra por `fecha.startsWith(mes)` y devuelve `{ vacio, entrenos: { dias, sesionesFuerza, minutosCardio, top: [{ nombre, veces }] }, nutricion: { dias, kcalProm, protProm, metaKcal, metaProt }, agua: { promMl, diasMeta, diasConDato }, peso: { primero, ultimo, diferencia }, animo: { prom, dias }, sueno: { prom, dias }, estudio: { minutos, top: [{ nombre, minutos }] } }`.
   - Para el top de ejercicios se usa el nombre canónico (`nombreCanonicoEjercicio` de `nombresEjercicio.js:35`), para que los nombres antiguos cuenten juntos. Los empates se ordenan por nombre.
   - Los promedios se redondean así: kcal entero, proteína entero, sueño a 1 decimal y ánimo a 1 decimal. El peso se toma por fecha y luego por `creadoEn`.
3. **HTML del informe** (`src/utils/htmlInforme.js`): `htmlInforme(datos, { etiquetaMes, generadoEl })` arma un documento con CSS en línea: `@page { size: A4; margin: 16mm }`, `body { font-size: 14pt; color: #000; background: #fff }`, `h1 { font-size: 24pt }` y `h2 { font-size: 20pt }`. Las áreas van en una cuadrícula de 2 columnas que cabe en una página (las cifras se comprueban con datos largos en el test). La función `escaparHtml` cubre `& < > " '`. Los números usan `formatearDecimal` (coma decimal, pensado para leer) y `plural`/`conNumero`.
4. **CSV** (`src/utils/csvMes.js`): `csvMes(datos crudos del mes)` devuelve un texto que empieza por `﻿` y tiene saltos `\r\n`. Lleva una celda `celda(valor)` que escapa comas, comillas y saltos, y que antepone `'` cuando el texto empieza por `= + - @`. Esto se aplica solo a textos, no a números: un peso negativo no existe, pero una diferencia sí podría. Los números se escriben con `String(n)`, con punto. Orden: fecha y luego el área en un orden fijo (fuerza, cardio, comida, agua, peso, ánimo, sueño, estudio).
5. **Servicio** (`src/services/informe.js`):
   - `cargarDatosMes(mes)` lee en paralelo `cargarEntrenamientos`, `cargarComidas`, `cargarAgua`, `cargarMetaNutricion`, la meta de agua, `cargarCambiosFisicos`, `cargarCheckins`, `cargarSesionesEstudio` y `cargarMaterias`.
   - `compartirInforme(mes)`: si los datos están vacíos, lanza `ErrorMesVacio`. En la web, usa `imprimirEnWeb(html)`: crea un `iframe` oculto, escribe el HTML, llama a `contentWindow.print()` y lo quita cuando termina. En el teléfono, usa `Print.printToFileAsync({ html })`, luego `Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Compartir informe', UTI: 'com.adobe.pdf' })`. El archivo se renombra a `informe-ixn-AAAA-MM.pdf` con `File.move` dentro de la caché; si falla, se comparte con el nombre que dio `expo-print`.
   - `compartirCsv(mes)`: si está vacío, lanza el mismo error. En la web, descarga un `Blob` de tipo `text/csv;charset=utf-8` con un enlace (el mismo patrón que `descargarEnWeb` de `respaldo.js`, que pasa a exportarse con un parámetro `tipo`). En el teléfono, escribe `ixn-AAAA-MM.csv` en la caché con `File` y llama a `shareAsync` con `mimeType: 'text/csv'` y `UTI: 'public.comma-separated-values-text'`.
   - Los archivos temporales se limpian igual que en la Spec 086: los de una exportación anterior se borran al empezar la siguiente, filtrando `informe-ixn-` y `ixn-`.
6. **Componente** (`src/components/configuracion/SeccionInforme.jsx`, nuevo):
   - Selector de mes: `Chip`s (rol `radio`, `aria-checked`) en un `ScrollView` horizontal con `role="radiogroup"`, como `CatalogoEjerciciosModal.jsx:516-519` (ver B5).
   - Tiene dos botones con `Boton` y un indicador de carga mientras se prepara el archivo. Los botones no se pueden pulsar dos veces seguidas: se usa un `useRef` de «ocupado».
   - Los errores se muestran con `mostrarAlerta`: «Este mes no tiene registros» o «No se pudo crear el informe. Inténtalo otra vez.». Al terminar, se anuncia con `anunciar`.
   - Se coloca en `PanelConfiguracionLateral.jsx` justo después de `SeccionRespaldo` (cerca de la línea 726), con `EncabezadoSeccion etiqueta="Informe y hoja de cálculo"`.
7. **Tests:** `__tests__/spec119Informe.test.js` (utilidades puras, con fecha fija), `__tests__/spec119Servicio.test.js` (mocks de `expo-print`, `expo-sharing`, `expo-file-system` y la web) y `__tests__/spec119Seccion.test.js` (RNTL, sin snapshots grandes).
8. **Playwright** a 390 px: abrir Configuración, elegir el mes y pulsar «Exportar a CSV». Se captura la descarga y se comprueba la cabecera y el BOM. Video.

## Riesgos
- `expo-print` en Expo Go: está incluido en el cliente, así que no hace falta una build nueva. Se confirma con `npx expo-doctor`.
- La página única: con 3 nombres largos de ejercicio, el texto se corta con `text-overflow: ellipsis` y `white-space: nowrap` para no pasar a una segunda página.
- El nombre de una materia o de un ejercicio puede traer HTML o fórmulas: se escapan siempre (CA-2 y CA-3).

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 6 bloqueantes. Todos quedan resueltos aquí.

**B1. Dónde se monta.** `SeccionInforme.jsx` va en `src/components/configuracion/`. Se importa en `src/components/PanelConfiguracionLateral.jsx` y se inserta justo después del cierre de `<SeccionRespaldo … />` (que empieza en la línea 726), precedido de `<EncabezadoSeccion etiqueta="Informe y hoja de cálculo" style={styles.encabezadoSeccionV2} />`.

**B2. Metas.**
- Kcal y agua salen de `cargarMetasMapaCalor()` (`src/services/metasMapaCalor.js:20`), sin duplicar lógica. El agua siempre tiene meta (por defecto 2 L), y `metaKcal` puede ser `null`.
- Para la proteína se resuelve `resolverMetaParaMostrar(cargarPerfilUsuario(), cargarMetaNutricion())?.proteinas`. Si no es un número positivo, no hay meta de proteína.
- Si una meta es `null`, el informe muestra solo el promedio, sin «frente a».
- Un día cuenta como «meta de agua cumplida» si `ml >= metaAgua`.

**B3.** La función es `nombreCanonicoEjercicio` (`src/utils/nombresEjercicio.js:35`).

**B4. Datos de fuerza y de cardio.**
- Es cardio todo registro con `esCardio(r)` (de `src/utils/cardio.js`). Esos registros no cuentan en «sesiones de fuerza» ni en el top de ejercicios. Su fila del CSV es `fecha,cardio,<ejercicio>,<minutos>,min`. `ejercicio` es el nombre que se muestra, el mismo que guarda `sanearDatosCardio`. Si hay `distanciaKm`, se añade otra fila: `fecha,cardio,<ejercicio> distancia,<km>,km`.
- En fuerza, cada elemento de `seriesDetalle` (`{ serie, peso, repeticiones }`) da una fila `fecha,fuerza,<ejercicio> serie <n>,<peso> x <repeticiones>,kg x reps`.
- Un registro antiguo sin `seriesDetalle` da una sola fila: `fecha,fuerza,<ejercicio>,<series> x <repeticiones> x <peso>,series x reps x kg`.
- «Sesiones de fuerza» cuenta los días distintos con algún registro de fuerza.

**B5. Selector de mes.** Se decide así: una fila con desplazamiento horizontal de `Chip` (rol `radio`, `aria-checked`) dentro de un contenedor con `role="radiogroup"` y `aria-label="Mes del informe"`. **CA-5 queda así:** 12 chips, el mes actual primero y marcado con `aria-checked=true`, con nombres en español.

**B6. Archivos temporales.**
- Los prefijos son únicos y filtran también por extensión: `informe-ixn-*.pdf` y `ixn-mes-*.csv`. El CSV pasa a llamarse `ixn-mes-AAAA-MM.csv`.
- `informe.js` lleva su propio contador `exportacionesEnCurso` y una `limpiarInformesTemporales()` que no hace nada si hay una exportación en curso o si se está en la web. Envuelve cada borrado en `try/catch`.
- `informe.js` hace su propio `require('expo-file-system')`, perezoso, dentro de la función.

**Menores aplicados**
- **`descargarEnWeb`.** Se exporta como `descargarEnWeb(texto, nombre, tipo = 'application/json')`. No cambia nada más.
- **Impresión en la web.** Se espera al `onload` del iframe antes de llamar a `print()`. El iframe se quita con `afterprint` o, si no llega, a los 60 s. Si no existe `contentWindow.print`, se lanza un error y aparece el aviso.
- **`File.move`.** El destino es `new File(Paths.cache, nombre)`. Si ya existe, se borra antes. Si `move` falla, se comparte con el uri original. Hay un test de ese caso.
- **`expo-print`.** Se instala con `npx expo install expo-print`, luego se corre `npx expo-doctor`, y el `require` es perezoso.
- **CSV, protección contra fórmulas.** Un texto que empiece por `=`, `+`, `-`, `@`, `\t` o `\r` lleva `'` delante. Solo se aplica a celdas de texto. Los números se escriben tal cual. La diferencia de peso no va al CSV, así que la frase del paso 4 sobre ella no aplica.
- **Materia borrada.** Si un `materiaId` no está en `materias`, la materia se llama «Materia eliminada». El `tema` sí va al CSV; los apuntes no.
- **Redondeo.** Se usa `Math.round`, así que 0,5 sube.
- **Fixture.** Datos de prueba fijos para CA-1 y CA-3, en noviembre de 2026:
  - Fuerza: Press de banca el 03, con 2 series (60×8 y 60×6). Sentadilla el 03 y el 10. Press de banca el 10.
  - Cardio: Caminar el 05, 30 min y 2,5 km.
  - Comidas: 650 y 800 kcal el 03 (proteína 40 y 50), y 600 kcal el 10 (proteína 30). Se espera 2 días, 1025 kcal y 60 g de promedio.
  - Agua: 1500 ml el 03 y 2000 ml el 10, con meta de 2000. Se espera 1750 ml de promedio y 1 día cumplido.
  - Peso: 72,4 el 01 y 71,8 el 28. Se espera −0,6 kg.
  - Check-in: ánimo 4 y 5, con sueño 7,5 y 6. Se espera ánimo 4,5 y sueño 6,8.
  - Estudio: 45 min de Matemáticas el 03 y 30 min de Historia el 10. Se espera 75 min, con Matemáticas primero.
  - Más un registro del 31 de octubre, que no debe salir.
- **Una sola página.** Los nombres de los top se recortan a 28 caracteres con «…» en `htmlInforme`, y hay un test que lo comprueba. Además, en Playwright se genera el PDF del HTML con `page.pdf({ format: 'A4' })` usando datos largos, y se comprueba que tiene 1 página (que haya un solo `/Type /Page` sin la «s»).
- **Botones.** Son `Boton` con `deshabilitado` mientras hay una exportación en curso, un `ActivityIndicator` y un `useRef` contra el doble toque. El resultado se anuncia con `anunciar`.
- **CA-7 (nuevo).** Con comidas que tienen `uriFoto` y entrenos con notas en el fixture, ni el HTML ni el CSV contienen el `uriFoto`, la nota ni la palabra «clave».
- **Tareas.** Ver `tasks.md`.
