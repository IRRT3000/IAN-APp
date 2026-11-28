# Tareas — Spec 062
- [x] T1 Storage y respaldo (RF-1, RF-2) + tests (CA-1, CA-2)
- [x] T2 `NotaEjercicio` en Live Mode (RF-3, RF-4) + test (CA-3)
- [x] T3 `npm run gate` (CA-4)
- [x] T4 Revisión de código (Opus)
- [x] T5 Emulador (CA-5) y limpieza
- [x] T6 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO. Se aceptan los desvíos: la ayuda va como placeholder y al guardar vacío se oye «Nota borrada». Se aplicó el MENOR 1: si falla la lectura al guardar, la escritura no borra las notas de otros ejercicios. Tiene test. Quedan otros MENOR menores, inocuos (ver la revisión).
- Emulador: se añadió «Manos a la altura del pecho» a Flexiones, se descartó la sesión y, al volver a abrir el ejercicio, la nota seguía ahí. Se comprobó a 100 % y 130 %. Después la nota se borró dejando el texto vacío. La sesión se descartó y la letra vuelve a 1.0. Capturas en `specs/037-rediseno-ui/capturas/fase24/`.
