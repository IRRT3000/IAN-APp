# Tareas — Spec 090
- [x] Motor: áreas `animo` y `sueno` con corte en el primer registro (`waterGlassEngine.js`).
- [x] Resumen anual y App leen los check-ins; `guardarCheckin` avisa del cambio sin alterar su resultado.
- [x] `hayActividad`, `useRecordatorios`, `hoyHayActividad`, días activos del mapa (B2) y consejo diario sin días solo check-in (B1).
- [x] Inicio: 6 anillos (3 por fila), tocar Ánimo o Sueño desplaza y abre la tarjeta; racha «N días seguidos registrando».
- [x] Resumen del día con filas de ánimo y sueño; texto del mapa con 6 áreas; textos en `utils/textosCheckin.js`.
- [x] Tests: `areasAnimoSueno.test.js`, casos en `inicioConectado`, `useRecordatorios`, `heatmapV2` y `mapaCalorCompleto`.
- [x] `npm run gate` en verde (1730+ tests, snapshots sin cambios).
- [x] Revisión de código: CODIGO_APROBADO; menores aplicados (singular «1 hora», JSDoc, tests de B2, orden del aviso y CA-5 con el anillo de Ánimo).
- Pendiente: el desplazamiento `scrollTo` no tiene test; cada toque de sueño recalcula el resumen (igual que el agua).
