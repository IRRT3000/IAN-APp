# Plan — Spec 149

1. `utils/analisisSesion.js`: constantes nuevas, texto del prompt (regla del veredicto citable), `validarAnalisisSesion` sin otros cambios.
2. `TarjetaAnalisisSesion.jsx`: jerarquía visual (veredicto, viñetas, próxima vez) con tokens existentes.
3. Actualizar tests que fijen 240/160 (`grep LARGO_RESUMEN_SESION __tests__`).
4. `npm test` completo, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- Se separan las constantes: las de **generación** (prompt y `validarAnalisisSesion`) bajan a 90 (`LARGO_VEREDICTO_SESION`, `LARGO_PUNTO_CORTO_SESION`); las de **lectura** (`esAnalisisSesionValido`, 240/160) no cambian, así que los análisis largos ya guardados siguen siendo válidos (CA-3) y la tarjeta los recorta con «…» al mostrarlos.
- Actualizar `__tests__/spec115Logica.test.js:177` y el texto del prompt (reglas 4 y 5).
