# Spec 174 — Un primario por pantalla y sin MAYÚSCULAS escritas a mano

Origen: testers del 2 dic 2026 (D1, D2) y el pendiente de la Spec 161 («~89 textos en MAYÚSCULAS a mano»). Aprobada por diseño y marketing.

## Criterios de aceptación
- **CA-1:** los títulos y etiquetas escritos en MAYÚSCULAS dentro de `src/components` pasan a frase normal («EVOLUCIÓN DEL PESO» → «Evolución del peso»), salvo siglas (IXN, IA, IMC, RPE, PDF, CSV) y unidades (kg, cm, kcal, g en minúscula). Son 107 textos en 37 archivos. Lo guardado no cambia (los niveles de experiencia «Principiante/Intermedio/Avanzado» solo se muestran).
- **CA-2:** un primario claro: en Físico «Anotar peso» es el botón principal y Cámara/Galería pasan a secundarios; el «Guardar sesión» de Estudio usa el salvia (antes blanco cálido); los interruptores activos de Ajustes usan el salvia. Los botones crema del modo en vivo no se tocan (decide Ian).
- **CA-3:** «Volumen» de la hoja de sesión pasa a «Kilos movidos» (jerga que señaló Sofía; la palabra choca además con el objetivo «Volumen»).
- **CA-4:** tests y snapshots actualizados; suite en verde.
