# Tareas — Spec 104 (anillos con meta, leyenda del mapa y contraste de los controles)

Estado: implementada el 2026-11-29 (sin commit). Revisión de código: CODIGO_APROBADO con 7 menores, corregidos (abajo). `npm run gate` en verde: 162 suites y 2446 pruebas, 21 snapshots.

## Hecho
- [x] 1. Tokens: `borderControl: '#706D67'` en «Bordes», con sus contrastes en el comentario. `heatmap.level0/1/2.border` = `'#706D67'` (valor escrito; el test comprueba que es igual a `borderControl`). `trackProgress` no cambia (lo siguen usando `BarraProgreso` y `TarjetaMotivacion`).
- [x] 2. `src/utils/anillosInicio.js` (puro): `ANCHO_MIN_CELDA_ANILLO = 96`, `columnasAnillos({ ancho, escala })` (escala acotada entre 1 y 1,4; ancho no positivo → 1) y `textoCifraAnillo(clave, { valor, meta })`.
- [x] 3. `AnilloProgreso`: `accessibilityRole="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow` como antes; pista en `borderControl`.
- [x] 4. Campos de texto: ver la lista de abajo.
- [x] 5. `AnillosDelDia`: `onLayout` en `anillos-fila`; 2 columnas hasta el primer `onLayout` (ajuste bloqueante); `setAncho` solo si el ancho cambia (ref); escala de `useEscalaEfectiva()` de la 103 (no se duplica). Celdas `anillo-celda-<clave>` con `flexBasis` 100 / 50 / 33,33 %. Cifra en una fila con `flexWrap` (valor en `headline`, « / meta» en `caption` y `textSecondary`). Sin `numberOfLines` en cifra ni etiqueta; etiqueta centrada. Se borraron `dosPorFila` y `celdaMitad`.
- [x] 6. `MenuBienvenida`: `metaTexto` en calorías, agua, estudio, ánimo y sueño; entreno «Hecho»/«–»; ánimo y sueño sin la meta en la cifra; estudio sin `formato` con unidad. Solo se quitó el `color` del agua; el de calorías se queda (`dato.calorias` = `#EDEBE6`, el mismo blanco cálido que `accentWhite`). `etiquetaAccesible` sin cambios. `<LeyendaNiveles style={styles.leyendaMes} />` tras `MonthBlock` (margen `spacing.ms`).
- [x] 7. Mapa: `AREAS_DEL_DIA` (con `clave` y `nombre`, en el orden de `calcularAreasDia`) y `textoAreasDelDia()` en `waterGlassEngine.js`; `leyenda` en `PALETA_NIVELES_VASO`. `heatmap/LeyendaNiveles.jsx` nuevo (una sola instancia; `accessible` con el nombre de RF-5; `flexWrap` y `rowGap`). `MapaCalorAnual`: la sección vieja (y sus estilos) sustituida por `<LeyendaNiveles />` dentro de la `View` con el borde superior; `anunciar('Mostrando N')` tras `onYearChange`; el año visible con `accessibilityLabel="Año N"`. `HeatmapView`: subtítulo `Las ${AREAS_DEL_DIA.length} áreas de cada día`.
- [x] 8. Macros del alta: `metaFilaMacros` en columna con `gap: sm`; `metaCeldaMacro` en fila (`space-between`, `baseline`, `gap: sm`, sin `flex: 1`); el nombre lleva `metaNombreMacro` (`flexShrink: 1`) para pasar de línea por palabras si hiciera falta.
- [x] 9. Tests (abajo).
- [x] 10. `grep -n "accessibilityState\|toISOString\|console.warn\|new Date('"` sobre los archivos tocados: vacío (solo aparece en el `.snap`, generado por RN, y en el test que comprueba que no está).

## Campos de texto (paso 4, CA-7)
Búsqueda: `grep -rl "<TextInput" src` y, en cada archivo, `grep -n "<TextInput" -A14 <archivo> | grep "style="`; después se lee el bloque de cada estilo. Cuando el `TextInput` no dibuja borde propio, se cambió la caja que lo dibuja (la que ve el usuario como campo).

| Archivo | Estilo | Antes | Nota |
|---|---|---|---|
| `CalculadoraPesoModal.jsx` | `tarjetaInput` | `borderDefault` | caja del campo grande |
| `CatalogoEjerciciosModal.jsx` | `barraBusqueda` | `borderDefault` | caja del buscador |
| `CatalogoEjerciciosModal.jsx` | `inputNombrePersonalizado` | `borderDefault` | |
| `GestionMateriasModal.jsx` | `input` | `borderDefault` | |
| `LiveModeModal.jsx` | `inputSerie` | `borderDefault` | `inputSerieInvalido` no cambia |
| `ModalAnalisisComida.jsx` | `inputMultiline`, `inputSimple`, `cajaMacro` | `borderDefault` | `cajaMacro` = caja de cada macro |
| `nutricion/estilosFormulario.js` | `inputSimple`, `cajaMacro` | `borderDefault` | lo comparten `ModalComidaManual`, `ModalMetaNutricion` y `HojaAnadirReciente` |
| `PanelConfiguracionLateral.jsx` | `cajaInputClave` | `borderDefault` | el foco (`cajaInputClaveEnfocada`) no cambia |
| `SesionEstudioModal.jsx` | `inputNombreMateria`, `inputTexto`, `contenedorInputMinutosManual`, `inputTextArea` | `borderDefault` | `inputConError` no cambia |
| `cambioFisico/ModalAnotarPeso.jsx`, `ModalPesoObjetivo.jsx` | `campoPeso` | `borderStrong` | `campoError` no cambia |
| `entrenamientos/EditorRutina.jsx`, `ModalCardio.jsx` | `input` | `borderDefault` | `inputError` no cambia |
| `entrenamientos/NotaEjercicio.jsx` | `campo` | `borderStrong` | |
| `nutricion/EscanerCodigo.jsx` | `input` | `borderDefault` | |
| `nutricion/EscanerCodigo.jsx` | `inputGramos` | sin borde | se le añade borde de 1 (menor 3 de la revisión) |
| `onboarding/estilosParte3.js` | `campoNumero` (`CampoNumeroAlta`) | `borderDefault` | `campoNumeroInvalido` no cambia |
| `onboarding/estilosParte1.js` | `textInputWrapper` (nombre del alta) | `borderDefault` | `textInputWrapperFocused` no cambia |

Sin cambio: `PanelConfiguracionLateral` `inputTexto` y `SesionEstudioModal` `inputMinutosManual` (su borde lo dibujan `cajaInputClave` y `contenedorInputMinutosManual`, que sí cambian). El test «ningún estilo de campo…» de `anillosYLeyenda.test.js` lee esta misma lista en el código fuente y falla si alguno vuelve a `borderDefault`, `borderStrong` o `borderSubtle`.

## Tests
- Nuevo `__tests__/anillosInicio.test.js`: CA-1 y CA-2 (incluye 280 → 2, escala 2 acotada y `(358, escalaEfectiva(1, 1,3))` → 2).
- Nuevo `__tests__/anillosYLeyenda.test.js`: CA-3 (351 / 1690, «Hecho», « / 60 min», 2 columnas hasta medir, 163 → 100 %, 358 → 33,33 %, «Más grande» con 358 → 2, un `onLayout` con el mismo ancho no vuelve a pintar, con `Profiler`), CA-4, CA-6, CA-7 (los cinco modales del CA con un recorrido del árbol que toma el borde del campo o de la caja más cercana con `borderWidth`, el error de peso en `danger` y la guarda de estilos), CA-8, CA-9, CA-10 y CA-11 (render de `crearRenderPasoResumen`).
- `__tests__/contrasteTokens.test.js`: CA-5.
- Ajustado `__tests__/inicioConectado.test.js` (antes l. 62: `'4/5'` y `'7 h'` → `'4'` y `'/ 5'`, `'7'` y `'/ 7 h'` dentro de su celda). Ningún test buscaba el texto de «6 áreas» ni «ESCALA DE CONSISTENCIA».
- El test compartido de la 103 (`escalaTexto.test.js`) sigue en verde.

## Snapshots
- `caracterizacionOnboarding` (6 casos actualizados con `-u` tras revisar el diff): `#2B2A27` → `#706D67` en los bordes de `CampoNumeroAlta` y del campo del nombre (CA-7), y el resumen de metas con las macros en tres filas (`flexDirection: 'column'`, celda en fila con `space-between`, nombre con `flexShrink: 1`) (CA-11).
- `humoComponentes`: no cambió (no monta campos ni anillos con borde afectado).

## Compromisos y desviaciones
- La salvia de una meta cumplida da 2,40:1 contra la pista: la spec no promete 3:1 para ese caso; lo cubren el check y el texto.
- Nivel 0 y celdas vacías comparten borde; se distinguen por el fondo y por la leyenda con texto.
- `progressbar` y `aria-value*` sirven a la web (axe) y al árbol; el anillo vive dentro de un `Pulsable` cuyo nombre ya dice la meta.
- Catálogo: el borde del buscador está en su caja (`barraBusqueda`), no en el `TextInput`; CA-7 lo comprueba en la caja más cercana que dibuja borde. Lo mismo en las macros (`cajaMacro`).
- `ModalComidaManual` pone `inputConError` (borde `danger`) en un `TextInput` sin `borderWidth`: ya era así; no se toca (fuera de alcance).
- `AREAS_DEL_DIA` es una lista de objetos `{ clave, nombre }` (no de cadenas) para poder comprobar en el test que su orden y sus claves coinciden con `calcularAreasDia`.
- Comprobación visual en navegador y emulador (paso 10): no hecha en esta sesión (sin Playwright ni emulador). Queda pendiente para ian: Inicio a 320 y 390 px, zoom 200 % y letra al 130 %.

## Menores de la revisión de código (corregidos)
- [x] 1. `ModalComidaManual`: con error, la caja `cajaMacro` pasa a `danger` (`propios.cajaConError`); el `TextInput` ya no lleva el `inputConError` que no se veía (no tiene `borderWidth`).
- [x] 2. `SesionEstudioModal`: con `errores.minutos`, `contenedorInputMinutosManual` lleva `inputConError` (`danger`).
- [x] 3. `EscanerCodigo` `inputGramos`: borde de 1 en `borderControl` (añadido a la tabla de arriba).
- [x] 4. `AnilloProgreso`: `aria-hidden` (lo nombra el `Pulsable`, su único uso hoy es `AnillosDelDia`); con la prop nueva `etiqueta` deja de estar oculto y lleva `aria-label` (para usarlo suelto). Los tests que buscan `anillo-progreso`/`anillo-cumplido` (`cardioUI`, `datosSeguros`, `inicioConectado`, `anillosYLeyenda`) pasan `{ includeHiddenElements: true }`.
- [x] 5. `accessibilityRole="img"` en `LeyendaNiveles` y en el año de `MapaCalorAnual` (accesible con nombre y sin rol). Ojo: en nativo, TalkBack puede añadir «imagen» al leer el año.
- [x] 6. `DaySummaryModal`: el porcentaje y la barra usan `tinta`, un campo nuevo de `PALETA_NIVELES_VASO` (textMuted, textSecondary, `level3.border`, `level1.text`, textPrimary): de más apagado a más claro, distinto en cada nivel y ≥ 4,5:1 sobre `surface` (5,23 a 15,73). Antes, los niveles 1 y 2 salían iguales (`#706D67`, 3,63:1).
- [x] 7. La meta ya no empieza con espacio: `textoCifraAnillo` devuelve «/ 1690», «/ 2 L», «/ 60 min», «/ 5» y «/ 7 h», y la separación la pone `columnGap: spacing.xs` en `filaCifra`, que solo cuenta entre elementos de la misma línea. Desviación de la letra de CA-1 (« / 1690»): lo que se ve es igual en una línea y queda centrado al partirse.
- Tests nuevos en `anillosYLeyenda.test.js`: anillo oculto/nombrado (4), caja de macro y caja de minutos en `danger` (1 y 2), tintas distintas con ≥ 4,5:1 y porcentaje y barra del resumen con la tinta de los niveles 1 y 2 (6, `testID="barra-dia"`). Ningún snapshot cambió.
