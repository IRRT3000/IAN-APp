# Spec 181 · Alta sin pérdidas

Origen: ronda 2 de testers (2026-12-02), hallazgo R4, aprobado por diseño y marketing.

## Problema
Si alguien cierra la app a mitad del alta (pasos Nombre a Objetivo), al volver empieza en la Bienvenida con todo vacío. Un principiante que se distrae en el paso 4 o 5 tiene que escribirlo todo otra vez, y muchos no lo harán.

## Criterios
- CA-1: en el alta nueva (no en «Editar perfil» ni en «Recalcular metas»), cada cambio de los pasos Nombre a Objetivo se guarda como borrador en el teléfono (clave `@fitness_tracker_borrador_alta_v1`), con una espera corta para no escribir en cada letra.
- CA-2: al volver a abrir el alta nueva con un borrador, los campos salen rellenos con lo que había, y «Empezar» lleva al paso donde se quedó (no al primero). El botón dice «Seguir donde lo dejé».
- CA-3: el borrador se borra al pasar Objetivo (el perfil ya quedó guardado). «Borrar todos los datos» también lo quita (va con el prefijo de la app).
- CA-4: un borrador roto o de otra forma se ignora sin errores y el alta empieza como siempre.
- CA-5: si se eligió «No entreno», al volver sigue elegido.

## Fuera de alcance
- Cerrar en las preguntas de metas (paso 7 en adelante): el perfil ya está guardado y las metas se pueden rehacer desde Configuración con «Recalcular metas». Se revisa más adelante.
