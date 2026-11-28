# Tareas — Spec 050
- [x] T1 Constantes de escena y sustitución de números mágicos
- [x] T2 Partir el paso de identidad en nombre, sexo y nacimiento (RF-1)
- [x] T3 Progreso de 6 pasos y cabecera (RF-2)
- [x] T4 «Saltar por ahora» (RF-3, RF-4)
- [x] T5 Tests (CA-1 a CA-3) y snapshots
- [x] T6 `npm run gate` (CA-4)
- [x] T7 Revisión de código (Opus)
- [x] T8 Emulador y web (CA-5)
- [x] T9 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` (Sonnet) con un BLOQUEANTE (pulso de edad e IMC ligados a escenas antiguas); corregido en el plan y re-revisión `PLAN_APROBADO`.
- Implementación: `implementador`.
- `npm run gate`: 70 suites, 1015 tests en verde. Snapshots de escena regenerados a propósito; el del perfil guardado es idéntico al anterior.
- Revisión de código (Opus): `CODIGO_APROBADO`. Aplicados después: anuncio «Paso N de 6» al cambiar de paso y el mensaje de edad coherente con la regla (10–100 años).
- Emulador: modo edición recorrido en sus 6 pasos y cerrado sin guardar; capturas en `specs/037-rediseno-ui/capturas/fase12/` (1.0 y 130 %). Web: alta con «Saltar por ahora» → Inicio muestra «Completar perfil» (Spec 049). Datos del navegador borrados.
- Menor aceptado: con «Saltar» en la cabecera el contador queda unos píxeles fuera del centro a 130 %.
