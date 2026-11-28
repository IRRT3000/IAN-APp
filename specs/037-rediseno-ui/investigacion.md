# Investigación — Spec 037 (rediseño completo de la interfaz)

> Redactada el 2026-11-28 por Claude Code. Dos fuentes: el dossier de referencias externas (`investigacion-referencias.md`, apps de fuerza, nutrición y hábitos) y una auditoría del código actual. Capturas del estado anterior en `capturas/antes/`.

## 1. Referencias externas (resumen)
Detalle y fuentes en `investigacion-referencias.md`. Patrones que se adoptan:
1. **Live Mode con valores de la vez anterior** en gris dentro de cada fila y repetir una serie en un toque (Hevy, Strong). Encaja con la Spec 036 ya empezada.
2. **Cinco pestañas como máximo, sin «Más»** (Apple HIG). IXN tiene cinco: se mantienen.
3. **Inicio con pocos indicadores arriba** (hasta tres medidores) y **una sola acción principal** debajo. Sin copiar el diseño de Whoop ni el de Bevel.
4. **Un solo color de acento con un único significado** (progreso o meta cumplida); el resto en escala de grises.
5. **Nutrición con recientes o favoritas** y alta manual rápida (MacroFactor).
6. **Números grandes y tabulares** para peso, reps, temporizador y calorías, con etiquetas pequeñas.
7. **Cabecera grande solo en el nivel superior** de cada pestaña; compacta en pantallas internas como Live Mode.
8. **Estados vacíos con una frase y un botón**, y hápticos sobrios.

## 2. Auditoría de la interfaz actual
### Navegación
- `vistaActiva` con un `switch` en `App.js` (sin router). Barra flotante de 5 pestañas (`BarraNavegacionInferior.jsx`), oculta en Live Mode.
- Fuera de la barra: el heatmap anual (solo desde Inicio, con dos botones al mismo sitio y sin «volver»), Configuración (solo con el engranaje de Inicio) y el perfil, que se abre desde cuatro sitios distintos.

### Componentes repetidos, cada vista con su versión
- **Encabezado de pantalla:** distinto en cada vista (26, 22, 22, 20 y 24 px); Entrenos no tiene título.
- **Píldora de perfil («Pasaporte biométrico»):** 4 versiones. **Fila de métricas:** 5. **Chips:** 4 familias. **Cápsula «mantén 1 s para borrar»:** 4 copias. **Banner de solo lectura:** 3 copias. **Estado vacío:** 4 versiones.
- **Acción principal:** arriba en Entrenos y Nutrición, dentro de la lista en Físico y fija abajo en Estudio y Live Mode.

### Estilos fuera de los tokens
- 17 tamaños de letra literales; `TOKENS.typography` solo tiene 6 estilos y casi no se usa.
- 20 radios literales (mezcla de `999` y `9999`).
- Colores hex sueltos: la barra inferior no usa tokens; `ResumenEstudioCard` tiene 28 hex y `TarjetaSesionEstudio` una paleta propia. `#666666`, retirado por contraste en la Spec 023, sigue en uso.
- Espacio para la barra: `paddingBottom: 110` fijo en 5 archivos; `bottomBarClearanceOffset` no se usa.

### Problemas de experiencia
1. La cabecera de Nutrición y Entrenos es muy densa: en un teléfono pequeño la lista queda en una franja.
2. Jerarquía inconsistente: títulos de 16 a 26 px, contadores duplicados en Físico, plurales con paréntesis («ejercicio(s)»).
3. Fechas ISO crudas en pantalla («Fecha: 2026-11-28»), aunque existen `etiquetasFecha`.
4. Jerga de marketing en vez de tareas: «Nutrición Editorial», «Cambio Físico Editorial», «Pasaporte Biométrico», «Calibrar».
5. Inicio mezcla periodos (días activos de todo el historial junto a datos de hoy), no muestra Estudio y repite el CTA del heatmap.
6. Si falta el perfil, Inicio muestra 182 cm y 74 kg inventados.
7. Borrar exige mantener pulsado 1 s, sin deshacer.

## 3. Ideas de producto (para después del rediseño)
Ordenadas por valor; las marcadas con «(R)» se pueden incluir en el rediseño porque son sobre todo de interfaz.
1. Peso rápido en Físico sin fotos ni IA, y guardar el peso aunque Gemini falle. Costo bajo.
2. Registrar y editar días pasados (al menos 7 días). Costo medio.
3. Repetir la última sesión y rutinas guardadas (Spec 036). Costo medio. (R)
4. Inicio como lista de «Hoy» con los cuatro pilares y su estado. Costo bajo-medio. (R)
5. Comidas frecuentes y «copiar de ayer». Costo bajo.
6. Estado guiado cuando falta la clave de Gemini, con «Manual» como alternativa. Costo bajo. (R)
7. Resumen semanal local compartible. Costo medio.
8. Temporizador de estudio que crea la sesión al terminar. Costo medio.
9. Comparador de fotos de progreso. Costo medio.
10. Recordatorios locales (necesita `expo-notifications`, módulo nativo). Costo medio-alto.
