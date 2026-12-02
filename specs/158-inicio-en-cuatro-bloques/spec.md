# Spec 158 — Inicio en 4 bloques (ley de Miller)

Origen: opinión del equipo de diseño sobre los principios de UX pendientes (`marketing/diseno/principios-pendientes.md`, 1 dic 2026), aprobada por Ian para planear.

## Problema
Inicio (`MenuBienvenida.jsx` ~485-605) apila hasta 10 bloques: anillos, Tu constancia, Siguiente acción, botón «Resumen del día», Bienvenido de vuelta (`TarjetaRegreso`), Semana pasada, Check-in, Consejo del día, Motivación y Descubrimientos. Es mucho para leer de un vistazo y el final de la lista puede quedar bajo la barra fija «Registrar».

## Criterios de aceptación
- **CA-1:** Inicio muestra como máximo 4 bloques principales, en este orden: 1) anillos (los 6, decisión de Ian), 2) Tu constancia, 3) Siguiente acción, 4) una tarjeta del día.
- **CA-2:** La tarjeta del día muestra UNA sola de: Bienvenido de vuelta, Semana pasada, Consejo del día (o su versión sin clave), Check-in y Descubrimientos (Motivación se fusiona en «Tu constancia»), elegida por una función pura `tarjetaDelDia(contexto)` con prioridad: regreso > check-in pendiente > semana pasada (lunes y martes) > consejo > descubrimientos. La elección es estable durante el día (no cambia al volver a Inicio).
- **CA-3:** «Resumen del día» deja de ser un botón suelto: pasa a un enlace dentro de Siguiente acción que abre la misma hoja.
- **CA-4:** Lo que sale de Inicio no se pierde: cada tarjeta sigue disponible donde ya tenga hogar (Motivación se fusiona en «Tu constancia»; Check-in siempre alcanzable; el resto con «Otra» en la tarjeta del día); ninguna función se elimina.
- **CA-5:** El final de la lista nunca queda bajo la barra fija «Registrar» en 360 y 390 de ancho ni con «Más grande» (medido en tests con el padding real).
- **CA-6:** Tests de `tarjetaDelDia` (cada prioridad y estabilidad en el día) y de Inicio con 4 bloques; los tests de Spec 116 (ventana, regreso) se adaptan sin perder lo que protegen.
