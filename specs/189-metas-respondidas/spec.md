# Spec 189: el alta no pierde la actividad ni los días al recargar

Origen: ronda 4 (Andrés, bug B1). Andrés eligió «Sedentaria» en el paso 7 y recargó en el paso 8. El perfil se quedó con «Ligera» y 3 días, que son los valores por defecto guardados en el paso 6 (Spec 105). «Terminar mis metas» (Spec 187) le volvió a preguntar con «Ligera» ya marcada. Los valores por defecto se mantienen porque la meta provisional los necesita.

## Criterios
- CA-1: en un alta nueva, al pulsar Continuar en el paso de actividad se guarda en el perfil la actividad elegida. Al pulsarlo en el de días, se guardan los días. El perfil también guarda qué respuestas dio el usuario (`metasRespondidas`, una lista cerrada con `nivelActividad` y `diasEntrenoSemana`).
- CA-2: con `metasPendientes`, «Terminar mis metas» muestra marcadas solo las respuestas dadas. Las que no se dieron salen sin marcar y hay que elegir para seguir.
- CA-3: al guardar las metas, `metasRespondidas` queda vacía. Con un perfil sin `metasPendientes`, «Recalcular mis metas» y la edición no cambian.
- CA-4: `cargarPerfilUsuario` sanea `metasRespondidas` a esa lista cerrada (vacía si falta o no es válida). `guardarPerfilCompletoUsuario` la conserva si no viene.
