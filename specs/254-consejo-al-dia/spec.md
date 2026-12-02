# Spec 254: el consejo del día sigue lo que pasa y no se repite

## Por qué
Ronda de testers del 2026-12-02 (Lupita, Mariana, Andrés). El consejo se pide una vez al abrir la app y se queda viejo: a las 21:30, con todo anotado, seguía diciendo «empieza a registrar hoy». Repite el mismo tema varios días, el primer día habla de «retomar» un hábito, cuenta los días anteriores a instalar la app («2 de 7 días»), nunca menciona el sueño ni el ánimo, habla de estudio aunque el área esté apagada y pide «tu primer vaso de 500 ml» cuando el botón suma 250 ml.

## Qué cambia
- El día se parte en tres franjas (mañana hasta las 12, tarde hasta las 18, noche). Al abrir Inicio en una franja nueva se pide un consejo nuevo con los datos de ese momento: como mucho tres al día.
- El consejo sabe cuántos días lleva la persona usando la app (como mucho 7) y, si es su primer día, no habla de retomar.
- Se envían el sueño y el ánimo (de hoy y la media de la semana) cuando esas áreas están activas, y solo se habla de las áreas activas.
- Se recuerdan los últimos cinco consejos y se pide no repetir su tema.
- El botón de agua suma 250 ml y el consejo no pide otra cantidad.

## Criterios de aceptación
- CA-1: `franjaDelDia(hora)` da `manana` (<12), `tarde` (<18) o `noche`. La caché guarda `fecha` y `franja`; un consejo guardado solo se reutiliza con la misma fecha y franja. Una caché antigua sin franja no se reutiliza.
- CA-2: con la misma fecha y otra franja, `obtenerConsejoDelDia` pide uno nuevo; los fallos se recuerdan por fecha y franja. El hook vuelve a pedir cuando cambia la franja.
- CA-3: el contexto trae `diasUso` (días previos a hoy desde el primer registro del resumen, de 0 a 7); el prompt dice «X de N días» con N = `diasUso`, y con `diasUso` 0 incluye la regla de primer día sin «retomar».
- CA-4: con las áreas `sueno`/`animo` activas, el contexto y el prompt llevan sueño y ánimo de hoy y la media de la semana; con un área apagada (incluida `estudio`), su línea no aparece y el prompt dice que hable solo de las áreas activas.
- CA-5: la caché guarda hasta 5 consejos recientes (`area` y `titulo`) a lo largo de los días; el prompt los lista y pide otro tema.
- CA-6: el prompt dice que el botón de agua suma 250 ml.
- CA-7: los tests existentes siguen en verde (adaptando los del consejo a la caché nueva solo donde la forma cambia).
