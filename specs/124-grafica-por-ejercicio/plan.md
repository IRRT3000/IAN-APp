# Plan de la Spec 124

## Pasos
1. **Lógica pura** (`src/utils/graficaEjercicio.js`, nuevo):
   - `RANGOS_EJERCICIO`: `[{ clave: 'ultimas', titulo: '12 sesiones' }, { clave: '3m', dias: 90 }, { clave: '1a', dias: 365 }, { clave: 'todo', dias: 0 }]`.
   - `puntosGrafica(historial, { rango, metrica, hoy })`. Filtra por días con `diasEntre` (de `tendenciaPeso.js`) usando fechas locales y quita los puntos con valor 0. Si quedan más de 60, agrupa por semana. La semana empieza el lunes: se usa `inicioSemana` si la 116 ya está implementada; si no, una función local con `parsearFechaLocalYYYYMMDD`. Devuelve `[{ fecha, valor, esRecord, agrupado }]`. Si el récord cae en una semana donde no ganó, se cambia el punto de esa semana por el récord.
   - `escalaEje(valores)`. Calcula un paso «bonito» (2,5, 5, 10, 20, 25 o 50) para que haya 3 marcas que cubran `[min, max]` con un rango de al menos 10 kg. Devuelve `{ min, max, marcas }`.
   - `textoPunto(punto, metrica)` devuelve, por ejemplo, «12 de noviembre: 1RM 93,5 kilos. Récord». Usa `etiquetaFecha` y `formatearKg` o `formatearPesoSerie`.
2. **Componente de la gráfica** (`src/components/entrenamientos/GraficaEjercicio.jsx`, nuevo):
   - Mide su ancho con `onLayout` (con `ANCHO_GRAFICA_INICIAL` hasta la primera medida, como `GraficaPeso`) y tiene una altura fija de 160.
   - Pinta un `Svg` con:
     - las líneas guía de las 3 marcas (`Line`, color `TOKENS.colors.border`);
     - la línea (`Polyline`, 2 px, `TOKENS.colors.accent` o el tono de datos de entrenos que exista en los tokens; se busca con `grep` `dato.`);
     - los puntos (`Circle` r=4; el del récord r=6 relleno; el activo, con anillo).
   - Las etiquetas del eje Y van en una columna `View` a la izquierda, de 36 px, con `Text` y `maxFontSizeMultiplier` compacto. Las fechas del eje X se reparten con `cadaCuantasFechas` y `anchoFechaEje`, que se exportan desde `GraficaPeso.jsx`, o mejor se mueven a `src/utils/ejeFechas.js` sin cambiar su comportamiento ni sus tests.
   - El valor del último punto va en un `Text` posicionado.
   - **Capa táctil.** Encima del SVG va una fila de `Pulsable` absolutos, uno por punto, centrados en su x. El ancho de cada uno es `max(44, anchoUtil / n)`, recortado para que no se pisen. La etiqueta es `Abrir sesión del <fecha>`. Con más de 30 puntos visibles, las zonas se estrechan y se recomienda usar «Recorrer puntos»: la capa sigue, pero el área por punto puede ser menor de 44. En ese caso, hay que usar «Recorrer puntos» y la lista, y se documenta.
   - **Accesibilidad.** El SVG va con `aria-hidden`. El contenedor lleva `role="img"` en la web (con la prop `role`, INC-035) y `accessibilityLabel` con el resumen.
   - **Recorrer puntos.** Un botón «Recorrer puntos» muestra una barra con «Anterior», «Siguiente» y «Abrir sesión», y un `indiceActivo`. Cada cambio llama a `anunciar(textoPunto(...))`.
   - **Teclado en la web.** El contenedor es enfocable (`tabIndex={0}`, solo en la web) y responde a `onKeyDown` con `ArrowLeft` y `ArrowRight`, con el patrón de `tecladoGrupos.js` de la Spec 109 si encaja.
3. **`ModalProgresoEjercicio`:**
   - Sustituye el bloque de barras (líneas 162-216) por `<GraficaEjercicio puntos={...} metrica={...} onAbrirSesion={abrirSesion} />`.
   - Añade un selector de rango con `Chip` dentro de un `radiogroup`, como el de la métrica.
   - Añade el estado `sesionAbierta` (fecha) y una hoja nueva `HojaSesionEjercicio`, que es un `ModalAccesible` anidado igual que `HojaGlosario` en este modal. La hoja muestra las series del día: los registros de esa fecha del ejercicio, con `seriesCompletasDeRegistro` si la 121 ya está (si no, con `seriesDetalle`), el 1RM y el volumen.
   - Las filas de la lista de sesiones pasan a ser `Pulsable` con `accessibilityRole="button"`, que llaman a `abrirSesion(fecha)`.
   - El texto «Sin datos de peso para esta métrica» se mantiene.
4. **IA** (`src/utils/explicacionProgreso.js` y `gemini.js`):
   - Se siguen los patrones `ESQUEMA_*`, `construirPrompt*` y `validar*`.
   - El prompt dice: «Explica en español sencillo la evolución de <métrica> en <ejercicio> con estos puntos. No inventes datos. Si hay estancamiento de 3 o más sesiones, sugiere un cambio concreto y prudente».
   - `explicarProgresoConGemini(contexto)` usa `ejecutarConFailover`, `TIMEOUT_CONSEJO_MS` y `esGeneracionActual`, igual que `pedirConsejoDelDiaConGemini`.
   - La caché va en `src/services/explicacionProgreso.js`, con el prefijo `@fitness_tracker_explicacion_progreso_v1:` en `CLAVES_POR_PREFIJO` (`respaldo.js:128-131`), un validador del contenido y una poda a 30 por fecha de creación. El nombre del ejercicio en la clave va normalizado con `normalizarNombre`.
   - En el modal, un `BotonIA` (115) y una tarjeta con el resumen y el consejo.
5. **Tests:**
   - `spec124Grafica.test.js`: lógica pura (CA-1 y CA-2) y rendimiento con 730 días.
   - `spec124Modal.test.js`: RNTL de los toques, el recorrido y el teclado en la web (CA-3 y CA-4).
   - `spec124IA.test.js`: CA-5.
   - Se mockea `react-native-svg` en Jest si hace falta. Primero se comprueba si `AnilloProgreso` ya tiene un mock y, si lo tiene, se reutiliza.
6. **Playwright y video** a 390 px.

## Riesgos
- **Muchos puntos con poco espacio.** Con más de 30 puntos visibles, el área táctil por punto baja de 44 px. Para eso están la agrupación a 60 puntos, «Recorrer puntos» y la lista de sesiones.
- **Dependencias.** `BotonIA` sale de la 115 (es un requisito previo). Los tipos de serie de la 121 son opcionales.
- **Mover `cadaCuantasFechas`.** Puede romper los imports de la 110. Se mantiene la reexportación desde `GraficaPeso.jsx`.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 3 bloqueantes. Los tres quedan resueltos y se aplican los menores.

**B1. Como mucho 60 puntos, siempre.** `puntosGrafica` agrupa en dos niveles:
1. Si hay más de 60 puntos, agrupa por semana (lunes), con la mejor sesión de cada semana.
2. Si siguen siendo más de 60, agrupa por mes (`AAAA-MM`), con la mejor de cada mes.

Siempre se conserva el récord: si en su grupo no ganó, sustituye al punto de ese grupo. La función devuelve `agrupado: null | 'semana' | 'mes'`. El texto de debajo dice «Mejor sesión de cada semana» o «Mejor sesión de cada mes». La CA-2 añade un caso: 400 sesiones en 3 años dan como mucho 60 puntos, agrupados por mes, con el récord incluido.

**B2. Escala del eje para cualquier magnitud.**
- `escalaEje(valores, { rangoMinimo })` busca un paso «bonito» entre {1, 2, 2,5, 5} × 10ⁿ. Toma el menor paso con el que 3 marcas (`min`, `min + paso`, `min + 2·paso`, con `min = floor(vmin / paso) · paso`) cubran el valor máximo.
- `rangoMinimo` vale 10 para el 1RM y el peso máximo, y 0 para el volumen.
- Con un solo valor `v`, la marca central es el múltiplo del paso más cercano a `v`, y las otras dos quedan a un paso por arriba y por abajo, nunca por debajo de 0.
- La CA-1 añade dos casos:
  - `escalaEje([4200, 5100], { rangoMinimo: 0 })` da las marcas 4000, 5000 y 6000.
  - `escalaEje([90], { rangoMinimo: 10 })` da 85, 90 y 95 (paso 5).

**B3. Respaldo de las explicaciones.**
- `CLAVES_POR_PREFIJO` (`respaldo.js:137-140`) recibe una entrada `{ prefijo: '@fitness_tracker_explicacion_progreso_v1:', sufijo: /^[^:]{1,80}:(mejor1RM|pesoMaximo|volumen):\d{4}-\d{2}-\d{2}$/, forma: esExplicacionProgresoValida }`.
- Antes de componer la clave, `normalizarNombre` quita los «:» del nombre (los cambia por un espacio) y lo recorta a 80 caracteres.
- El valor es `{ resumen ≤ 240, consejo ≤ 160, creadoEn: number }`, y `forma` valida los tres campos.
- `esClavePermitida` acepta estas claves por el mismo mecanismo que las demás de prefijo. Hay que comprobarlo con un test de exportar y validar.
- **Poda:** se ejecuta al guardar una explicación nueva y también al restaurar un respaldo. En ambos casos se conservan las 30 con `creadoEn` más reciente. La poda tras restaurar va en el servicio, que se llama desde el mismo punto en que hoy se recargan otras cachés tras `restaurarRespaldo`. Ese punto se localiza con `grep` buscando `onRestauradoInterno`. Un test restaura 35 entradas y deja 30.

**Menores**
- **Tokens de color.** La línea usa `TOKENS.colors.accent`; el punto activo y el récord, `accentWhite`; las guías, `borderSubtle`.
- **Datos viejos.** `esGeneracionActual` (de `utils/generacionDatos`) se comprueba en el servicio de caché antes de guardar, con el patrón de `services/consejoDiario.js:66-85`. Así, una respuesta tardía no se guarda después de «Borrar todo». `ESQUEMA_EXPLICACION_PROGRESO` lleva `maxLength` de 240 y 160.
- **Área táctil.** Con 30 puntos visibles o menos, cada uno tiene 44 px. Con más, el área es `anchoUtil / n`, con un mínimo de 24 px (WCAG 2.5.8). Como alternativa están «Recorrer puntos» y la lista de sesiones. Las áreas nunca se solapan, porque cada una es exactamente su porción del ancho. La spec ya lo admite, y el RF-3 se ajusta.
- **Eje X.** Los puntos se reparten a x equiespaciada, como columnas de ancho `anchoUtil / n`. Así `cadaCuantasFechas` sirve igual (con `HUECO_BARRAS` en 0). Se añade el parámetro `hueco`, con 3 como valor por defecto, para no tocar la gráfica de peso. Se mantiene la reexportación y `graficaPesoEtiquetas.test.js` sigue pasando sin cambios.
- **Fechas.** El lunes de cada semana se calcula con `diasEntre` y `sumarDias` de `tendenciaPeso.js`, o con `inicioSemana` si la 116 ya está implementada.
- **Teclado en la web.** Las flechas usan un `onKeyDown` propio en el contenedor (solo en la web, con `tabIndex={0}` y `stopPropagation`), no `tecladoGrupos.js`. El selector de rango sí hereda las flechas del `radiogroup`.
- **SVG en los tests.** No se crea ningún mock de SVG, porque ya se renderiza en Jest. Los `Circle` llevan un `testID` (`punto-<fecha>` y `punto-activo`).
- **Spec 030.** Se mantiene un único `accessibilityRole="image"` con el mismo resumen, y el texto «Sin datos de peso para esta métrica.». Se comprueba que `progresoEjercicioUI.test.js`, `spec112LenguajeClaroUI.test.js` y `spec114PequenosPedidos.test.js` siguen pasando, también con `entrenamientos=[]`.
- **Dependencia de la 115.** La 115 es un prerrequisito duro de la tarea 4.
- **Rendimiento.** El tiempo de 300 ms pasa a ser una nota y deja de ser un CA. El test mide `puntosGrafica` con 730 días.
- **`role` en Pulsable.** Antes de usar `role` en web, hay que confirmar que `Pulsable.jsx` lo deja pasar con `...resto`. Si no, se añade.
- **Re-revisión (PLAN_APROBADO), menor:** la poda tras restaurar la hace `restaurarRespaldo` al final (en `respaldo.js`), no el callback del panel. Así siempre corre, aunque falle alguna recarga o `SeccionRespaldo` se use sin `onRestauradoInterno`. El test de «restaura 35, quedan 30» llama a `restaurarRespaldo`.
