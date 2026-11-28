# Tareas — Spec 058
- [x] T1 Textos de Configuración (RF-1, RF-3)
- [x] T2 Mensajes de error (RF-2)
- [x] T3 Tests (CA-1, CA-2) y `npm run gate` (CA-3)
- [x] T4 Revisión de código (Opus)
- [x] T5 Emulador (CA-4)
- [x] T6 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión de código (Opus): CODIGO_APROBADO. Se aplicaron los MENOR: confirmación de borrado según la plataforma, línea en blanco suelta y textos web anotados en el plan. Queda MENOR: no hay test de la rama web (`Platform.OS` simulado).
- Emulador a 100 % y 130 %: textos nuevos sin cortes. Web (`localhost:8082`): «ALMACENAMIENTO LOCAL», «EN ESTE NAVEGADOR» y «se guarda solo en este navegador». Se usó «Saltar por ahora» (no guarda nada) y luego se limpió `localStorage`. Capturas en `specs/037-rediseno-ui/capturas/fase20/`.
