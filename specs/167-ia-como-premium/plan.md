# Plan — Spec 167
1. Nuevo `base/DestelloIA.jsx` (react-native-svg, estrella de 4 puntas, props `tamano`, `color`; oculto al lector).
2. `base/BotonIA.jsx`: rama sin clave → `Boton` secundario con `DestelloIA` y marca «IA»; quitar candado y nota `NOTA_SIN_CLAVE_IA` del render (la constante sigue para el aviso y el nombre accesible). Rama con clave → `DestelloIA` en lugar del ícono actual. Mantener `aria-disabled` manual en web y el candado de doble toque.
3. Comprobar los 14 usos de `BotonIA` (grep) por estilos que dependían de la altura extra de la nota y ajustarlos.
4. Tests: actualizar los de `BotonIA` y los que buscaban «Necesita tu clave de Gemini» visible; nuevo `spec167IA.test.js`.
5. Revisión visual a 320 y 390 px: Nutrición (Foto, Galería), Estudio (Plan de repaso), Físico, Entrenos (análisis de sesión).

## Correcciones tras la revisión del plan
- Son 12 usos de `<BotonIA` (no 14); listarlos en `tasks.md` al revisar.
- Se mantiene `BotonSinClave` (Pulsable con `aria-disabled` manual en web, `etiquetaSinClave`). Solo cambia su apariencia en la rama sin clave: fondo y borde de la variante secundaria, `DestelloIA` en lugar de `lock`, marca «IA», sin nota. Nueva prop `nota` opcional: la rama `motivoNoDisponible` (`BotonIA.jsx:~196`) la sigue pasando y conserva su estilo apagado y la nota (Spec 117).
- CA-3: `Boton` recibe prop opcional `iconoNodo` (elemento React que sustituye al ícono Feather). `BotonIA` con clave usa `iconoNodo={<DestelloIA/>}`. Foto y Galería de Nutrición con clave (`NutricionView.jsx:~1009-1030`, `Boton` con su `b.icono`) conservan cámara e imagen: describen la acción, no la IA.
- `DestelloIA` y la marca «IA» ocultos al lector (el nombre accesible ya dice que no está disponible y por qué).
- El candado `enCursoRef` queda solo en la rama con clave.
- Tests a actualizar: `spec115Apartados.test.js:~107`, `spec117UI`, `spec114PequenosPedidos`, `spec152LimpiezaCapturas`, `componentesBase`, `cardioUI`; snapshot `caracterizacionCambioFisico`.
