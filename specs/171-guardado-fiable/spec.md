# Spec 171 — Guardado y datos fiables

Origen: testers del 2 dic 2026 (Nico B1 y B2, Diego B3 y B5). Aprobada por diseño y marketing (`/mnt/project-files/ixn-testers-2026-12-02/decision-*.md`).

## Problema
- B1: un doble toque en «Terminar y guardar ejercicio» podía guardar el ejercicio dos veces (el candado se soltaba al terminar el primer guardado). Lo que Nico vio en el navegador (reps en 0) resultó ser un efecto de su script: escribía en un campo sin foco y se perdía la primera tecla. Con toques normales se guarda bien; queda anotado.
- B2: el borrador de la sesión en vivo se escribe 350 ms después de teclear; si la app se cierra o la pestaña se recarga antes, se pierde lo último.
- B3: Inicio decía «X lleva 3 sesiones sin mejorar» justo después de subir de 68 a 72 kg, porque compara con el mejor de hace semanas.
- B5: una comida con 30 g de proteína y sin calorías se guardaba con «0 kcal».

## Criterios de aceptación
- **CA-1:** un segundo toque en «Terminar y guardar ejercicio» dentro de 400 ms del guardado anterior no guarda otra vez ni muestra error (misma guarda de la Spec 131).
- **CA-2:** si la app pasa al fondo o la pestaña se oculta (también al recargar) con un autoguardado pendiente, el borrador se escribe en ese momento. Descartar o guardar el ejercicio deja el temporizador anulado para que no reviva un borrador viejo.
- **CA-3:** no hay aviso de estancamiento si la última sesión supera a la anterior.
- **CA-4:** en «Comida a mano», sin calorías pero con macros, se guarda `4·P + 4·C + 9·G` kcal y el formulario lo dice: «Se guardará con N kcal, calculadas con los macros.». Sin macros sigue el aviso de la Spec 102.
- **CA-5:** tests nuevos y ajustados en verde; el resto de la suite sin cambios.

Fuera: reps «-5»/«1.5» se dejan escribir a propósito (Spec 138) y la validación al guardar avisa; «abc» en macros ya marca error y desactiva Guardar.
