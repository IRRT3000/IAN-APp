# Tareas Spec 259
- [x] Actividad baile y etiqueta de clase (`src/utils/cardio.js`; «zumba» sale de `clase`)
- [x] MET y kcalCardio
- [x] Tarjeta con kcal estimadas (subtítulo «Cardio · unas N kcal», con U+00A0, y `accessibilityLabel` «Cardio, unas N kilocalorías estimadas»)
- [x] Peso del perfil en EntrenamientosView (`pesoKgActual ?? pesoKgBase`; el rango 30–300 lo aplica `kcalCardio`)
- [x] Revisión a 320 px (build web + Playwright): chips en 4 filas sin recortes («Clase (spinning, aeróbicos)» 197 px), tarjeta sin desbordes, `scrollWidth` 320
- [x] Tests spec259
- [x] Regenerar snapshots afectados: ninguno cambió (los snapshots no renderizan una tarjeta de cardio con peso)

## Esperados actualizados
- `spec222a224.test.js`: etiqueta nueva de `clase` y «zumba» ya no busca `clase`.
- `spec225a228.test.js` y `spec230a233.test.js`: orden de actividades con `baile` antes de `clase`.

## Ajustes tras revisión de código
- [x] BLOQUEANTE: `EntrenamientosView` pasa `pesoKg` solo con `perfilCompleto(perfilUsuario)` (sin perfil completo no se usa el peso por defecto de 74 kg, regla Spec 093). Tests de la vista con y sin perfil completo en `spec259.test.js`.
