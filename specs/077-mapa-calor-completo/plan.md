# Plan 077: Mapa de calor completo

## Archivos
| Archivo | Cambio |
|---|---|
| `src/utils/waterGlassEngine.js` | `calcularAreasDia` nuevo; `calcularScoreVaso` pasa a ser la media de las áreas que cuentan; la paleta sale de los tokens. |
| `src/utils/avisoHabitos.js` (nuevo) | Emisor `avisarCambioHabitos` / `suscribirCambioHabitos`, con el mismo patrón que `confirmacionGuardado.js`. |
| `src/services/metasMapaCalor.js` (nuevo) | `cargarMetasMapaCalor()` devuelve `{ metaKcal, metaAgua }`. |
| `src/services/storage.js` | `obtenerResumenAnualHabitos(year, metas)` lee el agua y el estudio; `sumarAgua` y `guardarMetaNutricion` avisan del cambio. |
| `src/services/preferenciaMetaAgua.js` | `guardarMetaAgua` avisa del cambio. |
| `App.js` | Carga las metas al refrescar, se suscribe al aviso y refresca al cambiar las sesiones de estudio. |
| `src/components/heatmap/DaySummaryModal.jsx` | 4 áreas, «DÍA COMPLETO» y desplazamiento. |
| `src/components/heatmap/MapaCalorAnual.jsx` | Línea de leyenda. |
| `src/components/HeatmapView.jsx` | Subtítulo y «Días activos». |
| `__tests__/waterGlassEngine.test.js`, `__tests__/mapaCalorCompleto.test.js` (nuevo) | CA-1 a CA-5. |

## Pasos
1. **Motor (RF-1, RF-3, RF-4).** En `waterGlassEngine.js`:
   - `calcularAreasDia(dia, { metaKcal, metaAgua, aguaCuenta, estudioCuenta })` devuelve `{ entreno, comida, agua, estudio }` con fracciones entre 0 y 1, o `null` en el agua y el estudio cuando no cuentan:
     - **entreno:** `hasWorkout || isRestDay` → 1, si no 0;
     - **comida:** `max(min(comidasCount / 3, 1), kcal)`. La fracción de kcal vale 1 si `calorias ≥ 0,9 × metaKcal` y `calorias / metaKcal` si no; es 0 sin meta;
     - **agua:** `min(aguaMl / metaAgua, 1)` si `aguaCuenta` y `metaAgua > 0`;
     - **estudio:** `minutosEstudio > 0 ? 1 : 0` si `estudioCuenta`.

     Los números se sanean con `Number(x) || 0` y nunca son negativos.
   - `calcularScoreVaso(dia, contexto = {})` es la media de los valores no nulos de `calcularAreasDia`, redondeada a 2 decimales y limitada a 0–1. Sin contexto, el agua y el estudio no cuentan, así que los tests antiguos siguen dando lo mismo.
   - `obtenerNivelColor` queda igual.
   - `PALETA_NIVELES_VASO[n]` pasa a `{ fondo, borde, texto }` de `TOKENS.colors.heatmap.level{n}` y conserva `etiqueta` y `descripcion`, ahora en «n de 4 áreas».
2. **Aviso (RF-7).** `avisoHabitos.js` guarda un `Set` de oyentes. `avisarCambioHabitos()` llama a cada uno dentro de un `try`, para que un oyente que falla no rompa a quien guarda.
3. **Metas.** `cargarMetasMapaCalor()` lee en paralelo `cargarPerfilUsuario`, `cargarMetaNutricion` y `cargarMetaAgua`, y luego:
   - `metaKcal`: `resolverMetaParaMostrar(perfil, guardada)?.calorias ?? null`;
   - `metaAgua`: si hay meta propia o el perfil está completo, `resolverMetaAgua(guardada, perfil)`; si no, `META_AGUA_POR_DEFECTO` (2000).

   Nunca lanza: si falla, devuelve `{ metaKcal: null, metaAgua: 2000 }`. Vive en `services/` para que `storage.js` no importe `metaNutricional.js`, que ya importa `storage.js` (se evita el ciclo).
4. **Resumen anual (RF-1, RF-2, RF-8).** `obtenerResumenAnualHabitos(year, metas = {})`:
   - añade `cargarAgua()` y `cargarSesionesEstudio()` al `Promise.all` (`estudioStorage` no importa `storage`, así que no hay ciclo);
   - calcula `primeraFechaAgua` (la clave menor con ml > 0 de todo el mapa, no solo del año) y `primeraFechaEstudio` (la fecha menor con `minutos > 0`);
   - suma el agua y los minutos de estudio de las fechas del año en cada entrada nueva, que trae `aguaMl`, `minutosEstudio` y `sesionesEstudioCount`; un día con solo agua o solo estudio crea su entrada;
   - en el paso 5, por cada fecha: `aguaCuenta = primeraFechaAgua && fecha >= primeraFechaAgua`, y lo mismo para el estudio;
   - guarda en la entrada `areas`, `metaAgua`, `metaKcal`, `score` y `nivelColor`.
5. **Avisos al guardar.**
   - `sumarAgua`, tras escribir, llama a `avisarCambioHabitos()`.
   - `guardarMetaNutricion` y `guardarMetaAgua` también avisan tras escribir.
6. **App (RF-7).**
   - `refrescarHabitosConcurrentes` hace primero `const metas = await cargarMetasMapaCalor()` y la pasa a las dos llamadas.
   - Un `useEffect` se suscribe a `suscribirCambioHabitos(() => refrescarHabitosConcurrentes())` y se desuscribe al desmontar.
   - `onSesionesActualizadas` de `EstudioView` pasa a un manejador que hace `setSesionesEstudio(lista)` y después `refrescarHabitosConcurrentes()`.
7. **Resumen del día (RF-5).** En `DaySummaryModal`:
   - una lista de 4 filas generada con un arreglo:
     - entreno: `activity` o `moon`;
     - comida: `pie-chart`;
     - agua: `droplet`;
     - estudio: `book-open`;
   - el aporte de cada fila es `round(fracción × 100 / áreas que cuentan)` %, en salvia si es mayor que 0; un área nula muestra «Aún no cuenta»;
   - los textos de la Spec: «2 de 3 comidas · 1800 kcal» y el agua con `formatearCantidadAgua`;
   - el encabezado «DÍA COMPLETO»;
   - los colores salen de la paleta del paso 1;
   - las filas y la foto van en un `ScrollView` con `maxHeight`, y el botón de descanso queda fuera, siempre visible;
   - si una entrada antigua no trae `areas`, se calculan con `calcularAreasDia(resumen)`.
8. **Leyenda y estadísticas (RF-6).**
   - En `MapaCalorAnual`, la línea de texto bajo la escala (11 px o más, `textSecondary`).
   - En `HeatmapView`, el subtítulo nuevo y que «Días activos» incluya `aguaMl > 0 || minutosEstudio > 0`.
9. **Tests.**
   - Ampliar `waterGlassEngine.test.js` con CA-1 y CA-5.
   - Nuevo `mapaCalorCompleto.test.js`:
     - CA-2, con AsyncStorage y fechas locales fijas (no hace falta reloj falso);
     - CA-3, con un `render` de `DaySummaryModal`;
     - CA-4: `sumarAgua` llama al oyente, y lo mismo `guardarMetaAgua`.

     La suscripción de App se prueba con un `jest.spyOn` en `storage.obtenerResumenAnualHabitos`, montando App solo si el arnés actual lo permite. Si no, se prueba un hook pequeño, `useRefrescoHabitos(refrescar)`, que App usa.
10. **Gate y emulador.**
    - `npm run gate`.
    - Emulador a 360 dp, al 100 % y al 130 %, sembrando agua y estudio a mano desde la app.
    - Capturas en `specs/077-mapa-calor-completo/capturas/`.

## Riesgos
- **Más lecturas por refresco:** agua, sesiones y metas. Son 4 lecturas pequeñas; no se notará.
- **Un refresco por cada vaso:** es aceptable. No se añade debounce porque cada refresco es barato.
- **El ciclo de imports:** se evita con `metasMapaCalor.js` (ver el paso 3).

## Cambios tras la revisión del plan (1 ronda, Sonnet)
1. **Snapshots (BLOQUEANTE).** Los snapshots están en `caracterizacionCambioFisico`, `caracterizacionOnboarding` y `humoComponentes`. Ninguno renderiza el mapa, y ningún test fija los hex antiguos (se comprobó con grep). Aun así, el paso 10 corre el gate. Si cambia algún snapshot, se revisa el diff y se regenera con la justificación en el commit.
2. **Carreras entre refrescos.** `refrescarHabitosConcurrentes` lleva un contador de petición (`useRef`). Solo la última aplica `setResumen…`, así que con 5 toques rápidos en «+250 ml» gana el último.
3. **Año obsoleto.** El año del heatmap se lee desde un ref que se actualiza en un efecto, así la suscripción no queda con un cierre viejo. El `useEffect` de la suscripción depende de `refrescarHabitosConcurrentes`, que se re-suscribe si cambia.
4. **Más disparadores.**
   - `guardarPerfilCompletoUsuario` también avisa tras escribir, porque cambia las metas automáticas.
   - Restaurar un respaldo ya llama a `sincronizarDatos` (`onDatosRestaurados`), que refresca el mapa.
5. **Momento del aviso.** Se avisa solo después de un `setItem` correcto, fuera del `catch`. Si falla la escritura no se avisa, y el error se propaga como hoy.
6. **«Primera fecha».**
   - Se acepta como limitación y se añade a «Fuera de alcance»: si se borra el primer día con agua o la primera sesión, el corte se mueve.
   - Las sesiones se filtran con `typeof s?.fecha === 'string'` y `Number(s.minutos) > 0`.
   - Las claves de agua ya llegan validadas por `leerAgua`.
7. **Rendimiento.** `refrescarHabitosConcurrentes` lee una sola vez en paralelo las metas, el agua y las sesiones, y se las pasa a las dos llamadas: `obtenerResumenAnualHabitos(year, { metaKcal, metaAgua, agua, sesionesEstudio })`. Si no se pasan, la función las lee ella misma.
8. **Metas inválidas.** `metaKcal` y `metaAgua` solo se usan si son números finitos mayores que 0. CA-1 cubre una meta de 0, negativa o NaN.
9. **Paleta.** El test de CA-5 comprueba `fondo`, `borde` y `texto` de los 5 niveles contra `bg`, `border` y `text`.
10. **Accesibilidad.**
    - Cada fila del resumen es un grupo accesible con su etiqueta, por ejemplo «Agua: 1,5 L de 3 L, aporta 25 %» o «Estudio: aún no cuenta».
    - Se usa `Text` de `base`.
    - El `maxHeight` del `ScrollView` sale de `useWindowDimensions()`: el 45 % del alto.
