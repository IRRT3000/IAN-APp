# Tareas — Spec 053
- [x] T1 Hook `useCelebracionMetaSemanal` + tests (CA-1)
- [x] T2 `FranjaMetaCumplida` y uso en Entrenos (RF-2) + test (CA-2)
- [x] T3 Icono en «Esta semana» (RF-3)
- [x] T4 `npm run gate` (CA-3)
- [x] T5 Revisión de código (Opus)
- [x] T6 Emulador (CA-4) y restaurar la meta
- [x] T7 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO, sin BLOQUEANTE. Se aplicó el MENOR de no marcar la semana si la vista ya se desmontó.
- MENOR pendiente: si se entra en Entrenos antes de que `App.js` termine de cargar los entrenos y la meta ya está cumplida, podría celebrar en falso una vez. Hoy no pasa (la app arranca en Inicio). Arreglo futuro: que `App.js` pase `entrenamientosCargados` y el hook no fije el punto de partida hasta entonces.
- Emulador: meta en 1 y un ejercicio de prueba hoy. Aparecen la franja y el icono en Inicio, y `dumpsys vibrator_manager` registra la vibración de éxito. Después se borró el ejercicio y la meta volvió a 3 (Inicio: 0 de 3).
- Resto en el emulador: la clave `@fitness_tracker_celebraciones_v1` queda con el lunes 2026-11-23, porque Expo Go no permite borrar AsyncStorage sin root. Es inocua: esta semana no se puede llegar a 3 días (quedan sábado y domingo) y el lunes que viene deja de coincidir.
- Capturas en `specs/037-rediseno-ui/capturas/fase15/`.
