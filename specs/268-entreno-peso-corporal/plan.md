# Plan Spec 268

Archivos grandes (más de 500 líneas): `LiveModeModal.jsx`, `EntrenamientosView.jsx`, `storage.js` y `gemini.js` NO se tocan. `utils/rutinas.js` (528 líneas) solo con grep y rangos.

## 1. Editor de rutinas: plancha en segundos (CA-1)
`src/components/entrenamientos/EditorRutina.jsx`:
- Importar `esEjercicioDeTiempo` de `../../utils/ejercicioDeTiempo` y `REPS_MAX` (200, el tope del saneado, `utils/rutinas.js:63`) de `../../utils/entradaNumerica`.
- Función local `const esDeTiempo = (e) => e?.segundos === true || esEjercicioDeTiempo(e?.ejercicio);`.
- `leerCampos(e)` (línea 57): si `esDeTiempo(e)`, el rango del número es 1 a `REPS_MAX` con el error `ERROR_SEGUNDOS = 'Segundos de 1 a 200.'` (constante junto a `ERROR_REPS`, línea 46) y `pesoKg` null sin error. Sin tiempo, como hoy.
- `ejercicioParaGuardar(e)` (línea 73): la rama `segundos` (línea 74, hoy devuelve el ítem sin leer el campo) pasa a ser `esDeTiempo(e)`: devuelve la copia sin `pesoKg`, con `repeticiones` leídas del campo y `segundos: true`.
- `hayCampoInvalido` (línea 142): con tiempo cuenta `errorReps`; sin tiempo, `errorReps || errorPeso` como hoy.
- Render (líneas 284-318): si `esDeTiempo(e)`, un solo campo con la etiqueta «Segundos», `accessibilityLabel={`Segundos de ${nombre}`}`, el mismo `value={e.repsTexto}` y `cambiarCampo(i, 'repsTexto', t)`, `keyboardType="number-pad"`, `maxLength={3}` y su error; si no, los dos campos de hoy. Mismos estilos (`styles.campos`, `styles.campo`, `styles.input`); nada de estilos nuevos.
- `conTextos` (línea 50) no cambia: ya copia `repeticiones` en `repsTexto`, así que una plancha guardada en «reps» abre con ese número en «Segundos».

## 2. Texto de la línea de series (CA-2)
`src/utils/rutinas.js`, `textoSeriesRutina` (línea 486): la rama `segundos` (línea 488) pasa de «3 × 40 s» a `${texto} · ${e.repeticiones} s` usando el mismo `texto` («1 serie» o «N series»), calculado antes. Actualizar el comentario de la función (línea 483).
- Test que cambia: `__tests__/spec125Plan.test.js:82` espera «3 × 40 s» → «3 series · 40 s». `textoSeriesRutina` solo lo usa `EditorRutina.jsx:283` (grep), así que no hay más pantallas afectadas.

## 3. Progreso sin peso (CA-3, CA-4)
`src/components/entrenamientos/ModalProgresoEjercicio.jsx`:
- Reutilizar `fichasDePeso` (línea 134; true si algún día tiene peso o si no hay ni reps ni tiempo). Moverlo antes de `metricasVisibles` (línea 131), que pasa a `METRICAS.filter((m) => (m.soloConDatos ? tieneDatos(historial, m.clave) : fichasDePeso))`.
- El estado inicial `metrica` (línea 114) ya elige la primera métrica con datos (Repeticiones o Tiempo sin peso), no cambia.
- Lista «Sesiones» (líneas 307-337): si `mejor.peso > 0`, «80 kg × 8» como hoy; si no (y no es en segundos), `Peso corporal × ${mejor.repeticiones}` y leído `peso corporal por ${mejor.repeticiones}`. El `<Text style={styles.rmSesion}>` (línea 333) y la parte «, 1RM …» de la etiqueta accesible (línea 327) solo con `fichasDePeso`.
- Nota del 1RM (líneas 343-345): solo con `fichasDePeso`.

## 4. Récords de la tarjeta «Rutina terminada» (CA-5)
- `src/utils/rutinas.js`: función nueva `recordsResumenRutina(resumen, entrenamientos)` junto a `cifrasResumenRutina` (línea 426). Sin `ids` o sin lista, devuelve `resumen.records` (copia). Con `ids`: los registros de fuerza con esos ids (`soloFuerza`), ordenados por `creadoEn` ascendente, que cumplen `registroEsRecord(entrenamientos, r)`; de cada uno `r.ejercicio`, sin repetir por `normalizarNombre`. `registroEsRecord` se importa de `./progresoEjercicio` (ya importado en la línea 8; no crea ciclo). Se usa una función aparte, y no `cifrasResumenRutina`, porque `spec261.test.js:253-256` comprueba su salida con `toEqual({ series, volumen })`.
- `src/components/entrenamientos/TarjetaResumenRutina.jsx:51`: `const resumen = { ...guardado, ...cifrasResumenRutina(guardado, entrenamientos), records: recordsResumenRutina(guardado, entrenamientos) };`. El texto accesible (línea 36) y la línea visible (línea 69) ya leen `resumen.records`.

## 5. Análisis de sesión desactualizado al editar una serie (CA-6)
- `src/utils/analisisSesion.js`: junto a `firmaSesion` (línea 97), `firmaSeriesSesion(registros)`: los registros de fuerza ordenados por id; de cada uno `id` y, por serie de `seriesDetalle`, `peso`, `repeticiones`, `tipo`, `asistida === true` y `segundos === true`, unido como texto (`JSON.stringify` del arreglo). `construirContextoSesion` (línea 155) añade `firmaSeries: firmaSeriesSesion(fuerza)`. El prompt (`construirPromptAnalisisSesion`) no la usa.
- `esAnalisisSesionValido` (línea 243): aceptar `firmaSeries` ausente o texto (como `firma`, línea 247).
- `src/services/analisisSesion.js:80`: la entrada guardada lleva `firmaSeries: contexto.firmaSeries`. El respaldo (`respaldo.js:198`, forma `esObjeto`) ya la conserva.
- `src/components/entrenamientos/TarjetaAnalisisSesion.jsx:152`: `desactualizado` también si `typeof entrada.firmaSeries === 'string' && entrada.firmaSeries !== firmaSeriesSesion(fuerza)`. Nota de la línea 185 con el texto nuevo del CA-6. El botón «Volver a analizar» (líneas 213-223) no cambia; ningún efecto llama a `analizar`.

## 6. Consejo concreto en «Explicar mi progreso» (CA-7)
- `src/components/entrenamientos/ModalProgresoEjercicio.jsx`: `const ultimaSesion = useMemo(() => ultimaSesionEjercicio(entrenamientos, nombreEjercicio), [entrenamientos, nombreEjercicio]);` (importar de `../../utils/progresoEjercicio`) y pasarla a `<ExplicacionProgreso ultimaSesion={ultimaSesion} …/>` (línea 290).
- `src/components/entrenamientos/ExplicacionProgreso.jsx`: nueva prop `ultimaSesion`, que pasa a `explicarProgreso({ nombre, metrica, puntos, rango, ultimaSesion })` (línea 58). La clave y la firma no cambian.
- `src/services/explicacionProgreso.js:106-107`: `explicarProgreso` recibe `ultimaSesion` y la pasa a `construirContextoProgreso`.
- `src/utils/explicacionProgreso.js`:
  - `construirContextoProgreso` (línea 102): con `ultimaSesion` válida (fecha `YYYY-MM-DD` y `seriesTodas`), añade `ultimaSesion: { fecha, series }`: `seriesTodas.filter(cuentaParaRecords)`, hasta 10, cada una `{ peso: pesoEfectivo(s), repeticiones: s.repeticiones }` más `segundos: true` si `esSerieSegundos(s)` (de `./tipoSerie`). Sin ella o sin series, el contexto sale como hoy.
  - `construirPromptExplicacionProgreso` (línea 114): si hay `ultimaSesion`, una línea `ÚLTIMA SESIÓN (<fechaLegibleIA>): 80 kg × 8, 80 kg × 8, 82,5 kg × 6` («peso corporal × 10» con peso 0, «40 s» en segundos; números con `formatearDecimal`). La regla 4 pasa a pedir una cifra concreta sacada de los datos según el CA-7 y prohíbe consejos sin cifras («mantén la constancia», «cuida la técnica»). Se conservan la nota del 1RM de la Spec 256, la regla de no inventar y la de nada médico. Esquema y `validarExplicacionProgreso` no cambian.
  - Actualizar el comentario de cabecera (línea 4): ahora también viajan las series de la última sesión (sin notas ni otros datos).

## 7. Tests
`__tests__/spec268.test.js`:
- CA-1: render de `EditorRutina` con una «Plancha isométrica abdominal» sin `segundos` y `repeticiones: 30`: hay «Segundos de Plancha isométrica abdominal» con «30», no hay «Repeticiones de …» ni «Peso de …»; «250» muestra «Segundos de 1 a 200.» y Guardar queda deshabilitado; guardar con «40» llama a `guardarRutina` con `{ segundos: true, repeticiones: 40 }` y sin `pesoKg`. Un press banca sigue con Reps y Peso.
- CA-2: `textoSeriesRutina` con segundos (3 y 1 series, y sin segundos).
- CA-3 y CA-4: render de `ModalProgresoEjercicio` con dominadas (0 kg) en dos días: «Peso corporal × 10», sin «1RM», «Peso máx», «Volumen», «1RM —» ni la nota; con press banca, todo como hoy.
- CA-5: `recordsResumenRutina` con un resumen con `ids` (press inclinado 30×9 un día antes y 30×9 hoy → sin récord; editado a 32,5×8 → «Press inclinado»), duplicados sin repetir, ids borrados fuera y resumen sin `ids` con lo guardado. Render de `TarjetaResumenRutina` con la línea «Récords: Press inclinado».
- CA-6: `firmaSeriesSesion` cambia al cambiar peso o reps de una serie y no al reordenar registros; `esAnalisisSesionValido` acepta entradas con y sin `firmaSeries`; render de `TarjetaAnalisisSesion` con un análisis guardado (AsyncStorage mock) cuyo `firmaSeries` no coincide: sale la nota nueva y «Volver a analizar», y el mock de Gemini no se llama; sin `firmaSeries`, sin nota.
- CA-7: `construirContextoProgreso` con y sin `ultimaSesion` (sin ella, igual que hoy); máximo 10 series; plancha con `segundos`. El prompt contiene «ÚLTIMA SESIÓN», «80 kg × 8», «peso corporal × 10», «40 s», «mantén la constancia» solo como ejemplo prohibido, y sigue con la nota del 1RM y «No inventes datos». `explicarProgreso` con un `pedir` falso recibe el contexto con `ultimaSesion`.
- Tests existentes que cambian: `spec125Plan.test.js:82` (CA-2). Revisar con grep `progresoEjercicioUI.test.js` y `spec260.test.js` (pestañas y «1RM» en dominadas) y ajustar solo lo que el CA-4 cambia. Snapshots: regenerar solo los afectados, con justificación en `tasks.md`.
- Al final, `npm run gate` una vez.

## Riesgos
- Rutinas guardadas con una plancha en «reps» y peso objetivo: al abrir y guardar en el editor pierden `pesoKg` y ganan `segundos: true`. Es lo buscado (Live Mode ya las trataba sin peso y en segundos).
- `textoSeriesRutina` cambia el formato de los ítems del plan; hoy solo lo muestra el editor.
- Análisis guardados antes de esta spec no tienen `firmaSeries`: no avisan por series (evita marcar como viejos todos los análisis existentes).
- El prompt más largo sigue muy por debajo de los límites; no hay clave de Gemini en este entorno, así que el CA-7 se prueba solo con Jest (texto del prompt), no con respuestas reales.
- Web a 320 px: el editor con un solo campo ocupa menos que hoy; comprobar que «Segundos» y su error no se salen.

## Correcciones tras la revisión
- **Bloqueante (§7, CA-8): test de `spec112`.** `__tests__/spec112LenguajeClaroUI.test.js:159` monta `ModalProgresoEjercicio` con «Flexiones de pecho» sin peso y espera `getAllByText('1RM —')` con longitud 2. Con el CA-4 ese texto desaparece. Se añade a los tests existentes que cambian: la línea 159 pasa a `expect(screen.queryByText('1RM —')).toBeNull();` y se añade `expect(screen.getByText('Peso corporal × 12')).toBeTruthy();` (la mejor serie del último día, `reg('r2', …, 12)`; si la fila del otro día también se ve, usar `getAllByText` con el número de días). El resto del test no cambia. Antes de implementar, buscar con grep `'1RM —'` y `1RM` en `__tests__/` para no dejar ningún otro test de ejercicios sin peso fuera de esta lista. La lista completa de tests existentes que cambian queda así: `spec125Plan.test.js:82` (CA-2), `spec112LenguajeClaroUI.test.js:159` (CA-4) y lo que el grep encuentre en `progresoEjercicioUI.test.js` y `spec260.test.js`.
- **§3: orden de las constantes.** Para que `metricasVisibles` use `fichasDePeso`, se mueven `hayReps`, `hayTiempo` y `fichasDePeso` (`ModalProgresoEjercicio.jsx:132-134`) justo antes de `metricasVisibles` (línea 131), en ese orden, porque `fichasDePeso` depende de las otras dos. No cambia su contenido.
- **§1: tope de los segundos.** El tope de 200 sale de `REPS_MAX` de `utils/entradaNumerica.js:5`, que es el que acepta `esRutinaValida`. No se usa `REPS_RUTINA_MAX` (`EditorRutina.jsx:46`, 100), que sigue siendo solo el tope de las reps.
- **§4: índice del historial.** En `recordsResumenRutina` se calcula `const indice = indexarHistoriales(entrenamientos)` una vez (exportada en `utils/progresoEjercicio.js:125`) y se llama `registroEsRecord(entrenamientos, r, indice)` (su tercer parámetro, línea 181). Importar `indexarHistoriales` junto a `registroEsRecord`.
- **§6: qué series usar.** `ultimaSesionEjercicio` (`utils/progresoEjercicio.js:216`) devuelve `series` sin las de segundos; por eso el contexto se arma con `seriesTodas`, nunca con `series`.
- **§5 y §7: validación de `firmaSeries`.** `esAnalisisSesionValido` sigue aceptando entradas sin `firmaSeries`. El test del CA-6 añade una entrada con `firmaSeries` que no es texto (por ejemplo `123`), que debe salir inválida.
