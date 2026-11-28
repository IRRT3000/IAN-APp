# Tareas — Spec 035
- [x] T1 KeyboardAvoidingView en LiveModeModal y SesionEstudioModal
- [x] T2 Test (CA-1)
- [x] T3 `npm run gate` (CA-2)
- [x] T4 Revisión de código
- [x] T5 Emulador (CA-3)
- [x] T6 Memoria y commit

## Resultado (2026-11-28)
- `npm run gate`: 56 suites, 843 tests en verde.
- Revisión de código: `CODIGO_RECHAZADO` porque en pantalla dividida `altoPantalla − screenY` sumaba la ventana de abajo y aplastaba el modal. Arreglado: solo se usa si supera a `height` en 64 dp o menos (la barra de navegación); además tests con `Dimensions` fijado y valores exactos, arranque con `Keyboard.metrics()` y eventos «Will» en iOS para Estudio. Re-revisión: `CODIGO_APROBADO`.
- Pendiente: probar en un iPhone real el `KeyboardAvoidingView` con `padding` junto a la barra inferior. Revisión del plan: `CAMBIOS_REQUERIDOS` sin bloqueante (test medible y montar `SesionEstudioModal`), incorporado.
- Emulador: en Live Mode la barra «Listo / Ocultar teclado» queda encima del teclado y al pulsarla se cierra (`mInputShown=false`); con una cuenta de descanso activa, la franja y la barra se ven sobre el teclado; en el formulario de estudio también, con el campo de apuntes visible. Sin teclado, Live Mode se ve igual. Sesión descartada y formulario cerrado sin guardar.
- Nota: Fast Refresh no vuelve a montar los oyentes del teclado; para ver cambios en este hook hay que cerrar y abrir Expo Go.
