# Tareas — Spec 033
- [x] T1 `rachas.js` + tests (CA-1)
- [x] T2 `estadisticasEstudio.js` + tests (CA-2)
- [x] T3 `EstadisticasEstudioCard.jsx` + montaje en `EstudioView` (RF-3)
- [x] T4 Test de UI (CA-3)
- [x] T5 `npm run gate` (CA-4)
- [x] T6 Revisión de código
- [x] T7 Emulador (CA-5)
- [x] T8 `MEMORY.md`

## Resultado (2026-11-28)
- `npm run gate`: 52 suites, 791 tests en verde; ningún snapshot cambió.
- Revisión del plan (sonnet): `CAMBIOS_REQUERIDOS` con un BLOQUEANTE (media, mejor semana y duración larga sin definir). Resuelto y re-revisado: `PLAN_APROBADO`.
- Revisión de código: `CODIGO_APROBADO`. Arreglados los importantes (el detalle «8 sem: …» se cambió por «lun a dom»; los nombres de materia pasan a 2 líneas) y los menores (última fecha alineada hacia dentro; el mismo predicado `sesionValida` para la racha). No se tocó el valor por defecto `= []` de `EstudioView` (App.js siempre pasa la prop).
- Emulador (Expo Go, Metro 8082): se crearon dos materias y dos sesiones de prueba (60 y 30 min). La tarjeta mostró 1 h 30 min esta semana, racha de 1 día, media de 11 min, la barra de esta semana y las dos materias; el árbol de accesibilidad leyó las etiquetas exactas. Con letra al 130 % no se truncó nada. Al borrar las sesiones la tarjeta desaparece. Sesiones y materias de prueba borradas y letra devuelta a 1.0.
- De paso: «0 sesiónes» en Gestión de Materias pasa a «0 sesiones» / «1 sesión».
- Visto otra vez: con el teclado abierto, la barra «Ocultar teclado» del formulario de sesión también queda detrás del teclado (pendiente previo, ver Spec 031).
