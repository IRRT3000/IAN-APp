# Spec 044: Rediseño, fase 7 — Año, Configuración, onboarding y colores sueltos

> Redactada por Claude Code el 2026-11-28. Última fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Configuración y onboarding» y §2 (un solo acento).

## 1. Problema
- La vista del año («Heatmap Anual») no tiene forma de volver salvo el botón Atrás de Android o una pestaña, usa una insignia «HISTORIAL Y CONSISTENCIA» y un párrafo con jerga («motor Vaso de Agua»).
- Quedan unos 90 colores sueltos fuera de los tokens en Configuración, los modales del mapa de calor, el onboarding y varios modales. Configuración usa un verde (`#00E676`) y un rojo (`#FF5252`) propios: un segundo verde distinto del acento y un rojo distinto de `danger`.
- `HeatmapSemanal.jsx` (226 líneas) no se importa en ningún sitio.

## 2. Requerimientos Funcionales
- **RF-1 (Tu año).** `HeatmapView` con `EncabezadoPantalla` «Tu año», subtítulo «Entrenos, comidas y descansos de cada día» y acción `arrow-left` con etiqueta «Volver a Inicio» (nueva prop `onVolver`, que `App.js` conecta a la pestaña de Inicio). Las tres cifras pasan a una `Tarjeta` con `FilaMetricas` (Días activos, Días al 100 %, Descansos). Fuera la insignia y el párrafo.
- **RF-2 (Colores a tokens).** En `PanelConfiguracionLateral`, `heatmap/DaySummaryModal`, `heatmap/HeatmapDayCell`, `heatmap/MonthBlock`, `onboarding/estilosParte1-2`, `cambioFisico/estilosParte1-2`, `CatalogoEjerciciosModal`, `ModalAnalisisComida`, `CalculadoraPesoModal`, `nutricion/estilosFormulario`, `entrenamientos/ModalProgresoEjercicio` y `LiveModeModal`, cada color literal pasa a su token:
  - verde de estado correcto → `accent` (fondos translúcidos → `accentSubtle`);
  - rojo → `danger` (fondos translúcidos → `dangerBg`);
  - velos negros translúcidos de modal → `scrim`;
  - blancos, negros y grises → `textPrimary`/`accentWhite`, `textInverse`/`canvas`, `textSecondary`/`textMuted`, `surface*` y `border*` según el uso.
  - Quedan fuera los datos de color de `constants/catalogoEjercicios.js` y `utils/waterGlassEngine.js` (son datos, no estilo).
- **RF-3 (Código muerto).** Se borra `HeatmapSemanal.jsx`.

## 3. Fuera de alcance
Convertir Configuración en una pantalla completa y rehacer el onboarding por pantallas (quedan como propuesta en el resumen final): son cambios de estructura grandes y con riesgo para la caracterización del onboarding.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI de `HeatmapView`: encabezado «Tu año», «Volver a Inicio» llama a `onVolver`, cifras con etiquetas accesibles; no aparecen «Heatmap Anual», «HISTORIAL Y CONSISTENCIA» ni «Vaso de Agua».
- **CA-2:** Test estático: ninguno de los archivos de RF-2 contiene hex ni `rgba(`.
- **CA-3:** `npm run gate` en verde. Si cambian los snapshots del onboarding, el diff revisado solo afecta a colores.
- **CA-4:** Emulador: el año (desde «Ver año» de Inicio y vuelta con «Volver a Inicio») y Configuración, a 1.0 y 130 %, en `specs/037-rediseno-ui/capturas/fase7/`. Ajustes sin tocar.
