# Spec 072 — Paletas de referencia para IXN (fondo negro OLED)

Fecha: 28/11/2026. Documento de investigación; no cambia código ni tokens. Complementa `investigacion-color.md`.

Contexto: el dueño rechazó la paleta de un color brillante por área (azul, naranja, rosa, cian, violeta). Pide algo elegante, sobrio y armónico. Aquí se proponen cuatro paletas concretas, todas sobre `#000`, con su contraste calculado, y una recomendación. La vista previa visual está en `paletas-preview.html` y en `capturas/paleta-1.png` … `paleta-4.png` y `capturas/paletas-todas.png`.

## 1. Principios

**Pocos tonos, emparentados entre sí.** Una paleta se ve sobria cuando sus colores comparten familia. Hay dos formas probadas. La monocroma usa un solo tono en varias luminosidades. La análoga usa tonos vecinos en la rueda de color (por ejemplo, pizarra, acero y hielo). En ambas, el contraste lo pone la luminosidad, no el choque de tonos. La paleta rechazada hacía lo contrario: cinco tonos muy separados y muy saturados que compiten por la atención.

**Acentos apagados en modo oscuro.** Material Design advierte que los colores saturados «vibran» ópticamente sobre fondo oscuro y recomienda variantes desaturadas, más claras y de tono pastel, como alternativa más legible. Oura aplica esto: sus estados (verde, ámbar, rojo) son versiones suaves, no puras. Por eso todos los acentos de este documento tienen saturación baja o media y luminosidad alta.

**Regla 60-30-10.** Viene del interiorismo y se aplica al peso visual, no a los píxeles exactos. En IXN significa: un 60 % de negro y gris muy oscuro (fondo y superficies), un 30 % de neutros de texto y bordes, y un 10 % como máximo de color. Ese 10 % debe concentrarse en la acción principal, en el progreso y en «meta cumplida». Varias guías piden incluso menos color (un 5 a 10 %) en interfaces de datos. Con una sola área de color fuerte la pantalla se lee como un producto, no como un tablero de semáforos.

**La elevación se marca con superficies, no con sombras.** Sobre negro las sombras no se ven. Material y Apple proponen que cada nivel de elevación sea un gris algo más claro. Aquí se usan tres niveles: fondo `#000`, superficie 1 (tarjeta) y superficie 2 (bloques dentro de la tarjeta), más un borde fino. Linear rediseñó su sistema de temas en LCH justamente para que esos escalones de superficie salieran parejos a la vista. Su sistema se reduce a tres variables: base, acento y contraste.

**Matiz en las superficies, no solo en los acentos.** Un gris neutro puro (`#111111`) se percibe técnico. Un gris con un 1 o 2 % del tono del acento (cálido para salvia o bronce, frío para azul noche) une todo el conjunto sin que se note que hay color.

**Contraste WCAG 2.2.** El texto normal necesita al menos 4,5:1 (criterio 1.4.3). Los elementos gráficos que transmiten información (barras de progreso, segmentos de macros, iconos de estado) necesitan al menos 3:1 frente a lo que tienen al lado (criterio 1.4.11). Los bordes puramente decorativos no están obligados. Todos los ratios de este documento se calcularon con la fórmula de luminancia relativa de WCAG, tanto sobre `#000` como sobre la superficie 1 (el fondo real de la tarjeta). Ojo: los segmentos de la barra de macros son adyacentes entre sí. En la vista previa van separados por un hueco de 3 px y con leyenda, para no depender solo de la diferencia de tono.

**El color nunca va solo.** Apple pide no reutilizar los colores de los anillos de Actividad para otros datos. WHOOP usa un vocabulario de muy pocos colores, siempre con el mismo significado. Para IXN: cada color tiene un único significado y siempre va acompañado de texto (etiqueta, cifra o leyenda).

### Fuentes

- Material Design 2, Dark theme: https://m2.material.io/design/color/dark-theme
- Google Design, Material dark theme: https://design.google/library/material-design-dark-theme
- Apple HIG, Color: https://developer.apple.com/design/human-interface-guidelines/color
- Apple HIG, Activity rings: https://developer.apple.com/design/human-interface-guidelines/activity-rings
- WCAG 2.2, 1.4.3 Contrast (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- WCAG 2.2, 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Linear, How we redesigned the Linear UI: https://linear.app/blog/how-we-redesigned-the-linear-ui
- Linear, Behind the latest design refresh: https://linear.app/now/behind-the-latest-design-refresh
- Hype4, 60-30-10 rule in UI: https://hype4.academy/articles/design/60-30-10-rule-in-ui
- UX Planet, The 60-30-10 rule: https://uxplanet.org/the-60-30-10-rule-a-simple-way-to-creating-catchy-user-interfaces-e9e2cf957213
- UX Planet, Monochromatic color scheme: https://uxplanet.org/how-to-apply-monochromatic-color-scheme-in-design-10c809d671a5
- Toptal, Dark mode UI design tips: https://www.toptal.com/designers/ui/dark-mode-ui-design-tips
- Oura, nuevo diseño de la app: https://ouraring.com/blog/hi/new-app-design/ (y 9to5Google, rediseño 2025: https://9to5google.com/2025/10/20/oura-app-redesign/)
- Oura, tokens extraídos por terceros (no oficiales): https://www.shadcn.io/design/oura
- WHOOP, Brand & Design Guidelines (PDF), citado en `investigacion-color.md`

Nota de fiabilidad: los hex de Oura (negro con superficies `#0d0d0d` y `#1a1a1a`; estados `#84d97e`, `#d9b67e` y `#d97e84`) vienen de exportaciones de terceros, no de Oura. Sirven como orientación de estilo, no como dato oficial. Las afirmaciones sobre Things, Arc y Apple Fitness en tono sobrio son conocimiento propio del autor y no se verificaron en la web en esta sesión.

## 2. Las cuatro paletas

En todas, el fondo es `#000000`. «Sup. 1» es la tarjeta y «Sup. 2» los bloques internos. Los secundarios sirven para áreas o macros. El agua se trata como un secundario más.

### 2.1 Grafito y salvia

**Idea.** Monocroma en gris cálido, con un único verde salvia apagado como acento. Proteína, carbos y grasa son variaciones terrosas de baja saturación (lino, gris azulado, arcilla). Se siente orgánica y tranquila, cercana al bienestar más que al rendimiento.

**Se inspira en** Oura (negro, estados suaves y verde como señal positiva), en el gris cálido de Things y en la sobriedad de Apple Fitness cuando se le quita el neón.

| Rol | Hex | Sobre #000 | Sobre sup. 1 |
|---|---|---|---|
| Superficie 1 | `#121211` | 1,12:1 | — |
| Superficie 2 | `#1C1B19` | 1,22:1 | 1,09:1 |
| Borde | `#2B2A27` | 1,46:1 | 1,31:1 |
| Texto 1 | `#EDEBE6` | 17,63:1 | 15,73:1 |
| Texto 2 | `#A9A6A0` | 8,65:1 | 7,72:1 |
| Texto 3 | `#8A8780` | 5,86:1 | 5,23:1 |
| Acento (salvia) | `#9DB89A` | 9,76:1 | 8,71:1 |
| Proteína (lino) | `#C2B391` | 10,15:1 | 9,06:1 |
| Carbos (gris azulado) | `#93A7AA` | 8,35:1 | 7,45:1 |
| Grasa (arcilla) | `#BE9C8E` | 8,34:1 | 7,44:1 |
| Agua (azul niebla) | `#8FADBD` | 8,88:1 | 7,93:1 |
| Meta cumplida | `#B3D1A8` | 12,60:1 | 11,25:1 |
| Texto del botón sobre acento | `#0E120E` | 8,78:1 sobre el acento | |

**Por qué encaja.** El verde salvia comunica progreso y salud sin el tono de alarma de un verde puro. Todos los colores comparten una temperatura cálida y una saturación parecida, así que la pantalla se lee de una pieza. «Meta cumplida» es la misma salvia, solo más clara, así que no añade un tono nuevo.

### 2.2 Arena y bronce

**Idea.** Cálida y táctil. Superficies con un punto de marrón, texto marfil, acento bronce y secundarios arena, terracota y oliva. Recuerda a cuero, piedra y metal envejecido; es la más «de lujo» de las cuatro.

**Se inspira en** el lienzo arena y el grafito de Oura, en la marroquinería y la relojería, y en los temas cálidos de Arc.

| Rol | Hex | Sobre #000 | Sobre sup. 1 |
|---|---|---|---|
| Superficie 1 | `#15120F` | 1,13:1 | — |
| Superficie 2 | `#201C17` | 1,24:1 | 1,10:1 |
| Borde | `#332C25` | 1,53:1 | 1,36:1 |
| Texto 1 | `#F2EBE1` | 17,75:1 | 15,77:1 |
| Texto 2 | `#B8AD9F` | 9,52:1 | 8,46:1 |
| Texto 3 | `#928778` | 5,96:1 | 5,30:1 |
| Acento (bronce) | `#C9A06E` | 8,74:1 | 7,76:1 |
| Proteína (terracota) | `#C98A74` | 7,37:1 | 6,55:1 |
| Carbos (arena) | `#D9C6A1` | 12,54:1 | 11,15:1 |
| Grasa (oliva) | `#A8A77C` | 8,48:1 | 7,54:1 |
| Agua (salvia agua) | `#A3B6B3` | 9,90:1 | 8,80:1 |
| Meta cumplida (oliva claro) | `#BFC88E` | 11,87:1 | 10,55:1 |
| Texto del botón sobre acento | `#1A120A` | 7,70:1 sobre el acento | |

**Por qué encaja.** Transmite calidad y calma. Riesgo: el bronce, la arena y la terracota están muy cerca en tono. En la barra de macros se distinguen sobre todo por luminosidad, así que la leyenda y los huecos entre segmentos son imprescindibles. Además, con tanto marrón la app puede sentirse algo «otoñal» o retro si no se cuida la tipografía.

### 2.3 Azul noche

**Idea.** Análoga fría: pizarra, acero y hielo, todos desaturados. Un único toque cálido (arena) para separar la grasa. Es técnica y precisa, la más cercana a una herramienta de rendimiento.

**Se inspira en** Linear (fondos con un toque azulado y un acento desaturado), en el azul de Strain de WHOOP y en Apple Fitness en su versión más contenida.

| Rol | Hex | Sobre #000 | Sobre sup. 1 |
|---|---|---|---|
| Superficie 1 | `#0E1116` | 1,11:1 | — |
| Superficie 2 | `#171B22` | 1,22:1 | 1,10:1 |
| Borde | `#262C36` | 1,50:1 | 1,35:1 |
| Texto 1 | `#E8ECF2` | 17,71:1 | 15,95:1 |
| Texto 2 | `#A2ABBA` | 9,07:1 | 8,17:1 |
| Texto 3 | `#808A9B` | 6,03:1 | 5,43:1 |
| Acento (acero) | `#93ADCF` | 9,12:1 | 8,21:1 |
| Proteína (pizarra lavanda) | `#A8B0D4` | 9,83:1 | 8,85:1 |
| Carbos (hielo) | `#A9CAD9` | 12,14:1 | 10,93:1 |
| Grasa (arena fría) | `#C9BEA6` | 11,40:1 | 10,27:1 |
| Agua (glaciar) | `#8EC3D8` | 10,95:1 | 9,86:1 |
| Meta cumplida (verde agua) | `#9FCBB4` | 11,68:1 | 10,51:1 |
| Texto del botón sobre acento | `#0A0F17` | 8,34:1 sobre el acento | |

**Por qué encaja.** El azul es el tono que mejor aguanta grandes áreas en oscuro sin cansar, y da sensación de control. Riesgo: tres azules muy próximos (acento, carbos y agua) se confunden. Conviene reservar el acero para la acción principal y no reutilizarlo en datos. También es la paleta más «genérica»: muchas apps usan azul.

### 2.4 Monocromo + un acento (champán)

**Idea.** Todo en grises neutros. El champán aparece solo en la acción principal, en el progreso principal y en lo cumplido. Los macros se distinguen por luminosidad (claro, medio, oscuro), no por tono.

**Se inspira en** Things y Linear en su modo más austero, en la estética de relojería (esfera negra con índices dorados) y en la regla 60-30-10 llevada al extremo: casi un 95 % neutro.

| Rol | Hex | Sobre #000 | Sobre sup. 1 |
|---|---|---|---|
| Superficie 1 | `#111111` | 1,11:1 | — |
| Superficie 2 | `#1B1B1B` | 1,22:1 | 1,10:1 |
| Borde | `#2C2C2C` | 1,50:1 | 1,35:1 |
| Texto 1 | `#EDEDED` | 17,94:1 | 16,13:1 |
| Texto 2 | `#A6A6A6` | 8,63:1 | 7,76:1 |
| Texto 3 | `#858585` | 5,69:1 | 5,12:1 |
| Acento (champán) | `#D6C196` | 11,93:1 | 10,73:1 |
| Proteína (gris claro) | `#E0E0E0` | 15,91:1 | 14,30:1 |
| Carbos (gris medio) | `#A3A3A3` | 8,33:1 | 7,49:1 |
| Grasa (gris oscuro) | `#6E6E6E` | 4,12:1 | 3,70:1 |
| Agua (gris perla) | `#BFBFBF` | 11,42:1 | 10,27:1 |
| Meta cumplida | `#D6C196` (= acento) | 11,93:1 | 10,73:1 |
| Texto del botón sobre acento | `#17130B` | 10,51:1 sobre el acento | |

**Por qué encaja.** Es la más elegante y la que menos envejece. El único color tiene muchísimo peso, así que la acción principal salta sola. Riesgos: la grasa (`#6E6E6E`) solo llega a 3,70:1 sobre la tarjeta. Cumple como gráfico, pero es el mínimo de todo el documento y no vale como color de texto. Además, sin tonos por área, Entrenos, Nutrición, Físico y Estudio no se distinguen por color; se distinguen solo por iconos y títulos. Para algunos usuarios puede sentirse demasiado fría o apagada para una app de fitness.

## 3. Recomendación

**Recomendada: 2.1 Grafito y salvia.**

Es la que mejor equilibra lo que pide el dueño. Primero, es sobria: un 60-30-10 real, con un único acento y secundarios tan apagados que no compiten. Segundo, sigue siendo funcional: los cuatro colores de datos (lino, gris azulado, arcilla, azul niebla) tienen tonos distintos y luminosidad parecida. Así los macros se distinguen de un vistazo, cosa que la monocroma pura no logra. Tercero, el contraste sobra en todos los roles: el texto terciario llega a 5,23:1 sobre la tarjeta y el gráfico más débil a 7,44:1. Por último, su significado encaja con el producto: el verde salvia dice «salud y progreso» sin gritar, y «meta cumplida» es la misma familia, solo más clara.

**Alternativa si se quiere más lujo:** 4. Monocromo + champán, aceptando que las áreas se distingan solo por iconos y que la grasa quede en el límite de contraste gráfico.

**Siguiente paso propuesto:** que el dueño elija mirando `capturas/paletas-todas.png` y, después, plan de la Spec para pasar la paleta elegida a los tokens de color (sin tocar código hasta tener plan aprobado).
