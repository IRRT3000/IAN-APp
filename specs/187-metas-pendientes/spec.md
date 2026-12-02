# Spec 187: un alta a medias invita a terminar las metas

Origen: ronda 3 de testers (Camila, queja 1 / B1). El perfil se guarda como completo al pasar el paso 6 (Spec 105, a propósito). Si la app se cierra en el paso 7 o después, la persona llega a Inicio con actividad, días, ritmo, proteína y grasa por defecto, sin enterarse y sin nada que la invite a terminarlo.

## Criterios
- CA-1: al guardar el perfil base de un alta nueva (paso 6), el perfil queda con `metasPendientes: true`. Al guardar las metas (resumen del alta o «Recalcular mis metas»), queda en `false`. Editar el perfil no lo cambia.
- CA-2: `cargarPerfilUsuario` devuelve `metasPendientes` como booleano (`true` solo si se guardó `true`); los perfiles antiguos dan `false`.
- CA-3: en Inicio, con `metasPendientes` y el perfil completo, la Siguiente acción dice «Te faltan unas preguntas para afinar tu meta.» con el botón «Terminar mis metas», que abre «Recalcular mis metas». Va justo después de «Completa tu perfil» y antes que las demás sugerencias.
- CA-4: sin la marca, Siguiente acción no cambia.

Nota: el texto no da un número fijo de preguntas porque el ritmo no se pregunta en todos los objetivos.
