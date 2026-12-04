# Sofía, ronda 2 (commit 285202e) - diseño

Perfil: estudiante de enfermería, 19 años, baja visión leve, tema Claro, letra "Grande", 412x915. Viví 3 días (7, 8 y 9/12/2026), mañana y noche: alta, comida a mano con IA, agua, ánimo, sueño, 2 entrenos en vivo, estudio (sesión, cronómetro olvidado), cardio, peso x2, ajustes. IA: 6 llamadas (validar clave, comida, sesión de entreno, plan de repaso, resumen de estudio, resumen del día).

**Nota general: 7/10. Nota de diseño: 6,5/10.** Se lee bien y la jerarquía de Inicio es clara, pero cada hoja parece de una familia distinta y hay bloques apilados que tapan el contenido.

## Quejas anteriores
No tengo ronda 1 propia: lo que sigue es lo que vi cambiado respecto a lo que hay en el repo.
- Texto pequeño: ARREGLADO. Con "Grande" no hay texto <=13 px en Inicio, Entrenos ni Nutrición (11-12 px sueltos en Físico y Estudio).
- Gráfica de peso sin ejes: ARREGLADO a medias (ver 6).
- Tres estilos de modal: SIGUE (ver 2).

## Hallazgos (por importancia)
1. **Barra inferior fija tapa contenido de Estudio, también las respuestas de IA.** Con "Nueva sesión + Cronómetro" apilados (~130 px), "Plan de repaso" queda cortado a media línea y, tras pulsar un análisis de IA, el resultado aparece debajo sin desplazarme y la última línea queda bajo los botones. Capturas 48-cronometro, 50-plan-a, 57-resumen-estudio.
2. **Modales de cuatro o cinco familias**: hoja inferior ("Registrar", "Anotar peso"), tarjeta centrada ("Registrar comida", "Meta diaria"), pantalla completa con X a la izquierda (sesión de estudio, catálogo), pantalla completa con X a la derecha ("Rutinas", "Registrar cardio") y alerta pequeña ("¿Qué vas a estudiar?", "Resumen del día"). Títulos unos en condensada ("Anotar peso", "Serie 1") y otros en sans normal. Capturas 13, 18, 26, 44, 45, 59.
3. **Avisos flotantes tapan el botón principal**: el aviso "Comida guardada" / "Peso guardado" / "Cardio guardado" cae justo sobre "Anotar comida" / "Anotar peso". Capturas 20-comida-guardada, 42-fisico-d2.
4. **Gráfica de peso casi ilegible**: eje Y 60,3 / 56,3 (no redondos), la línea de datos y la de tendencia casi se superponen y son finas, el primer punto no se ve, "07/12" choca con "56,3", y "1 año" y "Todo" van pegados. Captura 42-fisico-d2.
5. **Gráfico de Estadísticas de Estudio**: una barra negra enorme frente a una paleta suave; solo cuatro fechas cada 2 semanas. Captura 50-plan-b.
6. **Anillos de Inicio**: con datos, el arco relleno es negro y el hueco gris, y el vacío son rayitas finas muy tenues; con baja visión cuesta ver cuánto falta (Calorías con gris, Sueño con negro, Estudio verde). Capturas 11-inicio-d1m-0, 58-inicio-d3-noche.
7. **Cronómetro olvidado**: dejé el cronómetro a las 20:00 y a la mañana siguiente Inicio ponía "Estudiando 11:59:59" sin aviso; al terminar abre el formulario con 720 min en "Otro" y fecha de ayer. No avisa de que es raro. Capturas 51-inicio-d3, 54-terminar-crono.
8. **Plan de repaso con fecha vieja**: aparece "Plan del 8 de diciembre" y debajo "Hoy · 30 min" el día 9. Con una sola sesión el plan es de una línea y poco útil. Captura 50-plan-b.
9. **Modo en vivo**: placeholders "Mi peso" y "reps" de estilos distintos, "Toca el número al terminar la serie" no dice cuál; botones "-2,5 kg/+2,5 kg" en un ejercicio de peso corporal; con descanso activo se apilan tres bandas abajo. Capturas 31, 35.
10. **Campos con tres estilos**: subrayado (macros, meta), caja con borde (cardio, estudio) y placeholders "Ej. 450" en negrita gris que parecen un valor. Capturas 18, 43, 45.
11. **Blocs poco evidentes como botones**: "Meta" de Nutrición (37x23 px, solo texto), "Cambiar" de Estudio, "Usar meta automática" y "No entreno" (subrayados), "Nuevas" (caja discontinua). Capturas 12-Nutr, 43-meta, 62.
12. **Iconos sin relación**: Hombre = escudo, Mujer = medalla, Comida = rayo, Peso = flecha hacia abajo (aunque suba), "Caminé" = flecha de navegación. Capturas 02-alta-p2, 13-registrar.

Menores: título de Estudio ~4 px más bajo que el resto; Registrar con hueco tras Agua y última fila pegada al borde; miniaturas del catálogo en azul pálido; "Kilos movidos" parte en 2 líneas y desalinea las cifras (46-cardio-guardado); "Hombre/Mujer" repiten "Para estimar tus calorías" tres veces; elegir "Claro" reinicia la app y te saca de Ajustes.

## Entorno
- Con la carpeta de perfil acentuada que pedía el encargo (/tmp/ixn-perfiles/r2-Sofía) Chromium no guarda localStorage entre contextos: el alta se perdía al cerrar. Lo resolví con ruta sin acento (r2-Sofia). No es un fallo de la app.

## IA (6 llamadas)
- Calcular comida: útil y rápida; 348 kcal con pan 149, aguacate 112 y café 87, ingredientes ajustables. Se lee bien.
- Análisis de sesión: se ve bien pero genérico ("buen inicio... intenta igualar 15 reps"), y aparece fuera de pantalla.
- Plan de repaso: acertado pero mínimo con pocos datos.
- Resumen de estudio: concreto y útil (Feynman, regla de tres), pero largo, repite lo mismo tres veces y con texto pequeño.
- Resumen del día con IA: frase absurda "Te faltan 116 g de proteína de una meta de 116 g"; repite el resumen de arriba y duplica "Leer en voz alta".

## Lo mejor
- Hoja "Anotar peso" y "Registrar comida" claras, con subrayado y botones grandes.
- El entreno en vivo y el cronómetro sobreviven a cerrar la app.
- Anotar ánimo y sueño inline en Inicio, sin modal; 5 niveles legibles.
- Alta corta y con tema claro correcto; ningún texto <=13 px con "Grande".

## Frustraciones
- Cada hoja parece de otra app; no sé dónde está la X.
- Pulso un análisis de IA y no veo el resultado hasta que bajo yo.
- El aviso verde me tapa el botón que iba a usar otra vez.
- La gráfica de peso no me dice nada a simple vista.
