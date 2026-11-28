# Spec 071: El momento del día se elige al guardar

> Redactada por Claude Code el 2026-11-28, después de que el dueño probó la app en su celular.

## 1. Problema
En Nutrición, antes de hacer la foto hay que elegir «Desayuno / Comida / Cena / Snack» con unos chips que están encima de los botones. Es un paso más antes de lo importante (la foto), y es fácil olvidarlo: si no se cambia, todo se guarda como «Desayuno», que es el valor fijo de inicio. Además, el modal de la foto muestra ese momento como etiqueta («DESAYUNO») desde el principio, aunque todavía no se haya decidido nada.

## 2. Requerimientos Funcionales
- **RF-1. Sin chips antes de la foto.** Se quita la fila de chips de Nutrición. Los botones «Manual», «Foto» y «Galería» y la lista de «Recientes» quedan igual.
- **RF-2. Sugerencia por la hora.** Nueva función pura `momentoPorHora(fecha)`:
  - de 05:00 a 10:59: Desayuno;
  - de 11:00 a 12:59: Snack;
  - de 13:00 a 16:59: Comida;
  - de 17:00 a 18:59: Snack;
  - de 19:00 a 04:59: Cena.

  Usa la hora local del dispositivo.
- **RF-3. Selector común «Momento del día».** Un componente `nutricion/SelectorMomento` con los 4 chips (radiogroup, `aria-checked`, objetivos táctiles de 44 pt o más). Arranca con la sugerencia y se puede cambiar.
- **RF-4. Foto.** En el modal de análisis:
  - la cabecera ya no muestra la etiqueta del momento;
  - en la pantalla de revisión (después del análisis), encima de «Guardar», aparece «MOMENTO DEL DÍA» con el selector;
  - la comida se guarda con el momento elegido ahí.
- **RF-5. Manual.** El formulario ya tiene su selector en la misma pantalla de guardar. Al crear una comida nueva, arranca con la sugerencia por hora en lugar de «Desayuno». Al editar una comida, se conserva su momento.
- **RF-6. Recientes.** Al tocar un plato reciente, en lugar de la alerta «¿Añadir X como Desayuno?» se abre una hoja pequeña con:
  - el nombre y las kcal;
  - el selector (con la sugerencia);
  - «Añadir» y «Cancelar».

  Así funciona igual en Android, iOS y la web (la alerta nativa de Android no admite más de 3 botones). En un día pasado, la hoja lo dice («el 26 nov»).
- **RF-7. Prompt.** Como el análisis ahora ocurre antes de elegir el momento, al prompt se le pasa la sugerencia por hora.
- **RF-8. Copiar del día anterior.** Sin cambios: cada comida conserva su momento.
- **RF-9. Jerga.** De paso, el título de la nota de la IA en la revisión pasa de «EVALUACIÓN BIOMÉTRICA IA» a «CÓMO ENCAJA CON TU OBJETIVO» (sin jerga, como pide la Spec 060).

## 3. Fuera de alcance
- Cambiar el momento de comidas ya guardadas fuera del editor (ya existe en el editor manual).

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `momentoPorHora` en los bordes: 04:59, 05:00, 10:59, 11:00, 12:59, 13:00, 16:59, 17:00, 18:59, 19:00 y 23:30.
- **CA-2:** Nutrición ya no tiene el radiogroup «Tipo de comida» antes de los botones.
- **CA-3:** Foto: con la hora simulada a las 20:00, tras analizar, la revisión muestra «MOMENTO DEL DÍA» con «Cena» marcado. Si se elige «Snack» y se guarda, `guardarComida` recibe `tipo: 'Snack'`. La cabecera no muestra la etiqueta del momento.
- **CA-4:** Manual: una comida nueva a las 08:00 arranca en «Desayuno» y a las 14:00 en «Comida». Al editar una «Cena», se queda en «Cena».
- **CA-5:** Recientes: tocar un plato abre la hoja con la sugerencia; cambiar a «Comida» y pulsar «Añadir» guarda `tipo: 'Comida'`; «Cancelar» no guarda nada.
- **CA-6:** `npm run gate` en verde; los snapshots que cambien se justifican; se prueba en el emulador (Recientes y Manual, que no necesitan clave de Gemini).
