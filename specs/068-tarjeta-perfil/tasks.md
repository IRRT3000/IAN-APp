# Tareas — Spec 068
- [x] T1 `utils/textosPerfil.js` + tests (RF-1, CA-1)
- [x] T2 `FilaMetricas` con `columnas={2}` + tests (RF-2, RF-5, CA-3)
- [x] T3 Tarjeta en `renderCabeceraLista` y estilo del pie (RF-1, RF-3, RF-4, CA-2)
- [x] T4 Snapshot y `npm run gate` (CA-5)
- [x] T5 Emulador al 100 % y 130 % (CA-4)
- [x] T6 Revisión de código (Opus)
- [x] T7 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`); diseño de `subagente-ui`. Revisión del plan (Sonnet): CAMBIOS_REQUERIDOS sin BLOQUEANTE, aplicados en el plan. Revisión de código (Opus): CODIGO_APROBADO con 4 MENOR; se corrigieron la etiqueta de Edad en la spec y la lectura de un peso sin dato.
- Emulador (1080 px) al 100 % y al 130 %: 2×2 sin cortes (`capturas/`). Gate en verde; solo cambia el snapshot de Físico.
- El engranaje redondo que tapaba «Cuerpo» es el botón de herramientas de Expo Go (se ve también en el emulador, arriba a la izquierda y arrastrable); no existe en la app.
- Aprendizaje: en Jest, `useWindowDimensions` lee `Dimensions.get('window')` (el mock trae 750 dp y escala 2); para probar tamaños se espía `Dimensions.get`, no `useWindowDimensions`.
