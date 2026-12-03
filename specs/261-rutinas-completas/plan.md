# Plan Spec 261

1. `src/utils/rutinas.js` (CA-1, CA-2): en el saneado del ítem (buscar con grep dónde se valida `repeticiones`), aceptar `pesoKg` con `numeroEstricto`; `textoSeriesRutina` añade «· N kg» con `formatearPesoSerie`.
2. `src/services/rutinas.js` y `src/services/respaldo.js` (CA-1): comprobar que guardar/actualizar/restaurar pasan por ese saneado y conservan `pesoKg` (añadir test de ida y vuelta).
3. `src/components/entrenamientos/EditorRutina.jsx` (CA-2): dos `TextInput` pequeños por ejercicio (teclado decimal en peso, numérico en reps), texto crudo en estado y validación con `numeroEstricto`/`limpiarDecimal` (INC-022: nunca quitar la coma). Un valor inválido muestra el error junto al campo y deshabilita Guardar. Estilos con tokens existentes; comprobar a 320 px en la web.
4. `src/components/LiveModeModal.jsx` (CA-3; grep y rangos): en la rama `itemRutina` (~línea 369) con `deRutinaNormal`, `repeticiones` = las de `previa` si existen; `peso` = el de `previa` o, si no hay, `pesoATexto(itemRutina.pesoKg)`. `previas` deben leerse aunque `conPeso` sea false para las reps de peso corporal (sin peso).
5. `src/services/resumenRutina.js` + quien lo escribe (grep `guardarResumenRutina`) + `TarjetaResumenRutina.jsx` (CA-4): `ids` opcional (array de strings, máx. 50) en el saneado; la tarjeta recibe `entrenamientos` y recalcula con `seriesCompletasDeRegistro` y el mismo criterio de volumen que ya usa el resumen.
6. Aviso de récord (CA-5): buscar dónde se elige el ejercicio de `FranjaMetaCumplida` y pasar la lista; texto con «y» antes del último.
7. Tests `__tests__/spec261.test.js` con CA-1 a CA-5.

## Correcciones tras la revisión del plan (ronda 1)
- Paso 1 completo: `pesoKg` se valida y se copia en TODAS estas funciones de `src/utils/rutinas.js`: `esEjercicioRutinaValido` (~52), `copiarEjercicioRutina` (~116), `expandirSuperseries`/`copiarPaso` y `sanearRutinaEnCurso` (~303), además del saneado del ítem. Test de ida y vuelta por guardar, Live Mode (rutina en curso) y respaldo.
- Paso 5: `ids` se añade en `sanearResumenRutina` (`services/resumenRutina.js:16`; array de strings, máx. 50) y en quien escribe el resumen (`EntrenamientosView.jsx` ~899). La tarjeta cuenta solo los registros que siguen existiendo: si ya no queda ninguno, muestra 0 series y 0 kg (no la cifra vieja). Un resumen sin `ids` muestra lo guardado.
- La 261 parte del `LiveModeModal.jsx` ya cambiado por la 260.
- Editor: test de render con los campos nuevos, revisión visual a 320 px en la web y snapshots regenerados con justificación.
