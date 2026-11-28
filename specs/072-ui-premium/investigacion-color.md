# Dossier de colores para IXN (investigación, 28/11/2026)

## Pregunta y método
Cómo construir una paleta oscura «premium», si conviene un color por dominio, cuándo usar gradientes o glow, y qué tokens proponer para IXN. Método: 3 búsquedas web (Material dark theme, Apple HIG y Activity rings, Whoop/Oura) y cálculo propio de contraste WCAG 2.x con Python. Solo se usaron los extractos de los buscadores, no las páginas completas; lo citado debe verificarse en la fuente antes de tratarlo como literal. No investigado por falta de fuentes primarias: Strava, MacroFactor, Gentler Streak, Fitbod, Opal, Linear y Oura.

## Fuentes
| Fuente | Enlace | Qué aporta |
|---|---|---|
| Material 2, Dark theme | https://m2.material.io/design/color/dark-theme | Superficies gris oscuro, elevación = más claro, acentos desaturados, AA 4.5:1 en todos los niveles |
| Material dark theme (design.google) | https://design.google/library/material-design-dark-theme | Misma idea; texto off-white |
| Apple HIG, Activity rings | https://developer.apple.com/design/human-interface-guidelines/activity-rings.md | Move rojo (250,17,79), Exercise verde (166,255,0), Stand cian (0,255,246); no usar los anillos para otros datos ni como decoración |
| Apple HIG, Color | https://developer.apple.com/design/human-interface-guidelines/color.md | En oscuro, fondos más tenues y primer plano más brillante; no fijar valores de sistema |
| WHOOP Brand and Design Guidelines (PDF) | https://developer.whoop.com/assets/files/WHOOP - Brand & Design Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf | Un color por tipo de dato (Strain azul, Sleep azul-gris); recuperación verde/amarillo/rojo |
| 925Studios, WHOOP design breakdown (secundaria) | https://www.925studios.co/blog/whoop-design-breakdown | Vocabulario de 3 colores repetido en todas las pantallas |
| Toptal, dark mode tips | https://www.toptal.com/designers/ui/dark-mode-ui-design-tips | Matiz: sin evidencia sólida de menos fatiga visual; es sobre todo estético |

## Hallazgos por pregunta

### 1. Paletas oscuras premium
- Material: la elevación se expresa aclarando la superficie (overlays blancos de baja opacidad), no con sombras.
- Acentos: se recomiendan desaturados o claros sobre oscuro porque los muy saturados vibran. Texto principal off-white (no #FFF) y al menos 4.5:1 en cada nivel de superficie.
- Apple: fondos tenues y primer plano brillante; capa base negra y capa elevada gris.
- Aplicación a IXN: la escala #000, #121212, #1C1C1E, #2C2C2E ya es correcta. Lo que falta no es el fondo sino jerarquía de texto, bordes finos y color con significado.
- Verificar el contraste siempre sobre la superficie más clara donde se use el color (#1C1C1E).

### 2. Color por dominio
- Apple: tres anillos, tres colores fijos, iguales en cualquier contexto (fuente primaria). Whoop: color ligado al tipo de dato, repetido en toda la app (guía de marca en extracto; el análisis de «3 colores» es de una agencia).
- Reglas deducidas para evitar el arcoíris: (a) un color = un dominio, nunca reutilizado para otra cosa; (b) por pantalla, un color de dominio dominante y el resto neutro; solo el resumen de Nutrición puede mostrar 3 (calorías, proteína, agua); (c) el color va en datos (anillo, barra, icono, chip), no en fondos grandes ni en texto largo; (d) misma saturación y luminosidad en todos (familia pastel 300-400) para que parezcan una familia; (e) estados (éxito, aviso, error) separados de los dominios.
- Conflicto abierto: hoy el verde significa «meta cumplida». Si además es la marca, pierde su valor semántico. Propuesta: mantener el verde solo como «cumplido»; la marca la dan el blanco/neutro y el color del dominio activo.

### 3. Gradientes, glow, tintes
Evidencia directa hallada: poca; lo siguiente es criterio de diseño, no medición.
- Suman: tinte del color de dominio al 8-12% de opacidad en la tarjeta de ese dominio; degradado sutil del mismo matiz en barras y anillos (extremo +10% de luminosidad); glow suave (blur ancho, 20-30% de opacidad) solo en el elemento principal de la pantalla, por ejemplo el anillo al llegar a la meta.
- Abaratan: degradados multicolor entre dominios, glow en todos los iconos, bordes degradados en todas las tarjetas, sombras de color en texto. Regla: un glow por pantalla como máximo.
- En RN, el glow en Android exige SVG/Skia; el tinte rgba es barato y seguro.

### 4. Propuesta de tokens
Contraste WCAG 2.x calculado por mí (28/11/2026), sobre #121212 y sobre #1C1C1E.

| Token | Hex | vs #121212 | vs #1C1C1E | Uso |
|---|---|---|---|---|
| bg | #000000 | n/a | n/a | Fondo de pantalla |
| surface-1 | #121212 | n/a | n/a | Tarjetas |
| surface-2 | #1C1C1E | n/a | n/a | Tarjeta elevada, modales, inputs |
| surface-3 / track | #2C2C2E | 1.34 | 1.22 | Pista de anillos y barras (no es texto) |
| border | #38383A | 1.60 | 1.45 | Borde de 1 px, decorativo |
| text-1 | #F2F2F7 | 16.79 | 15.25 | Títulos, cifras |
| text-2 | #A1A1AA | 7.31 | 6.64 | Subtítulos, etiquetas |
| text-3 | #8E8E93 | 5.75 | 5.22 | Texto terciario (mínimo AA) |
| text-disabled | #6B6B70 | 3.53 | 3.21 | Solo deshabilitado o decorativo; no texto informativo |
| success (meta cumplida) | #4ADE80 | 10.75 | 9.76 | Check, chip «Meta cumplida», anillo completado |
| warning | #FBBF24 | 11.22 | 10.19 | Aviso (no es dominio) |
| danger | #F87171 | 6.77 | 6.15 | Error o exceso |
| Entreno | #60A5FA | 7.37 | 6.69 | Volumen, icono, gráfica de fuerza |
| Calorías | #FB923C | 8.28 | 7.52 | Anillo o barra de kcal |
| Proteína | #F472B6 | 7.07 | 6.42 | Barra de proteína, chip de macro |
| Agua | #22D3EE | 10.37 | 9.42 | Gota, barra de agua |
| Estudio | #A78BFA | 6.88 | 6.25 | Horas y racha de estudio |
| Físico | usar text-1 (#F2F2F7) | 16.79 | 15.25 | Peso y fotos en neutro con línea blanca, para no sumar un séptimo color |

Todos los colores de datos pasan AA como texto (4.5:1) y 3:1 como gráfica sobre ambas superficies. Tinte de tarjeta: rgba(dominio, 0.10) sobre #121212.

Dónde usar cada uno:
- Anillos y barras: color de dominio sobre pista #2C2C2E. Al llegar a la meta, el anillo mantiene su matiz y aparece un check verde (success), así el verde conserva su sentido.
- Iconos: color de dominio en la tarjeta y en la pestaña activa de esa sección; inactivo text-3.
- Chips: fondo rgba(dominio, .12), texto del dominio, borde 1 px al 24%.
- Gráficas: una serie = un color de dominio; con varias series, variaciones de luminosidad del mismo matiz y etiquetas directas.
- Accesibilidad: nunca solo color. Cada dominio lleva icono propio y cifra con unidad («1,2 / 2 L»); los anillos llevan check de meta. Azul, cian y violeta son cercanos entre sí para daltonismo; los distinguen el icono y la forma.

## Gaps / incertidumbre
- No se verificó la paleta real de Oura, Strava, MacroFactor, Gentler Streak, Fitbod, Opal ni Linear; lo de «cómo lo hacen» se limita a Apple, Whoop y Material.
- El análisis de «3 colores» de Whoop viene de una agencia, no de Whoop; el PDF oficial solo se vio en extracto.
- Los criterios de gradientes y glow son juicio de diseño, sin fuente directa.
- La asignación de matices por dominio es propuesta; falta probarla en capturas reales y con simulación de daltonismo.
- Decisión abierta del dueño: el verde sigue siendo solo «meta cumplida» o pasa a ser marca.
