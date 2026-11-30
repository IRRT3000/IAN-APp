# Spec 145 — Ocultar las pestañas que no usas

Origen: idea 13 de Ramón (testers del 30/11/2026).

## Problema
La barra de abajo siempre muestra Inicio, Entrenos, Nutrición, Físico y Estudio. Quien no estudia (o no usa otra
pestaña) la ve igual, y «Qué cuenta en tu día» solo cambia lo que cuenta, no lo que se ve.

## Qué cambia
- En Configuración → Pantalla, un apartado nuevo «Pestañas visibles» con un interruptor por pestaña: Entrenos,
  Nutrición, Físico y Estudio. Inicio siempre está y no tiene interruptor. Nota: «Ocultar una pestaña no borra nada.
  Sus datos siguen guardados y puedes volver a mostrarla aquí.»
- La barra de abajo solo muestra las pestañas visibles, repartidas a lo ancho.
- Si ocultas la pestaña en la que estás, la app vuelve a Inicio.
- Los accesos desde Inicio (por ejemplo «Ir a Estudio» o «Registrar» → Estudio) siguen funcionando; esa pantalla se
  abre igual, y la barra resalta Inicio.
- Es independiente de «Qué cuenta en tu día» (decisión de Ian).
- La preferencia va en el respaldo, como las demás preferencias.

## Criterios de aceptación
- **CA-1.** Por defecto se ven las 5 pestañas, como hoy.
- **CA-2.** Al apagar Estudio, la barra muestra 4 pestañas y Estudio no aparece en el árbol de accesibilidad.
- **CA-3.** Al volver a encenderla, reaparece en su sitio (Estudio la última).
- **CA-4.** Estando en Físico, apagar Físico lleva a Inicio.
- **CA-5.** Con Estudio oculta, «Registrar» → Estudio abre Estudio y la barra resalta Inicio.
- **CA-6.** La elección se mantiene al cerrar y abrir la app, y se restaura con un respaldo.
- **CA-7.** Con las 4 apagadas, la barra muestra solo Inicio y nada falla.
- **CA-8.** Las pruebas existentes siguen pasando.
