# Plan — Spec 104

**Dependencias y coordinación:**
- **097 (cardio, en curso sin commit):** cambia `MenuBienvenida.jsx` l. ~134-149 (`textoEntrenoHoy` con `textoEntrenoDia`) y añade `ModalCardio.jsx` y `__tests__/cardioUI.test.js`, que lee `aria-valuenow` de `anillo-progreso` (l. ~290). Aquí se conserva ese atributo y su valor (CA-4). Si la 097 entra antes, `ModalCardio` entra en el barrido de campos del paso 4; si entra después, su autor usa `borderControl` en su campo.
- **099 (sin rachas, plan aprobado):** toca `MenuBienvenida.jsx` l. 27, 58, 73-85 y 314. Esta spec solo cambia los objetos de `anillos` (l. 141-215) y añade la leyenda tras `MonthBlock` (l. ~371). No chocan.
- **092:** `cumplida` en `AnilloProgreso` (l. 25-27) no cambia.
- **095 (onboarding):** si toca `renderPasosMeta.js`, el paso 7 se aplica sobre su versión.
- **103 (tamaño de texto, en planificación):** `columnasAnillos` recibe la escala como argumento. Si la 103 crea un hook o un multiplicador propio, `AnillosDelDia` le pasa esa escala efectiva en lugar de `fontScale`; la leyenda usa `flexWrap` y no depende de la escala.

Las líneas citadas son de hoy (con la 097 sin commit): localizarlas por nombre con grep y leer solo rangos en `MenuBienvenida.jsx`, `OnboardingBienvenidaModal` y los modales grandes.

1. **Tokens** (`src/theme/tokens.js`)
   - En «Bordes» (l. 21-25): `borderControl: '#706D67'`, con un comentario de sus contrastes (RF-4).
   - `heatmap` (l. 81-83): `border` de `level0`, `level1` y `level2` = `'#706D67'`. Se escribe el valor, no una referencia, porque el objeto `colors` aún no existe al declararse; el test de CA-5 comprueba que es igual a `borderControl`.
   - `trackProgress` (l. 45) no cambia: lo usan `BarraProgreso` y `TarjetaMotivacion`.

2. **`src/utils/anillosInicio.js`** (nuevo, puro; importa `TOKENS` y `formatearCantidadAgua`, nunca `storage`)
   - `ANCHO_MIN_CELDA_ANILLO = 96`.
   - `columnasAnillos({ ancho, escala })`: `e = Math.min(Math.max(Number(escala) || 1, 1), TOKENS.escalaTexto.max)`; `min = 96 * e`; devuelve 3, 2 o 1 según `ancho / n >= min`; ancho no positivo → 1.
   - `textoCifraAnillo(clave, { valor, meta })` → `{ valor: string, meta: string | null }` con los formatos de RF-1 (sueño con coma, `textoSueno` sin « h» en el valor).

3. **`AnilloProgreso.jsx`**
   - El `View` (l. 42): `accessibilityRole="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow` como ahora.
   - La pista (l. 44) usa `TOKENS.colors.borderControl`.
   - Comentario de cabecera: Spec 104.

4. **Campos de texto**
   - Listar con `grep -n "<TextInput" -A8` en los 17 archivos que importan `TextInput` más `components/nutricion/estilosFormulario.js` (lo comparten `ModalComidaManual` y `ModalMetaNutricion`), y anotar en `tasks.md` cada estilo de campo (p. ej. `estilosFormulario.js:59` `inputSimple`, `ModalAnalisisComida.jsx:553` y `:629`, `ModalAnotarPeso.jsx:~124`, `ModalPesoObjetivo.jsx:~130`, `ModalCardio.jsx:~250`).
   - En cada uno, `borderColor` en reposo = `TOKENS.colors.borderControl`. Los estilos de error (`danger`) y de foco no se tocan. Las cajas que no son campos (tarjetas, chips) no cambian.

5. **`inicio/AnillosDelDia.jsx`**
   - `const [ancho, setAncho] = useState(0)`; `onLayout` en la fila (`testID="anillos-fila"`) guarda `nativeEvent.layout.width`. Mientras vale 0 se usa `width − 2 × TOKENS.spacing.md` de `useWindowDimensions`.
   - `columnas = columnasAnillos({ ancho, escala: fontScale })`; cada celda (`testID={\`anillo-celda-${a.clave}\`}`) lleva `flexBasis` `'100%'`, `'50%'` o `'33.33%'`. Se borran `dosPorFila`, `celdaMitad` y el comentario de l. 16.
   - Cifra: una `View` en fila con `flexWrap: 'wrap'` y `justifyContent: 'center'`: el valor (`ContadorAnimado` si es número, como hoy, o `Text`) y, si hay meta, un `Text` con `TOKENS.typography.caption` y `textSecondary`. Sin `numberOfLines`.
   - La etiqueta pierde `numberOfLines={1}` y lleva `textAlign: 'center'`.
   - El trazo: `color` del anillo = `accentWhite` para todos (se quita `color` del agua y de las calorías en el paso 6).

6. **`MenuBienvenida.jsx`** (l. 141-215)
   - Cada objeto de `anillos` añade `metaTexto` con `textoCifraAnillo(...)`. Entreno: `cifra` pasa a `ejercicios > 0 ? 'Hecho' : '–'`. Ánimo y sueño: `cifra` sin la meta (ya va en `metaTexto`).
   - Se quitan `color: TOKENS.colors.dato.calorias` y `color: TOKENS.colors.dato.agua` (RF-4). `etiquetaAccesible` no cambia.
   - Después de `MonthBlock` (l. ~371): `<LeyendaNiveles style={styles.leyendaMes} />` con margen superior `TOKENS.spacing.ms`.

7. **Mapa de calor**
   - `utils/waterGlassEngine.js`: `AREAS_DEL_DIA = ['entreno o descanso', 'comida', 'agua', 'estudio', 'ánimo', 'sueño']` y `textoAreasDelDia()` → «Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.» (el número sale de la longitud). A `PALETA_NIVELES_VASO` (l. 145-151) se le añade `leyenda`: «Nada», «Poco», «La mitad», «Casi», «Completo».
   - `heatmap/LeyendaNiveles.jsx` (nuevo): fila con `flexWrap` y `rowGap`; cada muestra es un cuadro de 16 × 16 (`borderRadius` `xs`, borde de 1) con su texto `caption` en `textSecondary` debajo; la línea de áreas en `caption`. Contenedor `accessible` con el nombre de RF-5. Espaciado con `TOKENS.spacing`.
   - `MapaCalorAnual.jsx`: la sección de leyenda (l. 98-118) y sus estilos (`seccionLeyenda`, `tituloLeyenda`, `filaMuestrasLeyenda`, `textoExtremoLeyenda`, `textoAreasLeyenda`, `cuadroLeyenda`) se sustituyen por `<LeyendaNiveles />` dentro de una `View` con el borde superior actual. `handlePrevYear`/`handleNextYear` (l. 25-35) llaman a `anunciar(\`Mostrando ${nuevo}\`)` tras `onYearChange`. El `Text` del año (l. 66) lleva `accessibilityLabel={\`Año ${year}\`}`.
   - `HeatmapView.jsx:58`: `subtitulo={\`Las ${AREAS_DEL_DIA.length} áreas de cada día\`}`.
   - `HeatmapDayCell.jsx` no cambia: toma el borde de `PALETA_NIVELES_VASO`.

8. **Macros del alta** (`onboarding/renderPasosMeta.js:300-311` y `estilosParte3.js:301-317`)
   - `metaFilaMacros`: `flexDirection: 'column'`, `gap: TOKENS.spacing.sm`.
   - `metaCeldaMacro`: `flexDirection: 'row'`, `justifyContent: 'space-between'`, `alignItems: 'baseline'`, `gap: TOKENS.spacing.sm`; sin `flex: 1`. El valor no cambia.

9. **Tests**
   - `__tests__/anillosInicio.test.js`: CA-1 y CA-2 (puros).
   - `__tests__/anillosYLeyenda.test.js` (importa `test-utils/setupComponentes`, RNTL 14 async): CA-3 (con `fireEvent(fila, 'layout', { nativeEvent: { layout: { width: 163 } } })`), CA-4, CA-6, CA-8 (Inicio y `HeatmapView`), CA-9, CA-10 (con `jest.spyOn(accesibilidad, 'anunciar')`) y CA-11.
   - `__tests__/contrasteTokens.test.js`: CA-5.
   - CA-7: un `describe` en `anillosYLeyenda.test.js` que monta cada modal, recorre sus `TextInput` (`screen.UNSAFE_getAllByType(TextInput)` si RNTL 14 lo mantiene; si no, por `getByLabelText` de cada campo) y compara `StyleSheet.flatten(style).borderColor`.
   - Ajustar los tests que esperen «ESCALA DE CONSISTENCIA», «Entreno, comida, agua y estudio», la cifra «3/5» o el `celdaMitad` (buscar con grep en `__tests__`). Snapshots de `humoComponentes` y `caracterizacionOnboarding`, justificados.

10. **Cierre**
   - `grep -rn "accessibilityState\|toISOString\|console.warn" ` sobre los archivos tocados: vacío (CA-12).
   - `npm run gate`, `tasks.md` (con la lista del paso 4 y los snapshots) y revisión de código.
   - Comprobar en la web (Metro en `localhost:8082`) a 390 px, a 320 px y con zoom al 200 %, y en el emulador con letra al 130 %: anillos sin solape ni etiquetas cortadas, leyenda visible (INC-017: lo visual se confirma en pantalla).
   - MEMORY: «Spec 104: `borderControl` (#706D67, ≥ 3:1) para campos, pista de anillos y bordes del mapa; columnas de anillos por `columnasAnillos(ancho, escala)`; `AREAS_DEL_DIA` es la única lista de áreas; `LeyendaNiveles` en Inicio y «Tu año»».
   - TROUBLESHOOTING: solo si aparece una incidencia nueva (p. ej. `onLayout` en web con zoom). Un campo nuevo debe usar `borderControl`, no `borderDefault`: anotarlo en MEMORY, no como incidencia.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 1 bloqueante y menores)
**Bloqueante**
- Columnas sin parpadeo: hasta el primer `onLayout` se usan 2 columnas fijas (no un ancho estimado); el fallback, si se usa en otro sitio, resta `2 × TOKENS.layout.screenMargin`, no `2 × spacing.md`. `setAncho` solo si el ancho cambia. CA-2 añade 280 → 2 columnas con escala 1; CA-3 añade que un `onLayout` con el mismo ancho no vuelve a renderizar la fila.

**Menores**
- Anillo de Estudio sin `formato` con unidad: cifra «20» y meta « / 60 min».
- El trazo salvia de una meta cumplida da 2,40:1 contra la pista: la spec no promete «anillos ≥ 3:1» para ese caso; el check y el texto lo cubren. Se documenta en `tasks.md`.
- El paso 6 solo cambia el color del agua (el de calorías ya es blanco cálido).
- `tasks.md` lleva el listado «snapshot → diff → CA» de cada snapshot que cambie (`caracterizacionOnboarding`: bordes de campo y macros en filas; `humoComponentes`: bordes de campo y pista). `-u` solo después de revisar cada diff.
- Tests que se ajustan, nombrados en `tasks.md`: `inicioConectado.test.js:62` (`'4/5'`) y los que buscan el texto de «6 áreas».
- Leyenda: una sola instancia. Se mueve la de `MapaCalorAnual.jsx:97-118` a `LeyendaNiveles` y se usa en Inicio y en «Tu año» sin duplicarla.
- `progressbar`: el rol y `aria-valuemin/max/now` sirven a la web (axe) y al árbol; el anillo está dentro de un `Pulsable` accesible cuyo nombre ya dice «excedido». CA-4 solo promete eso.
- Nivel 0 y celdas vacías comparten borde; se distinguen por el fondo y la leyenda con texto. Compromiso de diseño documentado.
- `textoAreasDelDia` se genera desde `AREAS_DEL_DIA`, y un test comprueba que su orden y sus claves coinciden con `calcularAreasDia` (`waterGlassEngine.js:28-50`). Se cambian también `HeatmapView.jsx:58` y `MapaCalorAnual.jsx:116`.
- `MapaCalorAnual.jsx` importa `anunciar` de `utils/accesibilidad`.
- CA-7 usa consultas por rol/testID en lugar de `UNSAFE_getAllByType`.
- Tras re-revisión (aprobado): lo que dicen las líneas 32-33 del paso 5 sobre el ancho estimado queda sustituido por este bloque; con ancho 0 el componente usa 2 columnas.
- **Coordinación con la 103:** `columnasAnillos` recibe la escala efectiva (`useEscalaEfectiva` de la 103 cuando exista; antes, `PixelRatio.getFontScale()` acotado a 1,4). CA: (358, fs 1, factor 1,3) → 2 columnas.
