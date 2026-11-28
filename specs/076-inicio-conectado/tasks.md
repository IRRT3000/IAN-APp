# Tareas — Spec 076
- [x] T1 `react-native-svg` con `npx expo install` (15.16.0) y render en Jest
- [x] T2 `siguienteAccion` + tests (RF-2, CA-1)
- [x] T3 `AnilloProgreso` y `AnillosDelDia` (RF-1, RF-5, CA-4)
- [x] T4 `TarjetaSiguienteAccion` con «+ 250 ml» y su error (CA-3)
- [x] T5 Inicio nuevo y `proteinasHoy` (RF-3, RF-4, CA-2)
- [x] T6 Gate y emulador a 360 dp al 100 % y al 130 % (CA-5)
- [x] T7 Revisión de código (Opus)

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): CAMBIOS_REQUERIDOS con 1 BLOQUEANTE (el error al sumar agua), resuelto en el plan. Revisión de código (Opus): CODIGO_APROBADO con 2 MAYOR (faltaban las capturas a 360 dp; la de 100 % estaba desfasada) y MENOR. Se repitieron las capturas a 360 dp; los anillos pasan a 2×2 desde el 125 % en pantallas estrechas; ya no se pinta un punto en los anillos vacíos; la tarjeta espera a que cargue la meta semanal.
- Pendiente menor: la regla del entreno no tiene en cuenta los días de descanso; la tarjeta no se recalcula sola al dar las 12:00 o las 15:00; el candado del «+ 250 ml» es por estado (el botón se deshabilita).
- `expo-doctor` solo avisa de parches de Expo que ya existían (58.0.26 → 58.1.0), no de `react-native-svg`. El export web compila (lo comprobó la revisión).
