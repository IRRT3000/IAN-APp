# Tareas — Spec 054
- [x] T1 `datosCargados` y estado vacío sin destello (RF-1) + test (CA-1, CA-2)
- [x] T2 Textos de vacío con instrucción (RF-2)
- [x] T3 Contraste en tokens y deshabilitados (RF-3) + test (CA-3)
- [x] T4 Botón +/– del onboarding de 44 dp (RF-4) + test (CA-4)
- [x] T5 Espaciado y chips (RF-5)
- [x] T6 Ajustes a 130 % (RF-6)
- [x] T7 Snapshots (CA-5) y `npm run gate` (CA-6)
- [x] T8 Revisión de código (Opus)
- [x] T9 Emulador (CA-7)
- [x] T10 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO, sin BLOQUEANTE. Quedan como MENOR: en Nutrición, al conocerse la clave el botón principal sigue cambiando una vez (Manual → Foto); en días pasados y en Estudio el botón del vacío repite una acción visible; en web `hitSlop` de «Cambiar meta» puede no aplicarse; el hueco reservado de «Esta semana» no escala a 130 %.
- Emulador: capturas antes/después a 100 % y 130 % en `specs/037-rediseno-ui/capturas/fase16/`. A 130 % la tarjeta de ejercicio cabe en una fila (ejercicio de prueba el viernes 27, borrado), «Ian · Hombre» se lee entero en Configuración y los botones +/– del paso de nacimiento ocupan toda la columna (onboarding cerrado sin guardar; perfil intacto). Fuente en 1.0.
