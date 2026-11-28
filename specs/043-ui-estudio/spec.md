# Spec 043: Rediseño, fase 6 — Estudio

> Redactada por Claude Code el 2026-11-28. Sexta fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Estudio».

## 1. Problema
Estudio usa una etiqueta superior «HÁBITO DE APRENDIZAJE» pegada a la barra de estado, un título distinto al resto («Estudio de hoy», «Materia: X»), un estado vacío de dos líneas, y una paleta propia de grises y dorados (unos 50 hex sueltos en `TarjetaSesionEstudio`, `ResumenEstudioCard` y `DetalleSesionEstudioModal`, con la escala de concentración copiada tres veces y un segundo color de acento dorado). La tarjeta de resumen con IA ocupa sitio aunque no haya sesiones.

## 2. Requerimientos Funcionales
- **RF-1 (Encabezado).** `EncabezadoPantalla` «Estudio» con subtítulo: la fecha legible, o «Materia: {nombre}» si hay filtro. Acción `sliders` «Abrir gestión de materias». Fuera la etiqueta «HÁBITO DE APRENDIZAJE».
- **RF-2 (Historial).** Tira semanal (sin filtro, como ahora) y `BannerHistorial` con «Volver a hoy» en días pasados sin filtro.
- **RF-3 (Filtros).** Las pastillas de materia conservan rol, `aria-selected` y etiqueta, con estilos v2 (tokens, `radii.md`, 36 de alto con `hitSlop` a 44) y sin hex.
- **RF-4 (Vacío).** `EstadoVacio` icono `book-open`: «Aún no hay sesiones hoy.», «Sin sesiones este día.» o «Aún no hay sesiones de esta materia.».
- **RF-5 (Resumen con IA).** `ResumenEstudioCard` solo se muestra si el día tiene sesiones o ya hay un resumen guardado para ese día. Las estadísticas (`EstadisticasEstudioCard`) se quedan como están.
- **RF-6 (Acción principal).** El botón fijo pasa a `Boton` primario grande «Nueva sesión» (etiqueta accesible «Registrar nueva sesión de estudio»), sin sombra, con la misma posición sobre la barra.
- **RF-7 (Paleta).** Nuevo token `TOKENS.colors.escalaConcentracion` con los cuatro niveles (valores actuales, sin cambio visual de la escala) usado por las tres piezas. El resto de hex pasa a tokens (grises a `surface*`, `border*` y `text*`; el banner dorado de «resumen desactualizado» pasa a `surfaceElevated` / `borderStrong` / `textPrimary` con el icono en `textSecondary`). Ningún hex queda en esos cuatro archivos.

## 3. Fuera de alcance
Cambiar el modal de nueva sesión, la gestión de materias o la lógica del análisis con IA.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI: encabezado «Estudio» con la fecha legible y la acción «Abrir gestión de materias»; sin «HÁBITO DE APRENDIZAJE»; vacío «Aún no hay sesiones hoy.»; botón «Registrar nueva sesión de estudio»; sin sesiones no aparece el resumen con IA; con una sesión hoy sí.
- **CA-2:** Test estático: `EstudioView.jsx`, `TarjetaSesionEstudio.jsx`, `ResumenEstudioCard.jsx` y `DetalleSesionEstudioModal.jsx` no contienen hex.
- **CA-3:** Siguen en verde los tests de estudio existentes y el gate (`npm run gate`).
- **CA-4:** Emulador: Estudio a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase6/`, sin datos de prueba.
