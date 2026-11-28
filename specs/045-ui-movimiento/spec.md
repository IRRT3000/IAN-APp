# Spec 045: Rediseño, extra — movimiento sutil

> Redactada por Claude Code el 2026-11-28. Cierra el apartado §6 «Movimiento» de `specs/037-rediseno-ui/diseno.md`, que las fases 038–044 dejaron a medias: la presión con escala (`Pulsable`) y el indicador de pestaña ya existen.

## 1. Problema
Las pantallas nuevas aparecen de golpe (solo un fundido de 180 ms del contenedor en `App.js`) y las barras de progreso saltan al valor final, también al cruzar la meta, que es el único momento «de celebración» del diseño.

## 2. Requerimientos Funcionales
- **RF-1 (Entrada de tarjetas).** Nuevo componente base `EntradaSuave` `{ clave, indice = 0, children, style }`: la primera vez que se monta una `clave` en la sesión de la app, su contenido entra con opacidad 0 → 1 y 8 pt hacia arriba en 220 ms con desaceleración, con un retraso de `min(indice, 3) × 40 ms`. Las siguientes veces que se monta la misma clave, aparece sin animación. Con «reducir movimiento» no hay desplazamiento (lo garantiza `ConfigMovimientoReducido`, que ya fuerza `ReduceMotion` en todas las animaciones de Reanimated).
- **RF-2 (Uso).** Se envuelven con `EntradaSuave` los bloques principales de la parte superior de cada pestaña: Inicio (tarjeta «Hoy», botón principal, «Esta semana»), Entrenos (resumen), Nutrición (resumen), Físico (perfil) y Estudio (nada: su lista ya tiene transición propia). Solo hasta 4 bloques por pantalla.
- **RF-3 (Barra de progreso).** `BarraProgreso` anima el relleno (anchura) en 300 ms con desaceleración al cambiar el valor, y el color pasa de blanco a `accent` al llegar a la meta (sin interpolar). Con «reducir movimiento», el cambio es instantáneo. La accesibilidad (`progressbar`, `aria-value*`) no cambia.
- **RF-4 (Sin háptico nuevo).** No se añaden hápticos en esta spec: el diseño pedía uno al cumplir la meta, pero la barra es un componente de presentación y se monta en varias vistas; queda como propuesta.

## 3. Criterios de Aceptación
- **CA-1:** Test de `EntradaSuave`: renderiza los hijos; con la misma clave montada dos veces, la segunda no lleva animación de entrada (`entering` indefinido); claves distintas sí.
- **CA-2:** Los tests de `BarraProgreso` siguen comprobando rol, `aria-value*`, el color final (`accent` al llegar a la meta) y que no pasa del 100 %.
- **CA-3:** `npm run gate` en verde. Los snapshots que cambien solo lo hacen por el contenedor de `EntradaSuave`.
- **CA-4:** Emulador: las tarjetas de Inicio entran con un leve desplazamiento la primera vez y no al volver a la pestaña; con «Quitar animaciones» del sistema activado no hay desplazamiento. Capturas (o nota) en `specs/037-rediseno-ui/capturas/fase8/`.
