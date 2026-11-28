# Tareas — Spec 075
- [x] T1 Háptico ligero al pulsar y preferencia «Vibraciones» (RF-1, CA-1)
- [x] T2 `ContadorAnimado` y `Metrica animar` en Inicio y Nutrición (RF-2, CA-2)
- [x] T3 `ConfirmacionGuardado` en comida y peso (RF-3, CA-3)
- [x] T4 Pulso de la barra al cumplir (RF-4, CA-4)
- [x] T5 Gate y emulador (100 %, 130 % y sin animaciones) (CA-5)
- [x] T6 Revisión de código (Opus)

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): CAMBIOS_REQUERIDOS con 1 BLOQUEANTE (el contador no es comprobable en Jest), resuelto en el plan. Revisión de código (Opus): CODIGO_RECHAZADO (faltaban pruebas en el emulador; el háptico sonaba al empezar a desplazar) → arreglado → CODIGO_APROBADO.
- «Vibraciones» apaga todos los hápticos de la app. El háptico ligero suena con el toque confirmado (`onPress`), no al empezar a presionar.
- Capturas: Inicio al 100 % y al 130 %; Nutrición con el contador arrancando en 0; «Comida guardada» con las animaciones del sistema desactivadas. Gate en verde (1366 tests).
