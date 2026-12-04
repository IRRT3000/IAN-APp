# Valeria (17 años, Android pequeño, una mano) - ronda 2, commit 285202e

Nota general: 7/10. Nota de diseño: 7/10.
Viewport 360x740, tema claro (más pruebas en oscuro y texto "Más grande"). 5 llamadas de IA de 8 usadas. 3 días (7-9 dic, mañana y noche): alta completa, comida a mano con IA, comida de lista, agua, ánimo, sueño, 2 pesos, entreno de 2 series, cardio, 2 sesiones de estudio (una con cronómetro), análisis de sesión, plan de repaso, resumen del día con IA.

## Hallazgos (más importantes primero)
1. Botones de peso cortados con "..." en el entreno: "-2,5..." y "+2,5..." (Entrenos > Empezar ejercicio > Flexiones; captura 56-serie2-reps.png, 51-ejercicio-elegido.png). Con 360 px el texto no cabe en los 4 botones. Los de reps sí caben.
2. "Volver a anali..." cortado tras "Analizar mi sesión" (captura 61-analisis-abajo.png). El botón principal de la IA queda con la etiqueta incompleta.
3. Contradicción en la ayuda del mapa: "¿Qué significa?" dice "Cuanto más claro, más completaste ese día", pero la leyenda y el mapa muestran lo contrario (Nada = blanco, Completo = negro) (132-que-significa.png, 130-ver-ano.png).
4. Reps de la serie 2 perdidas: puse 18 reps en la serie 2, cerré la app y al reabrir y guardar quedó "S2 Mi peso x 10" (58-ver-series.png). Confianza media: pudo ser por cerrar el contexto justo tras editar.
5. El título del header de Estudio queda 4 px más abajo y más grande que en Inicio/Entrenos/Nutrición/Físico (títulos en y=50, Estudio en y=54); al cambiar de pestaña el encabezado "salta" (23-estudio-0.png vs 20-entrenos-0.png).
6. Hoja "Registrar": Estudio y "Ánimo y sueño" quedan fuera de pantalla bajo un hueco en blanco, sin pista de scroll; y la hoja mezcla filas, chips y "Otra cantidad" (14-registrar.png, 41-registrar-scroll.png).
7. Los avisos (toast) tapan el botón principal: "Comida guardada" sobre "Anotar comida", "Peso guardado" sobre "Anotar peso", "Cardio guardado" sobre la lista (36-comida-guardada.png, 81-fisico-tras-0.png, 102-cardio-guardado.png).
8. Alta: la bienvenida muestra 2 de 4 beneficios sin pista de que se desplaza; el paso 5 (objetivo) aparece ya desplazado con el título cortado porque hereda el scroll del paso 4 (01-inicio-onboarding.png, 09-onb-paso5.png). Tecleando rápido, los campos de fecha pierden dígitos (14 -> 4); con ritmo humano lento funcionó (no concluyente).
9. Comida a mano: "Nombre del plato" y "Qué comiste" parecen lo mismo; al pulsar "Calcular con IA" no hay indicador de carga y el resultado (kcal y lista de ingredientes) cambia fuera de la vista (31-manual-0.png, 33-ia-resultado.png). La IA respondió rápido y útil (412 / 425 kcal, ingredientes ajustables).
10. La meta de agua pasó de 2,5 L a 2 L del día 1 al día 2 sin avisar (13-inicio-d1-0.png vs 90-d2-inicio.png).
11. Iconos confusos: el rayo vale para Calorías, Comida, "Calcular con IA" y "Entrenar o caminar"; "Foto" y "Galería" llevan el mismo destello de IA; el botón ▷ de Estudio y la lupa de Nutrición no tienen texto (30-anotar-comida.png, 21-nutricion-0.png, 23-estudio-0.png).
12. Resumen del día con IA repite el resumen local justo encima, escribe "7.5 horas" mientras la app usa "7,5 h", y hay dos "Leer en voz alta" con distinto peso visual (123-resumen-ia.png).

Otros (no entran en el estructurado): interruptores apagados gris con círculo oscuro, casi iguales al encendido en tamaño (16-ajustes-1.png); "Meta diaria" es un muro de texto pequeño con enlaces subrayados (110-meta.png); "Tu año" solo muestra diciembre con mucho vacío (130-ver-ano.png); cuadrícula de puntos de Constancia sin explicación (43-animo-card.png); "Dormiste - [-][+]" con "Listo" suelto (45-sueno.png); con texto "Más grande" Ajustes desalinea "Último registro" (170); la papelera del historial de peso no pidió confirmación (no probé a pulsarla).

## Lo mejor
- Oscuro y texto grande funcionan casi sin roturas; mucho mejor de lo esperado.
- Los anillos de Inicio dan el estado del día de un vistazo; "Hecho" con check verde cuando caminar cuenta.
- Cronómetro de estudio: tarjeta "Estudiando 39:57" en Inicio y la duración rellena sola el formulario.
- Temporizador de descanso entre series, sesión de entreno recuperada tras cerrar, avisos para <18 años.
- Registro de peso y estudio en pocos toques; IA de comida y análisis con tono claro.

## Frustraciones
- Botones con "..." en los dos sitios donde más se necesita saber qué hacen.
- Hay que adivinar qué es "Meta", "Otra tarjeta", el ▷ y la lupa.
- Registrar algo a veces exige scroll dentro de hojas; Registrar + barra inferior ocupan casi un cuarto de la pantalla.
- Lo que escribí en la serie 2 no se guardó.
