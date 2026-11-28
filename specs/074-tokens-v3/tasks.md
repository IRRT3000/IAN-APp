# Tareas — Spec 074
- [x] T1 Tokens v3 «Grafito y salvia» y bloque `dato` (RF-1 a RF-5)
- [x] T2 Botón principal y CTAs a mano en salvia; pestaña activa en salvia (RF-2, RF-3)
- [x] T3 Barras con su tono de dato y «Meta cumplida» con check (CA-3)
- [x] T4 Grupos musculares en tonos apagados desde tokens (RF-5b)
- [x] T5 Tests de contraste, tokens y colores de barras; snapshots (solo hex) (CA-1, CA-2, CA-5)
- [x] T6 Emulador al 100 % y 130 % (CA-4)
- [x] T7 Revisión de código (Opus)

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): PLAN_APROBADO con notas (pestaña activa, barra cumplida, pulsado del primario, 4,5:1 para los tonos de dato), aplicadas. Revisión de código (Opus): CODIGO_RECHAZADO (faltaban las capturas de Configuración; la barra de calorías no cambiaba al cumplir; quedaban CTAs en blanco; el color de Pierna era igual al acento) → arreglado → CODIGO_APROBADO.
- Capturas en `capturas/`: Inicio, Entrenos, Nutrición, Físico, Estudio y Configuración, al 100 % y al 130 %. Coinciden con la vista previa de la paleta 1 (`specs/072-ui-premium/capturas/paleta-1.png`): grafito cálido, un solo acento salvia en la acción principal y en la pestaña activa, y la barra de proteína en arena.
- Pendiente menor: los CTAs hechos a mano usan texto negro (#000, 9,76:1) en vez de `onAccent` y no tienen estado pulsado; los comentarios de `catalogoEjercicios.js` siguen nombrando los hex antiguos.
- Gate en verde (1342 tests). Snapshots de Físico y onboarding: solo cambian los hex.
