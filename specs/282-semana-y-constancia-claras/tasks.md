# Tareas Spec 282

- [x] Línea base en verde con las suites de la sección «Tests» del plan (15 suites, 194 tests)
- [x] `siguienteAccion.js`: `descansoPlanHoy` y `diasQuedanSemana` (CA-1, CA-2)
- [x] `MenuBienvenida.jsx`: leer el plan y pasar los dos datos (CA-1, CA-2)
- [x] `constancia.js`: textos sin denominador con la ventana corta (CA-3, CA-4)
- [x] `EntrenamientosView.jsx`: sin línea de ventana corta (CA-5)
- [x] `__tests__/spec282.test.js` (9 tests: lógica de CA-1 a CA-4, Inicio con y sin plan en día de descanso, caso R4-9 en Inicio, caso R3-22 en `TarjetaConstancia` y Entrenos con 4 y 20 días)
- [x] Actualizar los tests que fijan los textos viejos (lista del plan) y anotar aquí cada cambio
- [x] Mismas suites otra vez y eslint sobre lo tocado (23 suites, 286 tests; además las 76 suites que montan Inicio, Entrenos o App, 918 tests; eslint sin avisos)
- [ ] Revisión del código y commit

## Tests actualizados a propósito (CA-6)
- `spec116Logica.test.js`: «Activo 3 de 5 días…» → «Activo 3 días desde tu primer registro»; «Entrenaste 2 de 4 días…» → «Entrenaste 2 días desde tu primer registro» (CA-4).
- `spec116UI.test.js`: Inicio con historial corto → «Activo 3 días desde tu primer registro» (CA-4); Entrenos con 4 días de historial ya no muestra `linea-ventana-entrenos` (CA-5).
- `spec116App.test.js`: tres búsquedas de «Activo 1 de 7 días…» → «Activo 1 día desde tu primer registro» (CA-4). No estaba en la lista del plan.
- `spec136InicioTextos.test.js`: «Activo 2 de 2 días…» → «Activo 2 días…» y «Activo 1 de 4 días…» → «Activo 1 día…» (CA-4).
- `spec150Constancia.test.js`: «2 de 2 días activos» → «2 días activos» (CA-3).
- `spec182PulidoRonda2.test.js`: «Activo 3 de 5 días…» → «Activo 3 días…» (CA-4).
- `spec156CifrasVivas.test.js`: cifra de la tarjeta con 4 días de historial «3 de 4» / «2 de 4 días activos» → «3 días activos» / «2 días activos» (CA-3). No estaba en la lista del plan.
- `siguienteAccion.test.js`: sin cambios (sus casos no traen `diasQuedanSemana`).

## Notas para la revisión
- `TarjetaConstancia` no se tocó (plan, paso 2). Al pasar de 1 a 2 días activos con la ventana corta, `ContadorAnimado` arranca en 1 con el sufijo nuevo, así que durante la animación (300 ms) se ve «1 días activos». Antes pasaba «1 de N» → «2 de N» sin ese efecto. Solo con un día activo previo; no se corrige sin plan.
