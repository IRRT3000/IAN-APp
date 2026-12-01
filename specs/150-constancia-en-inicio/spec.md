# Spec 150 — La constancia se ve en Inicio

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
La constancia (lo más fácil de enseñar) está escondida: el mapa de calor vive en `HeatmapView` y en Inicio solo hay textos pequeños («Activo 4 de 7 días»). Con pocos datos, Inicio se ve vacío.

## Criterios de aceptación
- **CA-1:** En Inicio, debajo de los anillos, una tarjeta «Tu constancia» con un mapa compacto de las últimas 8 semanas (7 × 8 celdas), reutilizando los datos y colores del mapa de calor actual. En grande, los días activos de la ventana de 14 días («9 de 14 días activos», con `ventanaActividad`) y debajo «X días activos en 8 semanas». Sin rachas ni días seguidos, por la Spec 099.
- **CA-2:** Con 0 días activos la tarjeta no muestra un mapa vacío: muestra un estado de inicio motivador («Tu primer día activo empieza aquí») con el botón de registrar.
- **CA-3:** Tocar la tarjeta abre el mapa de calor completo (`HeatmapView`).
- **CA-4:** Accesible: la tarjeta tiene un resumen para lector de pantalla («Activo 9 de los últimos 14 días, 20 días activos en 8 semanas»), sin rachas por la Spec 099; fechas locales.
- **CA-5:** Tests del conteo de días activos (ventana de 14 días y 8 semanas) y del estado vacío.

## Limitación conocida
Inicio recibe el año en curso y, solo hasta el 21 de enero, también el anterior (Spec 116, B1; lo vigila `spec116App.test.js`). Por eso, del 22 de enero a finales de febrero, las celdas de diciembre del mapa de 8 semanas salen vacías aunque hubo actividad. La cifra de 14 días no se ve afectada. Arreglarlo exige leer el año anterior durante más tiempo en `App.js` y cambiar ese test: queda para una spec aparte.
