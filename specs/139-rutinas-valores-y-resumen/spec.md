# Spec 139 — Rutinas con valores reales y resumen al terminar

Origen: ideas 4 y 5 de Carla (testers del 30/11/2026).

## Problema
- En una rutina normal (no la del plan «Empiezo de cero») las filas de cada ejercicio salen vacías: el peso de la
  última vez y las repeticiones objetivo solo aparecen como texto gris de ejemplo. Hay que escribirlo todo.
- Al terminar la rutina, Live Mode se cierra sin más. No hay un cierre con el tiempo, el volumen y los récords.

## Qué cambia
1. **Filas rellenas.** Al abrir un ejercicio de cualquier rutina, cada fila trae como valor real las repeticiones
   objetivo de la rutina y, si el ejercicio lleva peso, el peso de la última vez (fila a fila; si hubo menos series,
   el de la última). Es lo mismo que ya hace el plan. Las filas que rellenó la app llevan la marca de «rellenada»
   de la Spec 134: si al guardar quedan al final sin tocar ni marcar como hechas, se pregunta «¿Guardar la serie N?».
2. **«Subir a X kg».** El aviso del plan para subir de peso (doble progresión) también sale en las rutinas normales,
   porque con las filas rellenas ya no aparecen «Repetir la última vez» ni «Usar objetivo».
3. **Resumen de la rutina.** Al guardar el último ejercicio, Entrenos muestra arriba una tarjeta «Rutina terminada»:
   nombre de la rutina, tiempo total, ejercicios hechos, series, volumen y los récords del día. Lleva dentro el botón
   de IA «Analizar mi sesión» (el mismo de la Spec 115). Se cierra con «Cerrar» y se queda guardada hasta entonces
   (también si cambias de pestaña o cierras la app), pero solo el mismo día.

## Fuera de alcance
- No cambia el plan «Empiezo de cero» ni el registro de un ejercicio suelto.
- Saltar el último ejercicio cierra sin resumen (como hoy no cuenta la sesión del plan).

## Criterios de aceptación
- **CA-1.** Rutina con «Press banca 3×10» y una sesión previa de 60, 60 y 57,5 kg: al abrir, las filas son
  60/10, 60/10 y 57,5/10 como valores reales (no marcadores).
- **CA-2.** Ejercicio con peso corporal o en segundos: las filas llevan solo las reps (o segundos), sin peso.
- **CA-3.** Sin sesión previa: las filas llevan las reps y el peso vacío.
- **CA-4.** Si tocas o marcas como hechas solo las dos primeras filas y pulsas Guardar, sale «¿Guardar la serie 3?»
  con «Guardar sin ella» y «Guardar 3 series».
- **CA-5.** «Saltar ejercicio» con las filas tal como las rellenó la app salta sin preguntar.
- **CA-6.** Con un objetivo de peso por doble progresión, sale «Subir a X kg» y al pulsarlo cambia el peso de las filas.
- **CA-7.** Al guardar el último ejercicio aparece «Rutina terminada» con nombre, minutos, ejercicios, series,
  volumen (misma cuenta que el resumen del día) y la lista de récords (o «Sin récords hoy»).
- **CA-8.** El tiempo cuenta desde que empezó la rutina, también si la app se cerró a mitad y se reanudó.
  Con más de 5 horas no se muestra el tiempo.
- **CA-9.** La tarjeta sigue al volver a Entrenos y tras reiniciar la app; «Cerrar» la quita; al día siguiente ya no sale.
- **CA-10.** Mientras se ve la tarjeta, «Analizar mi sesión» está dentro de ella y no se repite al final de la lista.
- **CA-11.** El lector de pantalla anuncia «Rutina terminada» con el resumen.
- **CA-13.** Ejercicio con peso sin historial: si escribes el peso en 2 de 3 filas y guardas, se guardan 2 series sin error.
- **CA-14.** En una superserie de 2 ejercicios × 3 rondas, el resumen dice 2 ejercicios.
- **CA-12.** Las pruebas existentes siguen pasando.
