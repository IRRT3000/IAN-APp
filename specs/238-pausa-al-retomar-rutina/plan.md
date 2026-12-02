# Plan 238
1. `src/services/storage.js`, `cargarSesionActivaDraft`: tras `sanearRutinaEnCurso`, calcular `pausa = Date.now() - Number(parsed.actualizadoEn)`. Si `rc?.iniciadaEn` es número y `pausa > 15 min`, devolver `rutina: { ...rc, iniciadaEn: rc.iniciadaEn + pausa }` (copia nueva). No se acumula: cada guardado renueva `actualizadoEn`.
2. Test `__tests__/spec238a241.test.js` para CA-1 a CA-3 con `Date.now` simulado.

Revisión del plan: se exige `Number.isFinite` en `iniciadaEn` y en la pausa.
