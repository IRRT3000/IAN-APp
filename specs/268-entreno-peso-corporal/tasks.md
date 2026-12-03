# Tareas Spec 268
- [x] Editor de rutinas: campo «Segundos» para ejercicios de tiempo, guardado con `segundos: true` y sin peso (CA-1)
- [x] `textoSeriesRutina`: «3 series · 30 s» y test de `spec125Plan` actualizado (CA-2)
- [x] Ver progreso: «Peso corporal × 10» en Sesiones (CA-3)
- [x] Ver progreso sin peso: sin pestañas 1RM, Peso máx y Volumen, sin «1RM …» por fila ni nota del 1RM (CA-4)
- [x] `recordsResumenRutina` y la tarjeta «Rutina terminada» con récords actuales (CA-5)
- [x] `firmaSeries` en el análisis de sesión, aviso de desactualizado y nota nueva (CA-6)
- [x] «Explicar mi progreso» con la última sesión y regla de consejo con cifras (CA-7)
- [x] Tests `__tests__/spec268.test.js` (16) y ajustes de tests existentes (CA-8)
- [ ] Revisión visual en la web a 320 px (editor con «Segundos» y progreso de dominadas): pendiente, no se pudo hacer en este entorno (sin navegador)
- [ ] `npm run gate` una vez al final (lo corre la sesión principal)

## Hecho
- Archivos: `EditorRutina.jsx`, `utils/rutinas.js`, `TarjetaResumenRutina.jsx`, `utils/analisisSesion.js`, `services/analisisSesion.js`, `TarjetaAnalisisSesion.jsx`, `ModalProgresoEjercicio.jsx`, `ExplicacionProgreso.jsx`, `services/explicacionProgreso.js`, `utils/explicacionProgreso.js`.
- Tests existentes cambiados: `spec125Plan.test.js:82` («3 series · 40 s», CA-2); `spec112LenguajeClaroUI.test.js:159` (sin «1RM —» y con «Peso corporal × 12», CA-4); `progresoEjercicioUI.test.js` («sin peso elige una métrica»: ya no hay pestaña «1RM estimado» que pulsar, ahora comprueba que no está, CA-4); `spec124IA.test.js:86` (el contexto enviado lleva `ultimaSesion`, CA-7). `spec260.test.js` no necesitó cambios.
- Snapshots: ninguno cambió (los de `caracterizacion*` son de Físico y Onboarding).

## Desviaciones
- §5: `firmaSeriesSesion` lee las series con `seriesCompletasDeRegistro` (que usa `seriesDetalle` y, en registros antiguos sin él, los campos sueltos) en lugar de leer `seriesDetalle` directamente, para que un registro antiguo también tenga firma. Mismos campos: peso, repeticiones, tipo, asistida y segundos.
- §6: la regla 1 del prompt de «Explicar mi progreso» pasa de «Usa solo los puntos de arriba» a «Usa solo los datos de arriba», para que la IA pueda usar la línea «ÚLTIMA SESIÓN» sin contradecir la regla (CA-7: consejo con cifras sacadas de esos datos).
- §1: el campo «Segundos» de `EditorRutina` reutiliza `repsTexto` y `errorReps` (como dice el plan); `leerCampos` devuelve `pesoKg: null` y `errorPeso: null` para los ejercicios de tiempo.
