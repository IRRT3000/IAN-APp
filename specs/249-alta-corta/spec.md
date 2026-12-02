# Spec 249: alta corta de 5 pasos

Decisión de Ian (2026-12-02), tras la ronda 13: el alta tenía 11 o 12 pasos, con preguntas que una principiante no sabe contestar (proteína en g/kg, % de grasa, «desde cuándo entrenas»).

## Criterios
- CA-1: un alta nueva (`modo` completo, sin edición) tiene solo 5 pasos: Nombre, Sexo, Nacimiento, Medidas y Objetivo. Al pasar Objetivo se guarda el perfil y sale la celebración.
- CA-2: el perfil del alta corta guarda `fechaInicioEntreno` = hoy, la actividad y los días por defecto, y `metasPendientes: true`. Así Inicio muestra «Terminar mis metas» (Spec 187).
- CA-3: «Terminar mis metas» (modo metas con `metasPendientes`) empieza por «¿Desde cuándo entrenas?» (con «Empecé hoy» y «No entreno») y sigue con las preguntas de metas de siempre. Al seguir desde ese paso se guarda `fechaInicioEntreno`. «No entreno» no guarda nada nuevo: el perfil ya tiene hoy desde el alta corta.
- CA-4: «Recalcular mis metas» (sin `metasPendientes`) y la edición del perfil no cambian (la edición sigue con 6 pasos).
- CA-5: un borrador del alta guardado en «Desde cuándo entrenas» se reanuda en Objetivo.
- CA-6: la bienvenida dice «Menos de 1 minuto para empezar.»
