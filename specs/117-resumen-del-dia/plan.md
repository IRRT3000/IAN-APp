# Plan de la Spec 117

Reglas: grep y lectura por rangos, `aria-*`, roles según INC-035, `ModalAccesible` con `cerrarConEscape`, fechas locales, nunca claves y el patrón de Gemini de la 115/116 (`ESQUEMA_*`, `construirPrompt*`, `validar*`, `interpretar`, `NIVEL_RAZONAMIENTO`, `mensajeParaUsuario`, `TIMEOUT_*_MS = 30000`, `ejecutarConFailover`, `esGeneracionActual`).

1. **Dependencia.** `npx expo install expo-speech`, nunca `npm i`. Si el proxy bloquea, anotarlo y avisar.
2. **`src/utils/resumenDia.js`:**
   - `datosResumenDia({ entrenamientosHoy, kcal, metaKcal, aguaMl, metaAgua, suenoHoras, animo, minutosEstudio, metaEstudio })` toma los mismos datos que ya usa `MenuBienvenida` para los anillos y Siguiente acción. Revisa en qué variables viven (por rangos).
   - `textoResumenDia(datos)` usa `conNumero`, `formatearDecimal` y `formatearCantidadAgua`.
3. **`src/utils/voz.js`:** `hablar(texto)`, `detener()` y `vozDisponible()`. En nativo usa `expo-speech`. En la web usa `window.speechSynthesis` con `SpeechSynthesisUtterance` y `lang='es-ES'`. Si falla, se queda en silencio sin `console.warn`.
4. **UI de Inicio:**
   - `inicio/HojaResumenDia.jsx`: título «Resumen del día», el texto, «Leer en voz alta»/«Detener», `BotonIA` «Resumen con IA», la tarjeta con la respuesta y «Cerrar».
   - El botón «Resumen del día» va junto a la Siguiente acción. Al cerrar la hoja se llama a `detener()`.
5. **IA del resumen:** `utils/resumenDiaIA.js` (esquema, prompt y validador) y `resumirDiaConGemini` en `gemini.js`.
   - Se guarda en `@fitness_tracker_resumen_dia_<fecha>`, con el prefijo añadido a `CLAVES_POR_PREFIJO` (`respaldo.js:128-131`).
   - Al guardar se poda a 30 días.
6. **Plan de repaso:** `utils/planRepaso.js` (`contextoRepaso(sesiones, hoy)` con 14 días, esquema, prompt y validador con la lista cerrada de materias y temas) y `planRepasoConGemini` en `gemini.js`.
   - Se guarda en `@fitness_tracker_plan_repaso_<fecha>`, con el prefijo en el respaldo y una poda a 30 días.
   - En la UI, `estudio/TarjetaPlanRepaso.jsx` se muestra en `EstudioView` (por rangos) con el `BotonIA`.
   - La materia se nombra con `nombre`; el tema pasa por `limpiarTextoUsuario`.
7. **Tests:**
   - `resumenDia` (CA-1 y casos borde) y `voz` con `expo-speech` simulado.
   - Validadores de las dos IA, incluido el tema inventado que se descarta.
   - RNTL de las hojas y tarjetas sin clave y con clave falsa.
   - Respaldo de ida y vuelta de los dos prefijos.
8. **Cierre:** gate, Playwright (interceptar Gemini y simular `speechSynthesis` con `addInitScript`), video de 30 s o menos, `tasks.md` y MEMORY.md.

Depende de la 115. Se puede implementar en paralelo con la 116 si no tocan las mismas líneas de `MenuBienvenida`; si no, va después de la 116.

## Ajustes tras la revisión (mandan sobre lo anterior)

**Bloqueante**
- **B1, textos exactos.** El texto sale de las utilidades que ya existen, sin formatos nuevos:
  - **Entreno:** con `textoEjercicios(ejercicios)` (`MenuBienvenida.jsx:46`), que da «3 ejercicios». Si solo hubo cardio, se usa `textoEntrenoDia`.
  - **Kcal:** `formatearDecimal(kcal, {decimales: 0})`, que da «1240 de 2080 kcal». A partir de 10 000 lleva separador U+00A0.
  - **Agua:** `formatearCantidadAgua(ml)`, que da «1,5 L de 2 L de agua».
  - **Sueño:** `textoSueno`, que da «7 h de sueño».
  - **Estudio:** «30 min de estudio».
  - **Ánimo:** la etiqueta que ya tiene (`textosCheckin`).

  CA-1 queda así: con 3 ejercicios, 1240/2080 kcal, 1500/2000 ml, 7 h y 30 min, el texto es «Hoy: 3 ejercicios, 1240 de 2080 kcal, 1,5 L de 2 L de agua, 7 h de sueño y 30 min de estudio.». Se suma un caso con 12 500 kcal (NBSP) y otro con solo agua.

**Importantes**
- **I1, origen de los datos en `MenuBienvenida`:**
  - kcal: `kcal` (:122) y `metaKcal` (:119)
  - agua: `agua.ml`/`agua.meta` (:108, puede ser null)
  - estudio: `minutos` (:124)
  - ánimo y sueño: `animoHoy` (:135) y `suenoHoy` (:136)
  - entreno: `ejercicios` (:121)

  Son los mismos valores que pintan los anillos.
- **I2, respaldo.**
  - Prefijos: `@fitness_tracker_resumen_dia_v1:` y `@fitness_tracker_plan_repaso_v1:`, con entradas `{prefijo, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma}` en `CLAVES_POR_PREFIJO`.
  - `forma` es un validador de contenido propio: corta longitudes, usa listas cerradas, pasa por `esFechaValida` y no acepta `__proto__`. Si no valida, se descarta.
  - Al restaurar se aceptan como máximo 30 claves por prefijo (las más recientes).
  - Se fusiona después de la 115 y la 116, en ese orden.
- **I3, privacidad.** Se usa el aviso `iaAvisoVisto` de la 115 con los apartados `inicio` (resumen) y `estudio` (repaso).
- **I4, sin clave.** `BotonIA` muestra la marca de sin clave y, al tocarlo, un aviso con 0 llamadas (comportamiento de la 115). Dentro de la hoja, «Ir a Configuración» cierra la hoja y después llama a `onAbrirConfiguracion`. Hay que probar el foco con el diálogo encima del `ModalAccesible`.
- **I5, plan de repaso frente al análisis del día.**
  - El análisis del día que ya existe (`gemini.js:1242-1390`) necesita apuntes de hoy y mira 7 días. El plan de repaso mira 14 días, no usa apuntes y dice cuándo repasar: son complementarios.
  - En `EstudioView`, el plan de repaso va en su propia tarjeta («Plan de repaso»), separada de `ResumenEstudioCard`.
  - Las sesiones salen de `cargarSesionesEstudio` (todos los meses).
  - `comprension: null` se envía como «sin indicar», y el prompt no la trata como baja.
- **I6, validador del repaso.** Compara contra los valores ya limpiados con `limpiarTextoUsuario`, tal como se enviaron. Quita los temas repetidos después del corte.
- **I7, maquetación.** «Resumen del día» es un `Boton` secundario a ancho completo, debajo de la tarjeta de Siguiente acción, dentro de `EntradaSuave clave="inicio-accion"` (`MenuBienvenida.jsx:~311-325`). Solo se muestra con `datosCargados`. Hay que ajustar `inicioConectado.test.js` y los snapshots, y verificar a 320 y 390 px con «Más grande».
- **I8, orden.** Se implementa en orden fijo: 115 → 116 → 117. Se añaden los contextos `'resumenDia'` y `'repaso'` a `NIVEL_RAZONAMIENTO` y `mensajeParaUsuario`, con `TIMEOUT_*_MS = 30000`.

**Menores**
- **M1, `expo-speech`.** La versión es `~58.0.4` y funciona en Expo Go. El APK ya instalado necesita una build nueva: anotarlo en `tasks.md` y MEMORY. La voz `es-MX` se busca con `getAvailableVoicesAsync()`; si no está, se usa `es-ES`. Si no hay ninguna voz, sale `mostrarAlerta` («Tu teléfono no tiene voz en español instalada»).
- **M2, sin doble lectura.** Al abrir la hoja, el foco va al título y no se llama a `anunciar` con el texto, porque el lector lo lee solo.
- **M3, escrituras.** Van en cola por clave y solo se hacen si `esGeneracionActual`.
- **M4 y M6, botones siempre visibles** (regla de ian).
  - Sin datos de hoy, «Resumen con IA» se ve, pero al tocarlo dice «Registra algo hoy para que la IA lo resuma» y hace 0 llamadas.
  - Sin sesiones en 14 días, «Plan de repaso» también se ve, y al tocarlo dice «Registra una sesión de estudio para tener un plan».
  - Los dos casos llevan la marca de no disponible y su motivo en el nombre accesible.
- **M5, CA ampliados:**
  - CA-2: el idioma es `es-ES` o `es-MX`, y `Speech.stop` se llama al desmontar.
  - CA-3: la respuesta se corta a 280 y 120 caracteres (como en la 115 y la 116).
  - CA-4: como máximo 5 elementos; un `cuando` fuera de la lista se descarta; `motivo` de 100 caracteres o menos.
  - CA-6 (nuevo): el respaldo de ida y vuelta conserva los dos prefijos, y un respaldo con 500 claves restaura solo 30.
- **M7.** Se reparten las tareas.
- **Re-revisión: PLAN_APROBADO, con menores aplicados.**
  - `textoEjercicios` es local en `MenuBienvenida.jsx:46` y en `cardio.js:150`. Se exporta desde `cardio.js` (una sola copia) y `MenuBienvenida` y `resumenDia` la importan de allí.
  - `metaKcal` está en `MenuBienvenida.jsx:120`.
  - El botón «Resumen del día» va dentro del bloque `motivacion.cargado && datosCargados` (`EntradaSuave clave="inicio-accion"`, :309-325).
