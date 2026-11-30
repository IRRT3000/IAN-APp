# Plan — Spec 135

1. **D1.** En `estudioStorage.guardarSesionEstudio` (~264) y `actualizarSesionEstudio` (~316), dentro de `encolar`,
   `const materiasActuales = await leerArregloEstricto(STORAGE_KEY_MATERIAS)` y validar con esa lista (unida con la
   que llega, por id, para no perder nada si la llamada trae una más nueva).
2. **D2.** `src/utils/useFechaHoy.js`:
   - `const [fecha, setFecha] = useState(obtenerFechaLocal)`;
   - un efecto programa un `setTimeout` hasta las 00:00:01 del día siguiente (calculado con `new Date(y, m, d + 1)`
     local) y se vuelve a programar al cambiar `fecha`;
   - `AppState.addEventListener('change', s => s === 'active' && setFecha(obtenerFechaLocal()))`;
   - en la web, `visibilitychange` hace lo mismo.

   En App.js, `fechaHoy` sale del hook. Cada vista (`NutricionView` ~117/146, `EntrenamientosView` ~243/326,
   `useEstadoCambioFisico` ~11, `useEstudio` ~50) usa el hook o recibe la fecha. Con el patrón de ajuste en render
   (estado `hoyPrevio`): si `fechaSeleccionada === hoyPrevio`, se cambia a la fecha nueva.
3. **D3.** `gastoAdaptativo.js` ~58: `seriePeso(registrosPeso, { hoy })` en vez de `ayer`. Ajustar textos si dicen
   «días anteriores». En el alta (`onboarding/useAccionesOnboarding.js` ~408/547, solo el alta nueva): tras guardar
   el perfil, `cargarCambiosFisicos()`, y si no hay un registro de hoy con peso, `guardarCambioFisico({ soloPeso:
   true, fecha: hoy, pesoKg, momentoDia: obtenerEstadoHoraInicial().momentoDia, ... })` con la forma que usa
   `ModalAnotarPeso`/`guardarPesoDesdeModal`.
4. **D4.** `utils/formatoHora.js` `formatearHora24DeValores`: hora con dos cifras. Revisar dónde se muestra
   (`renderizarTarjetaCambio.js:45`) y si hay horas guardadas sin cero: formatear al mostrar.
5. **Pruebas** en `__tests__/spec135ArreglosDatos.test.js` y los tests relacionados.

## Ajustes tras la revisión del plan (sonnet, PLAN_APROBADO)

### D1
- Se valida SOLO con la lista leída dentro de `encolar` (no se une con la externa).

### D2
- El temporizador se reprograma siempre dentro de su propio callback (con un contador `tick`), aunque la fecha no
  haya cambiado todavía.
- Revisar estos puntos que evalúan la fecha en render:
  - `NutricionView` 117, 146, 451 y 816;
  - `EntrenamientosView` 243 y 326;
  - `useEstadoCambioFisico` 11 y 47;
  - `useEstudio` 50-51;
  - `App` 215;
  - `SelectorSemanal` 168;
  - `ModalCardio` 52.
- Test del caso «eligió otro día».

### D3
- `guardarCambioFisico` del alta va en try/catch y no bloquea el alta. Usa la forma de
  `useAccionesCambioFisico.js:256-280`. Solo se hace en el alta nueva, no al editar ni con el alta saltada.
- Si el peso se cambia al volver atrás en el alta, el registro de hoy ya creado no se actualiza. Es aceptable.

### D4
- `dosCifras(h)` en `formatoHora.js:11`. También cambia el texto del prompt y del resumen de estudio («05:39»), que es
  aceptable. Se ajustan `formatoNumeroHora.test.js` y `resumenEstudio.test.js`.
