# Valeria (17, Android pequeño, una mano) - ronda 4, commit ad73095
Viewport 360x740, 3 días (14-16/12/2026) mañana y noche. IA real usada unas 7 veces (probar clave, calcular comida, consejo del día x2-3, análisis de entreno, resumen de estudio). Capturas en Valeria-capturas/.

**Nota general: 7,5/10. Nota de diseño: 7/10.**
Se ve limpia y se entiende casi todo en 5 segundos. Lo que más me frena: tarjetas de IA largas, el toast que tapa contenido, y detalles sin pulir ("Listo" suelto, "Cerrar" flotando).

## Quejas de la ronda anterior
- Consejo del día obsoleto: ARREGLADO (tras guardar 450 kcal pasó a "Suma agua para apoyar tu comida"; 15-consejo).
- Primera tecla perdida en numéricos: ARREGLADO (160, 68, 60, 67.6 esperando 150 ms, todo bien; 03-onb-p4b).
- Toast pisa título/engranaje: ARREGLADO el título, pero ahora el toast va abajo y tapa contenido (ver hallazgo 3).
- Registrar cortado sin pista: ARREGLADO (ahora dice "Desliza para ver más"; 06-registrar).
- Resumen de estudio denso: SIGUE (31-resumen, 31b).
- Análisis de entreno repite números y "Cerrar" flota: SIGUE (25b-analisis).
- Iconos sin texto: ARREGLADO en casi todo ("Sobre tu meta", "Buscar", "Convertir", "Crono"); quedan iconos sueltos en Materias y papelera de Historial.
- "Otra tarjeta" y "Listo" flotando: "Otra tarjeta" ahora es "Ver otro consejo" (mejor), pero "Listo" SIGUE suelto (19a).

## Hallazgos (por importancia)
1. **Resumen de estudio con IA: 6 bloques** (31-31c). Estudio > Resumen de hoy. Párrafo largo + chip de tiempo + chip de materia + "Temas por repasar" + "Puntos clave" (repite lo del párrafo) + "Recomendaciones para mañana" + "Ver análisis detallado". Esperado: 2-3 ideas cortas. Real: ~3 pantallas de texto; "Puntos clave" repite 45 min y 5 ejercicios que ya sé. Molesto.
2. **Análisis de sesión de entreno repite mis datos y "Cerrar" flota** (25b). Título "Buen inicio con 12 y 10 repeticiones" + viñetas "Hiciste 12... Hiciste 10..." = lo que ya veo. Lo útil es "Próxima vez". "Cerrar" es texto suelto, sin alinear con nada.
3. **Toast tapa contenido** (13-toast-comida, 33-peso-toast, 52-fisico-d16). "Comida guardada" tapa "Otra cantidad"; "Peso guardado" tapa la fila "68 kg" y la frase bajo la gráfica. Debería subir encima del contenido o no solaparlo.
4. **Mood/sueño inline queda bajo la cabecera pegajosa** (18-tap-animo). Tocar el anillo de Ánimo lleva a la tarjeta, pero "¿Cómo estás hoy?" queda oculto bajo "Hola, Valeria" y los números 1-5 cortados arriba. Desde Registrar > Ánimo y sueño no hay scroll: caigo arriba y no veo dónde se anota (17a-17c).
5. **"Listo" suelto y "Ver otro consejo" huérfano** (19a). Bajo "Dormiste 8 h Guardado" aparece "Listo" solo, a la derecha, sin forma de botón. "Ver otro consejo" bajo la tarjeta de ánimo parece de otra cosa. "Dormiste" sin unidad al principio ("—").
6. **Onboarding paso 5 empieza con scroll heredado** (03-onb-p5). Título "¿Cuál es tu objetivo?" cortado arriba; viene del scroll del paso 4. Bienvenida: de 4 beneficios solo se ven 2 sin pista de scroll (01-inicio-frio).
7. **Iconos sin texto que quedan**: Materias (editar/archivar/borrar juntos, 53-materias) y papelera en Historial de peso (52b) sin confirmación visible; riesgo de borrar sin querer con una mano.
8. **Aviso de privacidad entre Galería y Manual** (11-anotar-comida): la frase pequeña separa "Galería" de "Manual", parece que Manual también envía datos.
9. **Campos de calorías parecen rellenos** (12-manual): "Ej. 450" y "Ej. 25" en negrita y grandes se leen como valor real; sin borde visible. "Guardar" apagado sin decir por qué hasta que se hace scroll.
10. **Cajas/estilos inconsistentes**: "Nuevas" fotos con borde discontinuo (10-Físico-a), "Nueva materia" también discontinua; enlaces subrayados tipo web en Meta diaria ("Usar meta automática", 43-meta). Cada pantalla parece de una app distinta.
11. **Detalles menores**: "180 s" cae a segunda línea sola en Descanso (21-ejercicio); "aproximado" repetido en cada plato (45-buscar); decimal "67.6" en el campo y "67,6" al guardar; gráfica de peso con eje 65-71 aplasta el cambio (52); el glosario "¿Qué significa?" abre a mitad (primer término sin título, 51); un resto de la barra verde de la tarjeta asoma bajo la cabecera pegajosa al hacer scroll (05b).
12. **Meta de agua cambia de 2,5 L (día 14) a 2 L (día 15) sin avisar** (40-d15-inicio, 43-meta). No concluyente: puede ser por peso o por entreno, pero no se explica.

## Lo mejor
- Alta rápida y clara (5 pasos, barra de progreso, IMC al instante); aviso para menores de 18 en la meta, muy bien.
- Anillos de Inicio y tocar uno para anotar: una sola acción.
- Registrar con agua y "Sumaste 250 ml / Deshacer" en la propia hoja.
- Calcular comida con IA: resultado correcto (450 kcal, ingredientes ajustables) y rápido.
- Serie hecha con descanso automático; ilustraciones del catálogo se entienden.

## Frustraciones
- Textos de IA demasiado largos para leer de pie.
- Toast tapando lo que acabo de guardar.
- No saber dónde quedó la tarjeta de ánimo/sueño tras tocar.
- Ajustes interminable (8 pantallas) con muchos interruptores casi idénticos.
