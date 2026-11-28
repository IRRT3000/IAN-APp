# Tareas — Spec 073
- [x] T1 `resolverMetaAgua` y meta de agua `null` = automática (RF-1, RF-6, CA-1, CA-2)
- [x] T2 Agua dentro de la meta diaria en Nutrición (RF-2, CA-3)
- [x] T3 Agua en el editor «Meta diaria» (RF-3, CA-4)
- [x] T4 Agua en «Hoy» de Inicio, 2×2 (RF-4, CA-5)
- [x] T5 Recalcular guarda el agua automática o propia (RF-5, CA-6)
- [x] T6 `npm run gate` y emulador al 100 % y 130 % (CA-7)
- [x] T7 Revisión de código (Opus)
- [x] T8 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): CAMBIOS_REQUERIDOS con 1 BLOQUEANTE (cambiar solo el agua congelaba la meta automática de calorías), aplicado en el plan y con test. Revisión de código (Opus): CODIGO_APROBADO con 6 MENOR; se corrigieron la meta de agua que llega después de abrir el editor (con test), la nota «propia/automática» y el `catch` de `useAguaHoy`.
- Compatibilidad: quien pasó por la 069 o por «Recalcular» antes de esta spec guardó un valor de agua, que ahora cuenta como propio; con «Usar meta automática» vuelve a seguir al perfil (solo afecta a datos de prueba de esta rama).
- Emulador: Inicio en 2×2 con «Agua 0 ml / 3 L» al 100 % y al 130 %; Nutrición con calorías, macros y agua en un mismo bloque. Gate en verde (1326 tests).
