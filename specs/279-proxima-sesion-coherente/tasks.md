# Tareas Spec 279

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `progresionSugerida.js`: `faltante` con la serie de la sesión, `repetirComoLaUltima` y `previas` (CA-1, CA-3, CA-4)
- [x] `progresionSugerida.js`: textos de `repetir` y `serieCorta`, `textoPrevias` y `objetivoDesdeProgresion` con `previas` (CA-2, CA-4, CA-5)
- [x] `progresionPendiente.js`: guardar `[...previas, ...series]` (CA-4)
- [x] `TarjetaProximaSesion.jsx`: línea de `previas` y objetivo con pocas sesiones (CA-5, CA-6)
- [x] `progresionIA.js`: `porque` en contexto, firma y prompt; `TEXTO_TIPO.repetir` (CA-7, CA-8)
- [x] `__tests__/spec279.test.js`
- [x] Actualizar los tests que fijan los textos y las series viejas (lista del plan) y anotar aquí cada cambio
- [x] Mismas suites otra vez y eslint sobre lo tocado
- [ ] Revisión del código y commit

## Tests actualizados a propósito (CA-9)
- `spec271.test.js:56`: la decisión trae también `previas` (CA-4). No estaba en la lista del plan; es consecuencia directa del CA-4.
- `spec271.test.js:127`: las series de `repetir` por serie corta son las de la última vez tal cual (80 × 8, 8, 6), no 80 × 8 × 3 (CA-3). `serie: 3` sin cambio.
- `spec271.test.js:298`: rutina de 4 × 10 con 3 series hechas da `{ faltanSeries: true, hechas: 3, objetivo: 4 }` en vez de `serie: 4` (CA-1). No estaba en la lista del plan.
- `spec271.test.js:330-331`: título «Repite 80 kg × 8, 8, 6» y porqué «La última vez la serie 3 se quedó en 6 de 8 repeticiones.».
- `spec271.test.js:414-415`: es el caso de la rutina de 4 × 8 con 3 series (no el de 8, 8, 6 que decía el plan): título «Repite 80 kg × 8, 8, 8, 8» y porqué «La última vez hiciste 3 de 4 series.».
- `spec272.test.js:134`: el contexto de la IA trae también `porque` (CA-7). No estaba en la lista del plan.
- `spec273.test.js:284-289`: con pocos datos, título «Próxima vez: 80 × 9 · 80 × 9 · 80 × 9 kg» y porqué del CA-6; siguen las comprobaciones de botón y «datos raros».

## Notas
- Sin código muerto ajeno detectado al planificar.
- `textoPrevias` arma la lista fuera de la plantilla: con `previas.map((s) => …)` dentro, la guarda de `mensajesHonestos` (CA-4, «(s)» en textos) daba un falso positivo.
- Suites corridas en verde: `spec271`, `spec272`, `spec273*`, `spec275*`, `objetivoSerie`, `progresoEjercicio*`, `spec279`, `spec112LenguajeClaro*`, `mensajesHonestos` y las que importan los módulos tocados (`heatmapV2`, `notaEnProgreso`, `spec114PequenosPedidos`, `spec124IA`, `spec124Modal`, `spec151Records`, `spec260`, `spec268`, `spec278`). eslint limpio en lo tocado. Falta `npm run gate` completo.
