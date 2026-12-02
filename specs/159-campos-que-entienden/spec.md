# Spec 159 — Campos que entienden lo que escribes (ley de Postel)

Origen: opinión del equipo de diseño sobre los principios de UX pendientes (`marketing/diseno/principios-pendientes.md`, 1 dic 2026), aprobada por Ian para planear.

## Problema
Los campos de peso y reps filtran caracteres al teclear (`utils/entradaNumerica.js`, Spec 138). Si alguien pega o dicta «72.5kg», el filtro puede dejar «725». Tampoco se acepta «10 reps», «72,5 kg» o fechas como «1/12/26», y la búsqueda de comida no entiende «2 huevos».

## Criterios de aceptación
- **CA-1:** Peso (serie, corporal, alta): «72.5kg», «72,5 kg», « 72 », «72.5 KG» se convierten a 72,5 y se muestran «72,5»; nunca «725». Lo que no se pueda leer deja el campo como estaba y avisa con el error existente.
- **CA-2:** Reps: «10 reps», «10 repeticiones», «x10» → 10. Segundos (Spec 126): «40 s», «40seg» → 40.
- **CA-3:** (retirado en la revisión: no hay campos de fecha tecleada).
- **CA-4:** Comida (solo en «Buscar plato»; la comida manual queda fuera de alcance): «2 huevos», «huevos x2», «½ taza arroz», «200 g pollo» separan cantidad y nombre y aplican la porción con `escalarPlato`; si no hay cantidad, como hoy.
- **CA-5:** Tests de cada forma aceptada y de las que deben rechazarse (texto sin número, valores fuera de los topes de la Spec 092).
