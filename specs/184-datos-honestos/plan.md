# Plan · Spec 184

1. `EntrenamientosView` (métricas sin pesas): «Cardio» solo si `minutosCardio > 0`.
2. `NutricionView` (fila de macros): `conCheck` solo para proteína cumplida, en la celda y en la barra.
3. `GraficaPeso`: `maxWidth` y `alignSelf` en `barra`; `posicionFecha` centrada si `anchoColumna >= anchoFecha`.
4. Tests: spec142SinPesas (Cardio y sin 0), datosSeguros (grasa al 97 %), graficaPesoUI (ancho máximo).
