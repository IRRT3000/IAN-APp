# Tareas — Spec 047
- [x] T1 `soloPeso` en `clonarCambioFisico` + test (CA-1)
- [x] T2 `ModalAnotarPeso` + lógica pura
- [x] T3 `guardarPesoRapido`, botón y modal en la vista (RF-1 a RF-3)
- [x] T4 Tarjeta simple y comparación (RF-5)
- [x] T5 Tests de UI (CA-2, CA-3) y snapshots (CA-4)
- [x] T6 `npm run gate`
- [x] T7 Revisión de código (Opus)
- [x] T8 Emulador (CA-5) y limpieza de datos de prueba
- [x] T9 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `PLAN_APROBADO` (Sonnet) con notas aplicadas (anterior por `id`, datos del perfil en el registro, guardia de doble toque).
- `npm run gate`: 68 suites, 996 tests en verde. Snapshots de `caracterizacionCambioFisico` regenerados solo por el botón «Anotar peso» (diff revisado: solo líneas añadidas).
- Revisión de código (Opus): primero `CODIGO_RECHAZADO` por un BLOQUEANTE (la rama `soloPeso` leía `mostrandoAviso` antes de declararlo: en web lanzaba `ReferenceError`) y un IMPORTANTE (guardado y refresco en el mismo `try`). Arreglados, con test del aviso de borrado; re-revisión `CODIGO_APROBADO`.
- Emulador: «Anotar peso» abre la hoja sobre el teclado, guarda 74,5 kg y aparece en la lista y en la gráfica; a 130 % también. Capturas en `specs/037-rediseno-ui/capturas/fase10/`. Limpieza: se anotó 74,0 kg (el peso original) y se borraron los dos registros de prueba; el perfil queda en 74,0 kg. Letra devuelta a 1.0.
- Los momentos del día son los de los chequeos con fotos (spec corregida).
