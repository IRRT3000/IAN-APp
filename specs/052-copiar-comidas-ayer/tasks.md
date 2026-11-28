# Tareas — Spec 052
- [x] T1 `normalizarComidaNueva` + `guardarVariasComidas` + test (CA-2)
- [x] T2 `comidasDelDiaAnterior` + test (CA-1)
- [x] T3 Botón, confirmación y guardado en Nutrición (RF-2, RF-3) + test (CA-3)
- [x] T4 `npm run gate` (CA-4)
- [x] T5 Revisión de código (Opus)
- [x] T6 Emulador (CA-5) y limpieza
- [x] T7 `MEMORY.md`

## Cierre
- Revisión de código (Opus): CODIGO_APROBADO; desvíos aceptados (gramática «de ayer a hoy» / «del … al …», macros con un decimal, lista vacía sin escritura). MENOR no aplicado: dos alertas por toques muy rápidos podrían duplicar el día (la alerta modal lo hace improbable).
- Emulador: 2 comidas de prueba el miércoles 25 copiadas al jueves 26 en el mismo orden; el botón desaparece tras copiar. A 130 % el texto se cortaba y perdía el número: el texto visible pasa a «del jueves 26» y la etiqueta accesible conserva la fecha completa. Datos de prueba borrados y fuente en 1.0. Capturas en `specs/037-rediseno-ui/capturas/fase14/`.
