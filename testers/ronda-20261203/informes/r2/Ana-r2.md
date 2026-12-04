# Ana, ronda 2 (commit 285202e) - diseño

Perfil: diseñadora gráfica junior, letra "Más grande", oscuro, 412x915. Viví 3 días (7, 8 y 9/12/2026), mañana y noche. Probé alta, Inicio, Entrenos (live, cardio, rutinas, catálogo), Nutrición (manual, IA, agua, metas), Físico (3 pesos), Estudio (sesión, cronómetro, IA), Ajustes y tema claro. 6 llamadas a la IA (clave, 2 comida, análisis de sesión, resumen de estudio, plan de repaso).

**Nota general: 7/10. Nota de diseño: 6,5/10.** Se nota el trabajo: la tipografía ya crece, hay ejes en el peso, las metas cuadran. Lo que queda es coherencia entre hojas y detalles de pulido.

## Quejas anteriores
- Texto 12-13 px en Inicio: ARREGLADO. Medí el DOM con "Más grande": ningún texto visible <=13 px en las 5 pestañas.
- Tres estilos de modal: SIGUE (ver hallazgo 2).
- Comprensión de Estudio desigual: ARREGLADO (4 segmentos iguales; "Más o menos" va a 2 líneas).
- Barra negra suelta en Estadísticas: ARREGLADO (ahora es clara), pero la etiqueta sobre la barra se trunca (hallazgo 4).
- Campos de macros: ARREGLADO (subrayado, "Ej." en gris); el placeholder sigue en tamaño de valor.
- Gráfica de peso sin ejes: ARREGLADO a medias (hallazgo 5).
- Metas de macros distintas: ARREGLADO. 2230 kcal, P 86, C 332, G 62 igual en Nutrición, hoja Meta y Tus metas, y suman.
- "Dormiste Falta": ARREGLADO; ahora "Dormiste —" y "Anotar", aún algo seco.

## Hallazgos (por importancia)
1. **Botones -2,5 kg / +2,5 kg parten en dos líneas ("-2,5 k / g")** en el modo en vivo con Más grande, mientras "-1 rep" cabe. Captura Ana-capturas/16-serie2.png. Además la cabecera Serie/Peso/Reps no cae sobre sus columnas.
2. **Modales aún incoherentes**: títulos en fuente condensada ("Anotar peso", "Sobre tu meta", "Rutinas", "¿Qué significa?") frente a sans normal ("Registrar", "Anotar comida", "Meta diaria", "Registrar cardio"); sangrado 25 px en Anotar peso frente a 17 px en Registrar; unos con X, otros sin; hoja inferior, tarjeta centrada y pantalla completa. Capturas 09-registrar, 24-anotar-peso, 29-meta-diaria, 29-info-meta, 30-rutinas.
3. **Se pierde el primer dígito al teclear** en el alta: día 14 quedó 04/03/2002; estatura 165 quedó "65" y una vez "5". Con fill() sí entra. Confianza media (teclado de Playwright, pero rápido como un pegado). Capturas 01-alta-p4.png, 02-inicio-tras-alta.png.
4. **Etiqueta recortada** sobre la barra de Estadísticas de Estudio: "1 h 30 min" sale "1 h ...". Barra blanca pura frente al salvia del resto. Captura 42-plan-a.png.
5. **Gráfica de peso**: eje Y con 63,8 / 59,8 (no redondos), solo dos fechas en X, la línea de datos es casi invisible y la de tendencia, gruesa y plana, domina. Captura 37-fisico-d3.png.
6. **Mapa de constancia**: la leyenda Nada/Poco/La mitad/Casi apenas se distingue en oscuro; "Tu año" mete una caja (DIC) dentro de otra casi vacía con cuadros de ~13 px. Capturas 36-inicio-d2-noche.png, 39-ver-ano.png.
7. **Hoja Registrar**: hueco en blanco entre Agua y Estudio, y la última fila ("Ánimo y sueño") queda cortada; "Otra cantidad" sangrada 33 px frente a 17 de los botones. Captura 09-registrar.png.
8. **Anotar comida**: iconos de destello y lápiz desalineados (texto en x=41 y x=49). Selector Desayuno/Comida/Cena/Snack, pero la lista va Desayuno/Comida/Snack/Cena; "Snack" cae solo a una fila. Capturas 10-anotar-comida, 11-manual, 12-comida-guardada.
9. **Barras fijas que tapan contenido**: en Estudio los dos botones apilados (Nueva sesión + Cronómetro) cubren "Plan de repaso"; en Inicio y Nutrición el botón principal corta filas. Captura 07-Estudio.png.
10. **Iconos arbitrarios**: Hombre=escudo, Mujer=medalla, Mantener peso=escudo, "Guardar perfil/metas"=chip, Comida (recordatorio)=taza, Entrenar=rayo. No ayudan a entender. Capturas 01-alta-paso2, 01-alta-p5, 27-metas-8.
11. **Ajustes**: encabezados de sección con dos jerarquías (grises tenues "Recordatorios/Ayuda" frente a blancos en negrita "Por hábito/Clave de Gemini"); estadísticas del perfil con etiquetas de 1 y 2 líneas ("Peso / Último registro"); placeholder de la clave cortado ("...clave de Go"); Exportar relleno y Restaurar solo contorno. Capturas 04-ajustes-1, 04-ajustes-g2, 05-gemini-vacio, 43-mas-opciones.
12. **Copys y números que confunden**: "1,5 de 1 entreno esta semana"; la meta de calorías cambia sola con cada pesaje (2190 > 2180 > 2240) sin avisar; la etiqueta "Meta" de Nutrición no parece botón. Capturas 32-entrenos-d2, 28-nutricion-d2.

Menores sin hallazgo propio: miniaturas del catálogo en azul pálido que chocan con el tema oscuro (14-empezar.png); título de Estudio ~4 px más bajo que en las otras pestañas; al pulsar "Nuevas" el título Físico se recorta bajo la cabecera (38-fotos.png); "Volver a analizar" parte en 2 líneas y no alinea con "Cerrar" (18-analisis-ia-b.png).

## IA (6 llamadas)
- Calcular comida con IA: útil y rápido (459/485 kcal para tostadas, ingredientes ajustables), pero el café con leche salió con 7 y luego 32 kcal; al repetir cambia el resultado. Se lee bien.
- Análisis de sesión: se lee bien pero es genérico (repite los datos) y aparece bajo el pliegue, sin desplazarme hasta él.
- Resumen de estudio: nota "7/10" con comprensión "Más o menos"; texto largo en un solo bloque, útil pero denso.
- Plan de repaso: lo mejor de la IA, concreto y con fechas.

## Lo mejor
- Letra "Más grande" respetada casi en todas partes; jerarquía de Inicio clara.
- Alta que reanuda donde la dejaste, y entreno en vivo que sobrevive a cerrar la app.
- Hojas de datos con subrayado y teclado bien dimensionado; tema claro correcto.
- Metas y macros coherentes entre pantallas; resumen de Nutrición muy legible.

## Frustraciones
- Cada hoja se ve de una familia distinta; sé que debajo es el mismo sistema, pero no lo parece.
- Peleo con los botones del modo en vivo en cuanto subo el tamaño de letra.
- No entiendo qué datos pinta la gráfica de peso sin pararme a mirar.
- Iconos que no dicen nada y botones fijos que me tapan lo que estoy leyendo.
