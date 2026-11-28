# Tareas — Spec 066
- [x] T1 Servicio de la meta de agua + tests (CA-1)
- [x] T2 Selector en `TarjetaAgua` (RF-2, RF-3) + test (CA-2)
- [x] T3 `npm run gate` (CA-3)
- [x] T4 Revisión de código (Opus)
- [x] T5 Emulador (CA-4) y restaurar la meta
- [x] T6 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO. MENOR pendientes:
  - `HIT_SLOP_META` se importa desde `TarjetaMotivacion`; conviene moverlo a tokens o a `base/`.
  - Si falla la lectura de preferencias, el guardado reescribe el objeto. Es el mismo patrón que ya tiene `sonidos.js`.
- Emulador: se eligió la meta de 3 L y se vio «0 ml de 3 L» a 100 % y 130 % (la cabecera cabe). Después se volvió a 2 L, como estaba, con la letra en 1.0. Capturas en `specs/037-rediseno-ui/capturas/fase27/`.
