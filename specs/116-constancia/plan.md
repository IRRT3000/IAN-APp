# Plan de la Spec 116

Reglas: grep y lectura por rangos, fechas locales (`sumarDias`, `diasEntre`), `aria-*`, roles según INC-035, inmutabilidad y `mostrarAlerta`. Nunca escribir claves.

1. **Lógica pura en `src/utils/constancia.js`:**
   - `ventanaActividad(resumenPorFecha, hoy, { dias: 14, filtro })` devuelve `{ activos, total, desdeInicio }`. El total es `min(14, días desde el primer registro + 1)`.
   - `textoVentana(...)` arma el texto con `conNumero`.
   - `logrosRegreso({ resumenPorFecha, records, tendencia, objetivo, minutosMes })` devuelve hasta 2 textos.
   - `datosSemanaPasada({ resumenPorFecha, comidas, metaKcal, seriePeso, hoy })` devuelve los datos de RF-3 o null si la semana no tuvo actividad. La semana empieza el lunes; se reutiliza el helper de semanas que ya existe (`semanasNavegables.js` o `motivacionEntrenos`).
   - `sugerenciaSemana(datos)` es una tabla corta de reglas locales.
2. **Persistencia.** Una sola clave, `@fitness_tracker_constancia_v1`, con la forma `{ regresoCerradoEn: 'YYYY-MM-DD'|null, semanaSaltada: 'YYYY-MM-DD'(lunes)|null, explicaciones: { [lunes]: { explicacion, sugerencia } } }` y un tope de 12 semanas. Se añade a `CLAVES_EXACTAS` de `respaldo.js` con su validador y su saneador (sin `__proto__` y con fechas validadas sin `new Date`). Las escrituras pasan por una cola y se protegen con `esGeneracionActual` (Spec 103).
3. **Gemini.** Se aplica el patrón de la Spec 115 en `utils/explicacionSemana.js`: `ESQUEMA_EXPLICACION_SEMANA`, `construirPromptExplicacionSemana` (solo con números agregados, sin texto libre del usuario) y `validarExplicacionSemana`, más `explicarSemanaConGemini` en `gemini.js`. El contexto `'semana'` va en `NIVEL_RAZONAMIENTO` y en `mensajeParaUsuario`. La etiqueta del objetivo es `etiquetaObjetivo`.
4. **UI:**
   - En `TarjetaMotivacion.jsx`, la línea de la ventana va debajo del texto actual. En `EntrenamientosView`, la fila de la semana recibe la línea de entrenos.
   - `inicio/TarjetaRegreso.jsx` y `inicio/TarjetaSemanaPasada.jsx` se colocan en `MenuBienvenida` (por rangos), encima de Siguiente acción. Solo se muestra una de las dos: el regreso gana.
   - Las dos tarjetas son regiones con encabezado de nivel 2. Los botones «Gracias» y «Saltar» llevan nombre propio.
5. **Tests:** unitarios de `constancia.js` (bordes: historial corto, sin actividad, cambio de semana, objetivo de bajar o de subir), del validador y de la respaldo de ida y vuelta, y RNTL de CA-1 a CA-4 con Gemini simulado y `useClaveIA` de la 115.
6. **Cierre:** gate, Playwright con el reloj en lunes (`page.clock`), un video de 30 s o menos, `tasks.md` y MEMORY.md.

Depende de la Spec 115 (`BotonIA`). Se implementa después de ella.

## Ajustes tras la revisión (mandan sobre lo anterior)

**Bloqueantes**
- **B1, cambio de año.** Si `hoy` cae en los primeros 21 días de enero, `App.js` también carga el resumen del año anterior (`obtenerResumenAnualHabitos` del año − 1), lo combina con `{ ...anterior, ...actual }` y lo pasa a `MenuBienvenida` como `resumenReciente`. Ese resumen lo usan la ventana, la semana pasada, `diasSinActividad` y la regla `regreso`, así que esta última ya no se pierde en enero. El mapa y los anillos siguen con `resumenAnioActual`. La ventana de Entrenos usa `fechasEntreno(entrenamientos)` (`motivacionEntrenos.js:14`), que ya incluye todos los años. CA-1 y CA-3 se prueban también un lunes 5 de enero con actividad en diciembre.
- **B2, «N días registrados en total».** Se usa una sola definición en toda la spec: un día cuenta si tiene actividad según `hayActividad` (los descansos y las fotos solas no cuentan). La cuenta total sale de una función nueva, `contarDiasConActividadTotal()`, en `storage.js`. Recorre los resúmenes de todos los años que haya, reutilizando `obtenerResumenAnualHabitos` por año desde el año del primer registro, y App la carga una vez al día. No se usa `obtenerDiasConActividad`, que cuenta otra cosa.

**Importantes**
- **«Gracias».** Se guarda `regresoCerradoTrasActividad`, que es la fecha de la última actividad antes del regreso (`hoy − diasSinActividad`). La tarjeta se queda cerrada mientras esa fecha no cambie, y vuelve solo en un regreso nuevo.
- **Prioridad entre tarjetas.** El regreso salta cuando `sugerencia.id === 'regreso'` (`MenuBienvenida.jsx:236`), sin repetir la condición. Si `logrosRegreso` da 0 logros, la tarjeta no sale y en su lugar puede salir la semanal. Para no saludar dos veces, la `TarjetaRegreso` empieza con «Esto ya lo lograste:» y deja el saludo a Siguiente acción.
- **Cuándo sale la semanal.** Se muestra toda la semana, de lunes a domingo, hasta que se toque «Saltar» o «Listo» (mismo efecto). La spec queda corregida: no es «solo el primer día». CA-3 suma el caso de abrir la app el miércoles sin haberla saltado, en el que sí aparece.
- **Datos de la semana pasada.** Van en este orden, con un tope de 3: días activos (siempre), media de kcal frente a la meta (si hubo 3 días con comidas o más), cambio de la tendencia de peso (si hubo 2 pesos o más en la semana) y minutos de estudio (si son más de 0). Con un solo dato, la tarjeta sale con ese dato y la sugerencia.
- **Inicio de semana.** Se usa `inicioSemana` (`estadisticasEstudio.js:8`), no `semanasNavegables`.
- **Origen de cada dato:**
  - Último récord: `indexarHistoriales` + `registroEsRecord`, del más reciente entre todos los ejercicios.
  - Peso: `MenuBienvenida` carga `cargarCambiosFisicos` como en `TarjetaRevisionSemanal.jsx:30`, o mejor, App le pasa la lista que ya tiene.
  - «Desde que empezaste»: `serieTendencia` (`tendenciaPeso.js:42`), comparando el primer y el último `tendenciaKg`. Solo se dice con Definición (si bajó) o Volumen (si subió); con Mantenimiento o Recomposición no sale.
  - Hoy: la ventana recibe `hoyActivo` en vivo, no del resumen.

**Menores**
- **Ventana.**
  - «Primer registro» es el primer día con `hayActividad`. Con un día, sale «Activo 1 de 1 día».
  - En Entrenos, si hay 0 días se oculta, igual que en Inicio, y con historial corto dice «Entrenaste 2 de 4 días desde que empezaste».
  - CA-1 cubre esos casos.
- **`TarjetaMotivacion`.** `ALTO_TARJETA_RESERVADA` suma la línea solo cuando hay datos. Se ajustan y justifican `motivacionUI.test.js`, `inicioConectado.test.js` y los snapshots.
- **Gemini.**
  - `TIMEOUT_EXPLICACION_SEMANA_MS = 30000`.
  - Se añade el caso `'semana'` en `mensajeParaUsuario` y en su JSDoc.
  - El validador **corta** a 300/140 caracteres, como en la 115, y rechaza solo si falta un campo o el tipo no es el esperado. CA-4 queda con esa lectura.
- **Respaldo.**
  - El validador de importación aplica el tope de 12 semanas.
  - Las fechas se validan con `esFechaValida`.
  - La tarjeta no se llama «Revisión semanal» y no comparte claves ni estado con la de Nutrición.
- **Re-revisión: PLAN_APROBADO. Menores aplicados.**
  - El año anterior y el total se cargan dentro de `refrescarHabitosConcurrentes` (App.js:209-237). Reutilizan `opciones` y `setResumenReciente`/`setDiasTotales`, que van con los demás setters bajo el guard `peticion !== peticionHabitosRef.current`.
  - `contarDiasConActividadTotal(listas, opciones)` hace un **solo pase**. Recibe las listas ya cargadas, agrupa por fecha sin mirar el año y aplica `hayActividad`. No recorre años con `obtenerResumenAnualHabitos`.
  - El total suma hoy en vivo si `hoyActivo` y hoy no estaba contado. CA-1 añade el caso «el primer registro da 1 día».
  - En el punto 2, la forma de la clave usa `regresoCerradoTrasActividad`, no `regresoCerradoEn`.
  - Con 0 logros no sale la `TarjetaRegreso`, y Siguiente acción sigue mostrando el regreso.
  - El peso viene de App: le pasa la lista de cambios físicos que ya tiene.
  - Los helpers citados (`indexarHistoriales`, `registroEsRecord`, `serieTendencia`, `fechasEntreno`, `inicioSemana`) se confirman con grep antes de usarlos.
  - Donde los puntos 1 y 4 del plan original nombran `semanasNavegables` o «solo una de las dos», manda lo de esta sección.
