# Spec 097 — Cardio: actividad por tiempo

Origen: pruebas con 7 perfiles (2026-11-29). Quien camina, corre, va en bici o nada no puede registrarlo, porque Entrenos solo admite series. Ese día queda vacío en el anillo, el mapa y la meta semanal. Decisión de ian: un registro simple de cardio (actividad, minutos y distancia opcional) que cuente como entreno del día y no toque las estadísticas de fuerza.

## 1. Objetivo
Registrar cardio en pocos segundos y que el día cuente como entrenado en toda la app, sin ensuciar el volumen, los récords ni el progreso de fuerza.

## 2. Requisitos
- **RF-1. Botón:** en Entrenos, debajo de «Empezar ejercicio» (o «Añadir ejercicio» en un día pasado), hay un botón secundario «Registrar cardio».
  - Usa el icono `clock`. Su nombre accesible es «Registrar cardio», o «Registrar cardio el <día>» en un día pasado.
  - Abre el modal con la fecha del día seleccionado.
- **RF-2. Modal:** su título es «Registrar cardio» o «Editar cardio».
  - **Actividad:** chips de radio con `aria-checked`: Caminar (marcada al crear), Correr, Bici, Nadar y Otra.
  - **Nombre:** «Otra» muestra «Nombre de la actividad», obligatorio, de 1 a 40 caracteres sin contar los espacios de los extremos.
  - **Minutos:** obligatorios, enteros de 1 a 600, validados sobre el texto crudo como en la Spec 092. «12,5», «0», «601», «3 0» y vacío dan error.
  - **Distancia (km):** opcional, admite coma o punto, de 0,1 a 200. Se redondea a 2 decimales y vacía se guarda como `null`.
  - **Día:** línea de solo lectura con «Hoy» o la fecha legible.
  - **Botones:** «Guardar» y «Cancelar».
  - **Errores:** cada uno va bajo su campo y se anuncia una vez con `anunciarError`. Mientras haya un error no se guarda.
- **RF-3. Guardado:** el registro se guarda al principio de la lista de entrenamientos. Después se llama a `onEntrenamientosActualizados`, sale `mostrarConfirmacion('Cardio guardado')` (o «Cardio actualizado») y el modal se cierra. Si falla, se muestra `mostrarAlerta` y el modal queda abierto.
- **RF-4. Tarjeta:** icono `clock` y el texto «Caminar · 30 min · 2,5 km», o «Caminar · 30 min» sin distancia.
  - Botones «Editar <actividad>» y «Borrar <actividad>».
  - Sin «Ver progreso», sin series y sin récord.
- **RF-5. Editar:** abre el mismo modal, no Live Mode. Guarda con el mismo `id`, `fecha` y `creadoEn`.
- **RF-6. Borrar:** usa el camino de la Spec 094 (`eliminarEntrenamiento(id, { alBorrar })`, «<Actividad> borrado · Deshacer» y `restaurarEntrenamiento`).
- **RF-7. Cuenta como entreno:** el cardio cuenta en el anillo «Entreno» de Inicio, el mapa de calor, los días con actividad, el contador de la pestaña, la meta semanal y su celebración, «Siguiente acción», `hayActividad` y los recordatorios.
  - Inicio, el resumen del día y el encabezado de la lista dicen «2 ejercicios», «30 min de cardio» o «2 ejercicios y 30 min de cardio».
- **RF-8. Fuerza intacta:**
  - El cardio no suma series, volumen ni récords.
  - No aparece en ninguno de estos sitios, aunque «Otra» se llame igual que un ejercicio de fuerza:
    - el historial ni «Ver progreso»;
    - «Última vez» ni «Repetir»;
    - el estancamiento;
    - los recientes del catálogo.
  - La métrica «Ejercicios» cuenta solo la fuerza.
  - «Compartir» es solo de fuerza y aparece solo si hay algún ejercicio de fuerza.
  - En el contexto para Gemini se describe como «Correr: 30 min, 2,5 km (cardio)».
- **RF-9. Respaldo:** el cardio viaja en el respaldo sin clave nueva. Los respaldos antiguos sin `tipo` se restauran igual.

## 3. Fuera de alcance
Calorías gastadas, ritmo, gráficas y récords de cardio. El cardio en la imagen de compartir. Cambiar la fecha desde el modal. Cronómetro. Las rachas no se amplían (se quitan en la Spec 099). Si un respaldo nuevo se restaura en una versión anterior, el cardio aparece como un ejercicio de 0 series; se acepta.

## 4. Criterios de Aceptación
- **CA-1 `validarCardio`:**
  - Minutos: acepta «30» y « 45 »; rechaza «0», «601», «12,5», «3 0», «» y «abc».
  - Distancia: «» da `null`; «2,5» y «2.5» dan 2.5; acepta «0,1» y «200»; rechaza «0,05», «200,1», «1e3», «-1» y «abc».
  - Con «Otra»: «Remo» da `ejercicio: 'Remo'`; «   » y 41 caracteres se rechazan.
- **CA-2 Almacenamiento:**
  - `guardarCardio` deja en el índice 0 un registro con estos campos: `tipo: 'cardio'`, `actividad`, `ejercicio`, `minutos`, `distanciaKm`, `fecha`, `creadoEn`, `seriesDetalle: []`, y `series`, `peso`, `pesoMaximo` y `volumenTotal` a 0.
  - `guardarCardio` lanza si `setItem` falla, si los datos son inválidos o si la fecha es inválida.
  - `actualizarCardio` conserva `id`, `fecha` y `creadoEn`, y lanza si el registro no existe o no es cardio.
- **CA-3 Cuenta como entreno:** con un único cardio el 2026-11-27:
  - `obtenerDiasConActividad` incluye la fecha;
  - `obtenerResumenAnualHabitos` da `hasWorkout: true` y `calcularAreasDia(...).entreno === 1`;
  - `resumenSemanaEntrenos` lo cuenta;
  - `hayActividad` da true.
- **CA-4 Fuerza intacta:** con un «Remo» de fuerza y un cardio «Otra: Remo» el mismo día:
  - el historial y `ultimaSesionEjercicio` ignoran el cardio;
  - `registroEsRecord(lista, cardio)` es false;
  - `ejercicioEstancado` no elige el cardio;
  - `resumenParaCompartir` no lo incluye;
  - los recientes del catálogo no muestran «Caminar»;
  - en Entrenos, «Ejercicios» vale 1 y el volumen no cambia.
- **CA-5 Crear (UI):** Correr, «30» y «2,5», luego Guardar. El registro queda con la fecha seleccionada, también con un día pasado. Aparece la tarjeta «Correr · 30 min · 2,5 km», se llama a `mostrarConfirmacion('Cardio guardado')` y el modal se cierra.
- **CA-6 Error (UI):** «12,5» en minutos muestra el error, llama a `anunciarError` y no llama a `setItem`.
- **CA-7 Editar (UI):** «Editar Correr» abre el modal de cardio, no Live Mode. Al cambiar a 45 se guarda con el mismo `id` y la misma `fecha`.
- **CA-8 Borrar (UI):** un toque lo quita, sin alerta. «Deshacer» lo devuelve en el mismo índice con sus campos de cardio intactos.
- **CA-9 Textos:**
  - `textoEntrenoDia` devuelve «0 ejercicios», «1 ejercicio», «30 min de cardio» y «2 ejercicios y 30 min de cardio», sumando los minutos.
  - El anillo de Inicio con solo cardio se llena y su etiqueta es «Entreno: 30 min de cardio. Abrir Entrenos».
  - DaySummaryModal usa el mismo texto.
  - «Siguiente acción» no sugiere entrenar.
- **CA-10 Respaldo:** una exportación con cardio pasa la validación y se restaura idéntica.
- **CA-11 Gemini:** el prompt de análisis físico contiene «Correr: 30 min, 2,5 km (cardio)» y no contiene «undefined».
- **CA-12:** `npm run gate` en verde; snapshots que cambien, justificados.
