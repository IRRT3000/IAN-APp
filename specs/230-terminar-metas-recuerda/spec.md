# Spec 230: «Terminar mis metas» recuerda lo contestado
Origen: ronda 11 (Paola). Si se interrumpe «Terminar mis metas» (Spec 187), al volver todo sale sin responder y hay que contestar otra vez. El guardado al seguir de la Spec 189 solo corre en un alta nueva.
## Criterios
- CA-1: en modo metas con `metasPendientes`, seguir desde «Actividad» o «Días» guarda la respuesta y añade su clave a `metasRespondidas` (unión con lo que ya había, sin borrar nada).
- CA-2: al abrir otra vez «Terminar mis metas», las respuestas guardadas salen ya marcadas (lógica `sinResponder` de la 189) y basta con «Continuar». No se salta de paso (así no se rompe el flujo sin entreno ni el ritmo por defecto).
- CA-3: «Recalcular» (modo metas sin `metasPendientes`) no guarda al seguir.
