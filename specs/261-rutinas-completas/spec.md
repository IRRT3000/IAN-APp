# Spec 261: rutinas con repeticiones y peso, y lo de la última vez primero

## Por qué
Ronda de testers del 2026-12-02 (Andrés, Mariana):
- En una rutina guardada solo se cambia el número de series: no se pueden fijar repeticiones ni peso objetivo.
- En Live Mode con la rutina precargada, tocar «Serie hecha» sin cambiar nada guarda las repeticiones de la plantilla (12) y no las de la última vez (10); eso dio un «¡Nuevo récord!» falso con el mismo peso.
- Tras terminar una rutina y editar o borrar una serie, la tarjeta «Rutina terminada» sigue con las cifras viejas (19 series y 5977,5 kg cuando ya eran 18 y 5772,5).
- Con dos récords en la misma sesión, el aviso solo festeja uno.

## Qué cambia
- El editor de rutinas permite, por ejercicio, repeticiones objetivo (1 a 100) y peso objetivo en kg (opcional, con coma), además de las series.
- En Live Mode con una rutina normal, cada fila se prepara con lo de la última vez (peso y repeticiones) y, si no hay última vez, con el objetivo de la rutina. El plan «Empiezo de cero» no cambia.
- La tarjeta «Rutina terminada» recalcula series y volumen con los registros actuales de esa sesión.
- El aviso de récord nombra todos los ejercicios con récord de la sesión.

## Criterios de aceptación
- CA-1: el ítem de rutina admite `repeticiones` (entero 1–100 o null) y `pesoKg` (número > 0 y ≤ 500 con hasta 2 decimales, o null); el saneado de rutinas los valida y los conserva al guardar, editar, respaldar y restaurar.
- CA-2: `EditorRutina` muestra por ejercicio campos «Reps» y «Peso (kg)» con nombre accesible propio («Repeticiones de Press banca», «Peso de Press banca»); `textoSeriesRutina` dice «3 series · 10 reps · 60 kg» cuando hay peso.
- CA-3: en Live Mode con rutina normal, una fila con «última vez» toma sus repeticiones y su peso; sin «última vez», las repeticiones y el peso del ítem. En peso corporal o en segundos, sin peso como hoy. Con `plan: true`, igual que hoy.
- CA-4: el resumen guardado de la rutina terminada guarda los `ids` de sus registros; la tarjeta calcula series y volumen con los registros que siguen existiendo (un resumen antiguo sin `ids` muestra sus cifras guardadas).
- CA-5: con dos o más récords en la sesión, el aviso dice «¡Nuevos récords! A y B» (o «A, B y C»); con uno, el texto actual.
- CA-6: los tests existentes siguen en verde.
