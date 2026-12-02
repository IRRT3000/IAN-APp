# Tareas — Spec 168
- [x] 1. `App.js`: `abrirAjustes` (`useCallback(() => abrirConfiguracion())`) como `onAbrirAjustes` en Entrenos, Nutrición, Físico y Estudio; Inicio sin `grande` (la prop `grande` de `EncabezadoPantalla` quedó sin uso y se quitó).
- [x] 2. Engranaje «Abrir configuración» en la esquina de las 4 vistas (solo si llega la función).
- [x] 3. Acciones movidas: Entrenos, chip «Catálogo» debajo de «Rutinas / Registrar cardio»; Nutrición, «Meta» en las dos ramas de la tarjeta de Calorías; Estudio, pastilla «Materias» al final de la fila; Físico, «Editar» / «Completar» en «Tu perfil».
- [x] 4. Físico sin tira: lista de todas las fechas (desc., estable dentro del día) con un ítem `{ tipo: 'fecha' }` por fecha; «N chequeos»; vacío único «Sin chequeos todavía…»; fuera `diasConFoto`, `registrosDelDia`, el banner de día pasado y su «Anotar peso del …».
- [x] 4b. `ModalAnotarPeso`: «Hoy / Ayer / Otro día» (14 días anteriores; al entrar en «Otro día» queda anteayer); la fecha llega a `onGuardar` y de ahí a `guardarPesoRapido` y `saltoPesoCorporal`.
- [x] 5. Tests: `fisicoV2`, `pesoDiaPasado`, `estudioLigero`, `numerosFiables`, `spec131ArreglosTester`, caracterización de Físico (se retiró el caso «día pasado»); nuevo `spec168Encabezado.test.js`.
- [ ] 6. Revisión visual a 390 y 320 px de las 5 pestañas (pendiente: no hecha por el implementador).

## Código que queda sin efecto (anotado, no borrado)
- `renderCabeceraLista.js`: el `esHoy ? (…captura…) : null` ya siempre es verdadero; no se desanidó para no reindentar ~130 líneas.
- `useEstadoCambioFisico.js`: `fechaSeleccionada` sigue con `useFechaSeleccionadaDeHoy` y su setter ya no tiene quien lo llame (queda siempre en hoy).
- Revisión de código: quitado `esHoy` (siempre verdadero) y `setFechaSeleccionada` del contexto de Físico, que este cambio dejó sin uso.
