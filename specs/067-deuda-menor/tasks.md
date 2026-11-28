# Tareas — Spec 067
- [x] T1 Token `hitSlop.textoCompacto` (RF-1, CA-1)
- [x] T2 Test web de la clave (RF-2, CA-2)
- [x] T3 Test de textos del análisis por foto (RF-3, CA-3)
- [x] T4 `npm run gate` (CA-4)
- [x] T5 Revisión de código (Opus)
- [x] T6 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan: CAMBIOS_REQUERIDOS sin BLOQUEANTE; los cambios quedaron aplicados en el plan. Revisión de código (Opus): CODIGO_APROBADO.
- Sin cambios visibles ni de conducta, así que no hace falta probar en el emulador. Gate en verde (1220 tests) y ningún snapshot cambia.
- Aprendizaje: en RNTL 14, `await fireEvent.press` espera la promesa del manejador. Para ver un estado intermedio, se guarda la promesa, se espera un tick, se comprueba, se resuelve el mock y al final se hace `await` de la promesa. Así no hay `act` solapados.
