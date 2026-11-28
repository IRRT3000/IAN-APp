# Tareas — Spec 031
- [x] T1 `normalizarSeriesYAgregados` + `actualizarEntrenamiento` + tests (CA-1)
- [x] T2 `preferenciaDescanso.js` + tests (CA-5)
- [x] T3 `useTemporizadorDescanso` + tests (CA-4)
- [x] T4 `FranjaDescanso` y fila de duración en Live Mode (RF-4, RF-5)
- [x] T5 Modo edición en Live Mode (RF-2)
- [x] T6 Botón Editar y guardado en `EntrenamientosView` (RF-1, RF-3); etiquetas de métricas (RF-6)
- [x] T7 Tests de UI (CA-2, CA-3, CA-6)
- [x] T8 `npm run gate` (CA-7)
- [x] T9 Revisión de código (Opus)
- [x] T9b Emulador (CA-8)
- [x] T10 `MEMORY.md` / `TROUBLESHOOTING.md`

## Resultado (2026-11-28)
- Tests de UI en `__tests__/editarEjercicioUI.test.js` (CA-2, CA-3, CA-6). `npm run gate`: 47 suites, 735 tests en verde.
- Revisión de código: `CODIGO_APROBADO`. Arreglados: el intervalo no termina la cuenta en segundo plano ni con el fin vencido (sin aviso tardío), la elección del usuario gana a la carga de la preferencia, si falla el guardado el último cambio va al borrador, `accessibilityRole="timer"` en la franja, y el test usa un mock de `mostrarAlerta` y busca el día por estado.
- Emulador (medium_phone, Expo Go, Metro 8082): la franja quedaba tapada por la barra inferior absoluta (INC-017); ahora va dentro de la barra. Cuenta 1:30, al terminar suena (`exito`) y vibra (184 ms) y se cierra. Editar cambió 60 → 70 kg y la tarjeta pasó a PESO MÁX 70 kg y VOLUMEN 1300 kg. Con letra al 130 %, las cuatro etiquetas caben en una línea (`adjustsFontSizeToFit`, porque «PESO MÁX» se truncaba). Datos de prueba borrados y letra devuelta a 1.0.
- Pendiente: con el teclado abierto, la barra «Ocultar teclado» (y con ella la franja) queda detrás del teclado en Android. Viene de antes de esta spec; se cierra el teclado con la tecla de confirmar.
