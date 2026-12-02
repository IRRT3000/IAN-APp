# Spec 244: salir del alta no borra lo escrito

Ronda 13 (Gaby) y decisión de Ian: «Saltar» en los pasos del alta parecía saltar la pregunta, pero cerraba el alta y perdía el nombre. Las preguntas de metas ya tienen su «Saltar esta pregunta» y no cambian.

## Criterios
- CA-1: en los pasos que no son de metas, el enlace de la cabecera dice «Más tarde», con el nombre accesible «Terminar el alta más tarde».
- CA-2: al pulsarlo no se borra el borrador del alta. Al volver con «Completar perfil» aparece «Seguir donde lo dejé».
- CA-3: el nombre escrito se guarda en el perfil (`marcarOnboardingSaltado(nombre)`) si el perfil aún no tiene nombre, así Inicio saluda por el nombre.
