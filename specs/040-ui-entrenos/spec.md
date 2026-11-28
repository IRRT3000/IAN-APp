# Spec 040: Rediseño, fase 3 — Entrenos y Live Mode (incluye cerrar la Spec 036)

> Redactada por Claude Code el 2026-11-28. Tercera fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Entrenos» y «Live Mode». Esta fase también termina la Spec 036 (repetir la última sesión), que quedó como WIP en el commit 6f84aa8 con la lógica y la tarjeta hechas.

## 1. Problema
Entrenos no tiene título (empieza con la tira pegada a la barra de estado), muestra fechas ISO («Sesión del 2026-11-27»), plurales con paréntesis («0 ejercicio(s)»), el conversor de libras en la cabecera y tarjetas con cuatro cajas de métricas. En Live Mode el usuario no ve lo que hizo la vez anterior.

## 2. Requerimientos Funcionales
- **RF-1 (Encabezado).** `EncabezadoPantalla` «Entrenos» con la fecha legible del día seleccionado como subtítulo y la acción `search` con etiqueta «Buscar en catálogo de ejercicios» (abre el catálogo con el buscador). Debajo, la tira semanal.
- **RF-2 (Día pasado).** `BannerHistorial` con la fecha y «Volver a hoy» (vuelve a la fecha de hoy) en lugar del banner de solo lectura. Las tarjetas de días pasados siguen sin «Editar» ni borrar.
- **RF-3 (Resumen del día).** `Tarjeta` con `FilaMetricas`: Ejercicios, Series (suma de series) y Volumen (kg, suma de `volumenTotal`; «0» si no hay). Si es hoy, debajo la línea de motivación con el mismo texto y etiqueta accesible de la Spec 034 («Semana 1/3 · Racha 1 día»).
- **RF-4 (Acción principal).** Solo hoy: `Boton` primario grande «Empezar ejercicio» (icono `plus`, etiqueta accesible «Iniciar nuevo ejercicio»), que abre el catálogo.
- **RF-5 (Lista).** `EncabezadoSeccion` «Hoy» o «{día legible}» con el contador en texto correcto («1 ejercicio», «3 ejercicios»). Cada registro es una tarjeta v2:
  - Nombre en `headline`, grupo e implemento en una línea `caption` («Pecho · Barra»), insignia «Récord» en blanco si aplica.
  - Una línea de resumen en `callout`: «3 series · máx 80 kg · 1300 kg» (el volumen solo si existe).
  - Fila de acciones con «Ver progreso», «Editar» (solo hoy) y la cápsula de borrar (solo hoy), con las mismas etiquetas y la acción accesible «Borrar» de antes.
  - El desglose de series sigue plegable, con chips v2.
- **RF-6 (Conversor).** El botón «Lbs ⟷ Kg» sale de la lista; sigue en la cabecera de Live Mode.
- **RF-7 (Vacío).** `EstadoVacio` con icono `activity`: «Aún no hay ejercicios hoy.» o «Sin entrenos este día.», sin botón (la acción principal ya está arriba).
- **RF-8 (Live Mode v2).** Mismo comportamiento, estilos v2: cabecera compacta con fondo canvas, nombre del ejercicio en `title2`, campos de peso y reps con números grandes tabulares (`metricM`), radios y colores de tokens.
- **RF-9 (Repetir última sesión, Spec 036 RF-2 a RF-4).** `EntrenamientosView` calcula `ultimaSesion` con `ultimaSesionEjercicio` (null en edición) y Live Mode muestra `TarjetaUltimaSesion` cuando la tabla está sin tocar; «Repetir» carga las series, guarda el borrador al momento, vibra y anuncia «Series de la última vez cargadas».
- **RF-10 (Valores anteriores en gris).** En modo normal, el `placeholder` de peso y reps de la fila N es el valor de la serie N de la última sesión (si existe), en `textMuted`. No cambia el valor real ni la validación.

## 3. Fuera de alcance
Deshacer al borrar (sigue el borrado con pulsación larga de 1 s), registrar días pasados.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI de la lista: título «Entrenos» (header), resumen con «Ejercicios: 2», «Series: 5» y «Volumen: 1300 kg», contador «2 ejercicios», línea de motivación, botón «Iniciar nuevo ejercicio», y no aparecen «ejercicio(s)» ni «Lbs ⟷ Kg».
- **CA-2:** Día pasado: banner «Viendo el …» con «Volver a hoy» que devuelve a hoy; encabezado de sección con la fecha legible (no ISO).
- **CA-3 (Spec 036 CA-2 a CA-4):** con `ultimaSesion` y la tabla vacía se ve la tarjeta; «Repetir» llena los campos, llama a `guardarSesionActivaDraft` con esas series y la tarjeta desaparece; un rerender con `draftInicial` nuevo no reinicia la tabla; la tarjeta no sale en edición ni con un borrador con datos ni sin `ultimaSesion`; el resumen con más de 5 series muestra «+N» y la etiqueta del botón dice el número real.
- **CA-4:** RF-10: el placeholder de la fila 1 es el peso y las reps de la serie 1 anterior.
- **CA-5:** Siguen en verde `editarEjercicioUI`, `motivacionUI`, `progresoEjercicioUI` y `tecladoModales` (solo se actualiza la consulta de la fecha ISO, que cambia a propósito).
- **CA-6:** `npm run gate` en verde.
- **CA-7:** Emulador con un ejercicio de prueba: lista, Live Mode con la tarjeta «La última vez», «Repetir» y guardar; capturas a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase3/`. Los registros de prueba se borran al final.
