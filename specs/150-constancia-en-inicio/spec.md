# Spec 150 — La constancia se ve en Inicio

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
La constancia (lo más fácil de enseñar) está escondida: el mapa de calor vive en `HeatmapView` y en Inicio solo hay textos pequeños («Activo 4 de 7 días»). Con pocos datos, Inicio se ve vacío.

## Criterios de aceptación
- **CA-1:** En Inicio, debajo de los anillos, una tarjeta «Tu constancia» con un mapa compacto de las últimas 8 semanas (7 × 8 celdas), reutilizando los datos y colores del mapa de calor actual, y la racha actual en grande («5 días seguidos»).
- **CA-2:** Con 0 días activos la tarjeta no muestra un mapa vacío: muestra un estado de inicio motivador («Tu primer día empieza la racha») con el botón de registrar.
- **CA-3:** Tocar la tarjeta abre el mapa de calor completo (`HeatmapView`).
- **CA-4:** Accesible: la tarjeta tiene un resumen para lector de pantalla («Activo 9 de los últimos 14 días, racha de 5»); fechas locales.
- **CA-5:** Tests de la racha (días seguidos hasta hoy o ayer) y del estado vacío.
