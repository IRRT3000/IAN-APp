# Tareas Spec 261
- [x] pesoKg y repeticiones en el ítem de rutina (`utils/rutinas.js`: `esPesoRutina`, `esEjercicioRutinaValido`, `copiarEjercicioRutina` → `copiarPaso`/`sanearRutinaEnCurso`; `expandirSuperseries` lo conserva). `services/rutinas.js` y `respaldo.js` no cambian: ya pasan por ese saneado (test de ida y vuelta).
- [x] Editor de rutinas con Reps y Peso (texto crudo, `numeroEstricto`, error junto al campo y Guardar deshabilitado). Revisado a 320 px en la web: dos campos de 127 × 44 px, sin scroll horizontal.
- [x] Live Mode: última vez primero
- [x] Tarjeta de rutina terminada con cifras actuales (`idsRegistrosRutina`, `cifrasResumenRutina`, `ids` en `sanearResumenRutina`)
- [x] Aviso con varios récords (`textoNuevosRecords`)
- [x] Tests spec261
- [x] Regenerar snapshots afectados: ninguno. La 261 no cambia ningún snapshot; los que fallan hoy (`caracterizacionOnboarding`, `caracterizacionCambioFisico`) son de la Spec 262, en curso a la vez.

## Notas
- Desviación: el editor limita las reps a 1–100 (CA-1), pero el saneado sigue aceptando hasta `REPS_MAX` (200) para no tirar rutinas ya guardadas (una rutina inválida se descarta entera).
- Los ids del resumen salen de `empezadaEn` (no de `iniciadaEn`, que una pausa larga desplaza); un borrador viejo sin `empezadaEn` guarda el resumen sin `ids` y muestra sus cifras.
- En un ítem `segundos` el editor no muestra Reps ni Peso (sus repeticiones son segundos).
- Tests viejos actualizados por el cambio de CA-3 (reps de la última vez): `spec139Rutinas` (3) y `rutinaLiveMode` (1).
