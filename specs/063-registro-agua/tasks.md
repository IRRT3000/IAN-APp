# Tareas — Spec 063
- [x] T1 Storage y respaldo (RF-1, RF-2) + tests (CA-1, CA-2)
- [x] T2 `TarjetaAgua` en Nutrición (RF-3, RF-4) + test (CA-3)
- [x] T3 `npm run gate` (CA-4)
- [x] T4 Revisión de código (Opus)
- [x] T5 Emulador (CA-5) y limpieza
- [x] T6 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO, sin BLOQUEANTE. Se aceptan los tres desvíos declarados. Quedan dos MENOR: algunos tests esperan una cifra que ya estaba en pantalla, y un JSON dañado se sustituye al guardar, que es coherente con la regla de que los datos dañados cuentan como `{}`.
- Emulador: hoy se añadieron dos vasos (500 ml) y se quitó uno (250 ml). Se comprobó a 100 % y 130 %. Después se dejó en 0 ml, así que no queda ningún dato. Letra en 1.0. Capturas en `specs/037-rediseno-ui/capturas/fase25/`.
