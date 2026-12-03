# Tareas de la Spec 284
- [x] 1. Helpers `cifraDias`, `textoCantidadDias`, `verboFaltar` en `plural.js`
- [x] 2. Caminata = 0,5 en `resumenSemanaEntrenos` (`medio`)
- [x] 3. `textoSemana` con medios
- [x] 4. `lineaMetaSemanal`
- [x] 5. `TarjetaMotivacion`
- [x] 6. `siguienteAccion` (y revisar `explicacionSemana`: no usa `diasEntrenados`, sin cambios)
- [x] 7. Progresión: CA-6 y CA-7 (con épsilon en la comparación del 95 %)
- [x] 8. `spec284.test.js` y ajustes
- [x] 9. Gate (342 suites, 5340 pruebas, 0 errores de lint)

## Pruebas existentes ajustadas
- `__tests__/spec275.test.js` («con 4 sesiones de banca, el objetivo de la regla de la 271»): las sesiones eran 60, 65, 67,5 y 70 kg. Con el CA-6, 67,5 → 70 (96 %) ya cuenta como «2 últimas completadas» y sale `subirPeso`. La prueba quiere comprobar el objetivo de `subirReps` por última completada, así que la penúltima pasa a 65 kg (y la anterior a 62,5 kg), por debajo del 95 % de 70 kg. El resto de la prueba no cambia.

## Pendiente (de la revisión del código, fuera de alcance)
- Peso corporal o tiempo con 2 sesiones completas: si hiciste más que el objetivo de la rutina, aún pide objetivo + 1 en todas las series (mismo fallo que el CA-7, en `progresionSugerida.js` ≈258).
- El 95 % se mide contra la última sesión: 100 → 90 (descarga) → 92,5 completa propone subir.
