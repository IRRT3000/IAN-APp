# Spec 038: Rediseño, fase 1 — tokens v2, componentes base, barra de pestañas y tira semanal

> Redactada por Claude Code el 2026-11-28. Primera fase del rediseño completo de la interfaz (Spec 037). El contrato visual es `specs/037-rediseno-ui/diseno.md`; esta spec solo fija qué entra en la fase 1 y cómo se comprueba.

## 1. Problema
Cada vista dibuja a mano sus encabezados, tarjetas, métricas, botones y chips, con 17 tamaños de letra, 20 radios y hex sueltos (auditoría en `investigacion.md`). Antes de rediseñar pantallas hace falta la base común.

## 2. Requerimientos Funcionales
- **RF-1 (Tokens v2).** `src/theme/tokens.js` adopta los valores de la sección 2 de `diseno.md`:
  - Colores nuevos y cambiados (canvas `#000000`, surface `#121212`, textSecondary `#AEAEB2`, accent `#4ADE80`, accentSubtle, trackProgress, scrim, `heatmap.level0.bg`).
  - Tipografía nueva (`display` … `metricM`) sin `color`; los alias v1 (`hero`, `title`, `subtitle`, `labelCategory`, `metricValue`, `metricLabel`) toman los tamaños nuevos y **conservan su `color`**.
  - `spacing.ms = 12`; radios `md 12` y `lg 16`; `borders`; `touchTarget.ctaHeight 52` e `iconButtonSize 44`; `layout` (`screenMargin`, `cardGap`, `sectionGap`, `cardPadding`, `bottomBarClearance 80`); `safeArea.bottomBarClearanceOffset` = `layout.bottomBarClearance`.
  - Ningún nombre v1 desaparece.
- **RF-2 (Componentes base).** En `src/components/base/`, según la sección 3 de `diseno.md`: `EncabezadoPantalla`, `Tarjeta`, `EncabezadoSeccion`, `Metrica`, `FilaMetricas`, `Boton`, `Chip`, `EstadoVacio`, `BannerHistorial` y `BarraProgreso`. Se exportan también desde `src/components/base/index.js`. Usan solo tokens (sin hex), `Text` de `./Texto`, `Pressable`, rol y etiqueta accesibles, y estado con `aria-*`. En esta fase no se usan todavía en las pantallas (salvo lo indicado en RF-3 y RF-4).
- **RF-3 (Barra de pestañas v2).** `BarraNavegacionInferior` pasa a la sección 4 de `diseno.md`: anclada abajo a lo ancho, sin pastilla deslizante ni sombra, indicador por pestaña, badge con «9+», sin hex sueltos. Mismas props, mismos roles (`tablist`, `tab`, `aria-selected`) y mismas etiquetas accesibles.
- **RF-4 (Tira semanal).** `SelectorSemanal` adopta el diseño de `TiraSemana` (sección 3): sin tarjeta contenedora, celdas de 56 sin «22/11» ni «HOY», punto de actividad, hoy con borde. Mismas props, mismo rol `radio`, `aria-checked` y `etiquetaDiaSelector`. Margen horizontal: el contenedor de cada vista sigue mandando (no se añade margen propio).
- **RF-5 (Hueco de la barra).** Los `paddingBottom: 110` fijos de las vistas (Inicio, Entrenos, Nutrición, Heatmap, Físico) pasan a `TOKENS.layout.bottomBarClearance + insets.bottom` o, si la vista no tiene `insets` a mano, a `TOKENS.layout.bottomBarClearance + 30`, con el mismo resultado visual o mejor (la barra anclada es más baja que la flotante). Estudio ajusta su botón fijo a la barra nueva.

## 3. Fuera de alcance
Rediseñar el contenido de cada pantalla (fases 039 a 043).

## 4. Criterios de Aceptación
- **CA-1:** Test de tokens: existen todos los nombres v1 usados por el código, los nuevos de RF-1 tienen los valores de `diseno.md`, y ningún estilo de `typography` mide menos de 11 px.
- **CA-2:** Tests de componentes base: cada uno renderiza; `Boton` expone rol button, etiqueta y `aria-disabled`, y no llama a `onPress` deshabilitado; `Chip` expone `aria-checked`; `BarraProgreso` expone rol progressbar con `aria-valuenow`/`aria-valuemax` y usa `accent` al llegar a la meta; `Metrica` es un solo nodo accesible con su etiqueta; `EncabezadoPantalla` tiene rol header y la acción tiene etiqueta.
- **CA-3:** Test estático: los archivos de `src/components/base/` (salvo `Texto.jsx` y `RegionAnuncios.jsx`), `BarraNavegacionInferior.jsx` y `SelectorSemanal.jsx` no contienen hex literales.
- **CA-4:** Barra y tira conservan su comportamiento: los tests existentes que pulsan pestañas o días siguen en verde sin cambiar sus consultas.
- **CA-5:** `npm run gate` en verde. Los snapshots que cambien se regeneran solo tras revisar que el diff es de estilo (colores, radios, tamaños) y no de estructura o textos, y se anota en `tasks.md`.
- **CA-6:** Emulador `medium_phone` con Expo Go: capturas «después» de las cinco pestañas en `specs/037-rediseno-ui/capturas/fase1/`, también con letra al 130 %. La barra no tapa contenido al final de cada lista y las etiquetas de pestaña no se cortan.
