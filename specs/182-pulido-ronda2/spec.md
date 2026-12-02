# Spec 182 · Pulido de la ronda 2

Origen: ronda 2 de testers (2026-12-02). dis-director eligió 6 fricciones; f («Paso 4 de 12») se descarta porque la Spec 172 quitó el total a propósito (cambiaba 11 → 12 → 10 según las respuestas).

## Criterios
- CA-1 (a): en «Rutina terminada», si la persona no tiene entrenos de días anteriores y no hay récords, se lee «Primera sesión hecha» en lugar de «Sin récords hoy» (también en el anuncio y tras reiniciar la app).
- CA-2 (b): los pasos de «Cómo se hace» no usan masculino genérico («te resulte cómodo», «De pie o en una silla»).
- CA-3 (h): el interruptor encendido usa el color del lienzo para el botón también en la web (no el verde azulado por defecto de RN-web).
- CA-4 (e): las pestañas no muestran números de registros de hoy, ni en el dibujo ni en el nombre accesible. Se quita la entrada del glosario que los explicaba.
- CA-5 (i): «Tu constancia» en Inicio muestra una sola cifra («5 de 14 días activos», o «1 día activo» con un solo día); se quita la línea «N días activos en 8 semanas» (el mapa ya lo enseña y el lector la sigue oyendo); si no hubo nada en 14 días pero sí en 8 semanas, esa es la cifra.
- CA-6 (k): la ventana corta dice «desde tu primer registro» en lugar de «desde que empezaste».

## Aplazado
d (conteo de «Revisión semanal», spec de bug propia), c (calculadora en Live Mode), g y l (anchos a 320 px), j (ejercicio repetido en el día).
