# Spec 114: pequeños pedidos de los testers

Fuente: la sección «Lo que falta en la lista» de `/mnt/project-files/ixn-noche-2/opiniones-ideas.md`. ian aprobó estas ideas en el grill-me del 2026-11-29 a las 18:43 UTC.

Dos pedidos ya estaban hechos y no se repiten:
- **Confirmar al cambiar de objetivo.** Ya sale «Deshacer» (Specs 094 y 105, en `useAccionesCambioFisico.cambiarObjetivo`).
- **«Caminar» en el buscador.** Ya ofrece «Registrar como cardio» (Spec 105, RF-f3).

## Requisitos
- **RF-1. Meta de estudio propia** (estudiante). En Estudio, el usuario fija sus minutos diarios: de 5 a 720 y 60 por defecto. Es un dato nuevo, opcional y aparte (`@fitness_tracker_meta_estudio_v1`), que entra en el respaldo. Si no existe o no vale, se usan 60. La meta la usan el anillo de Estudio de Inicio (hoy es la constante `META_ESTUDIO_MIN` en `MenuBienvenida.jsx:48`), la cifra «de N min» y Siguiente acción si menciona estudio.
- **RF-2. Archivar materias** (estudiante). En «Gestionar materias», cada materia tiene «Archivar» y «Recuperar». Una materia archivada no sale en el selector de «Nueva sesión» ni en los filtros, pero sus sesiones siguen en el historial, las estadísticas y el respaldo. Si se edita una sesión vieja de una materia archivada, esa materia se muestra igual. Lo guardado solo gana un campo opcional `archivada: true`.
- **RF-3. Agua más rápida** (estudiante). En la tarjeta de agua de Nutrición y en la hoja «Registrar» de Inicio aparece «+500 ml» junto a «+250 ml», además de «Otra cantidad», que abre un campo numérico (de 50 a 2000 ml, con coma) para sumar una cantidad libre. Se respetan el tope diario de 10 L (Spec 111) y el «Deshacer».
- **RF-4. Ánimo y sueño en «Registrar».** La hoja suma la opción «Ánimo y sueño», que abre el registro de ánimo y sueño de Inicio (lo mismo que `TarjetaCheckin`).
- **RF-5. Cronómetro de estudio visible en Inicio.** Si hay un cronómetro de estudio en marcha o en pausa, Inicio muestra una franja con el tiempo y la materia, «Pausar» o «Seguir», y «Abrir Estudio». Usa el mismo estado de `useCronometroEstudio`.
- **RF-6. «¿Qué significa?»** (adulto mayor y principiante). Es una hoja de ayuda con términos cortos en lenguaje llano: serie, repeticiones, volumen, récord, 1RM estimado, kcal, proteína, carbohidratos y grasa, tendencia de peso, los colores del mapa (de 0 a 4) y el número rojo de la barra de pestañas. Se abre desde un botón «¿Qué significa?» en la leyenda del mapa, en Progreso del ejercicio y en Configuración. Cada término se lee bien con el lector de pantalla.
- **RF-7. Pasar el respaldo a otro teléfono** (adulto mayor). En la sección Respaldo, un desplegable «Cómo pasar tus datos a otro teléfono» explica los pasos: guardar el archivo, enviarlo (por correo, Drive o WhatsApp), abrir IXN en el teléfono nuevo y tocar «Restaurar».

## Criterios de aceptación
- **CA-1.** Con una meta de 30 min y 30 min estudiados, el anillo de Estudio de Inicio está completo y dice «30 de 30 min». Sin la clave de la meta, sigue con 60. Un valor inválido (0, 721 o un texto) no se guarda y muestra un error en el campo.
- **CA-2.** Una materia archivada no sale en el selector ni en los filtros, y sus sesiones sí salen en el historial y en las estadísticas. «Recuperar» la devuelve. El respaldo la guarda con `archivada` y la restaura igual.
- **CA-3.** «+500 ml» suma 500. «Otra cantidad» con «330» suma 330. Con «0», «2001» o «abc» aparece un error y no se suma nada. Cerca del tope se suma solo hasta 10 L, como hoy hace «+250 ml».
- **CA-4.** La hoja «Registrar» tiene «Ánimo y sueño» y, al tocarlo, se abre el registro de ánimo y sueño.
- **CA-5.** Con el cronómetro en marcha, Inicio muestra la franja con el tiempo, y «Pausar» la pausa (el mismo estado se ve en Estudio). Sin cronómetro, la franja no aparece.
- **CA-6.** «¿Qué significa?» abre la hoja desde los tres sitios. Tiene un título de diálogo, el foco va al título y Escape (o Atrás) la cierra.
- **CA-7.** El desplegable de Respaldo muestra los 4 pasos.
- **CA-8.** `npm run gate` pasa en verde. Además se comprueba en Chromium a 390 y a 320 px, y con «Más grande».
