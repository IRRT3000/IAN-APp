# Spec 180 · Pantallas apretadas

Origen: ronda 2 de testers (2026-12-02), decidido con diseño y marketing. Hallazgos R2, F3, F4 y F5.

## Problema
- R2 y F4: en Estudio, a 360×640 con «Más grande», la cabecera fija (semana, aviso de día pasado, meta, materias) y la barra de dos botones dejan unos 75 px para la lista. En un día pasado las sesiones quedan tapadas.
- F5: al terminar una rutina, la tarjeta «Rutina terminada» sale debajo de las métricas y no se ve sin hacer scroll.
- F3: en Live Mode, un ejercicio corporal de un plan en casa enseña la columna «Peso (kg)» con «Mi peso», que confunde a quien entrena sin pesas.

## Criterios
- CA-1 (R2, F4): en Estudio, el aviso de día pasado y la fila «Meta diaria» van dentro de la lista y se desplazan con ella. La semana y los filtros de materia siguen fijos.
- CA-2 (F5): en Entrenos, la tarjeta «Rutina terminada» es lo primero de la lista, antes de «Hoy toca…» y de las métricas del día.
- CA-3 (F3): en Live Mode, si el ejercicio es corporal y viene de un plan (`plan: true`), no se ven ni el encabezado «Peso (kg)» ni el campo de peso. Las series se guardan con peso 0.
- CA-4: la columna de peso sigue en los corporales fuera de un plan (lastre), en los ejercicios con pesas dentro de un plan y cuando alguna serie es asistida (ahí se anota la ayuda).

## Fuera de alcance
Cronómetro para ejercicios en segundos e imágenes de «Cómo se hace» (F3, más adelante).
