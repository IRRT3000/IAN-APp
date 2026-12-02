# Spec 162 — Esqueletos en las cargas de contenido

Origen: regla 1 del reel de diseño (2 dic 2026) y auditoría anti «AI slop». Aprobada por Ian (grill-me: las 9 specs).

## Problema
Tres cargas de contenido muestran un spinner genérico en vez de la forma de lo que viene: la lista de sesiones de Estudio, el análisis de comida con IA y el análisis del cambio físico. Los spinners dentro de botones (guardar, exportar, respaldo) se quedan: ahí el spinner es correcto.

## Criterios de aceptación
- **CA-1:** Estudio, mientras `!datosCargados`: en lugar del spinner y «Cargando sesiones de estudio...», 3 filas esqueleto con la forma de una tarjeta de sesión (nueva forma `lista` en `FORMAS_ESQUELETO`).
- **CA-2:** Modal de análisis de comida, estado `analizando`: se mantienen el título y el texto de progreso, y el spinner grande se cambia por un esqueleto con la forma del resultado (nueva forma `comida`: barra gruesa + 3 finas).
- **CA-3:** Físico, `analizando`: igual, esqueleto `analisis` en lugar del spinner grande; se mantienen sus textos.
- **CA-4:** Los esqueletos respetan «Quitar animaciones» (ya lo hace `Esqueleto`) y el lector de pantalla sigue oyendo el estado (los textos visibles o `anunciar` existentes no se quitan).
- **CA-5:** Ningún `ActivityIndicator` de tamaño `large` queda en `src/`; tests de las tres pantallas en estado cargando.
