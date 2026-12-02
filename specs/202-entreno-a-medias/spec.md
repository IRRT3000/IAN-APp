# Spec 202: Inicio avisa del entreno a medias

Origen: ronda 6 (Renata). Tras recargar a mitad del entreno, Inicio no decía nada; el entreno solo reaparecía al entrar en Entrenos.

## Criterios
- CA-1: si hay un borrador de Live Mode con ejercicio (`cargarSesionActivaDraft`), la Siguiente acción de Inicio es «Sigue tu entreno: <nombre de la rutina>, ejercicio N de M.» si el borrador trae rutina coherente (índice dentro de la lista y el ejercicio de ese índice igual al del borrador, con `normalizarNombre`, la misma regla con la que Entrenos la reanuda), o «Sigue tu entreno: <ejercicio>.» si no. El botón dice «Seguir» (icono `play`) y abre Entrenos, que reanuda el Live Mode como ya hace.
- CA-2: va por delante de todo salvo «Completa tu perfil» y «Terminar mis metas». No depende de las áreas activas.
- CA-3: sin borrador (o mientras se lee) Inicio no cambia.
