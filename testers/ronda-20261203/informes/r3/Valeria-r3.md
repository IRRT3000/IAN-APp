# Valeria (17, Android pequeño, una mano) - Ronda 3, commit a2843c2
Viewport 360x740, claro (algo en oscuro). 3 días (9, 10 y 11/12/2026), mañana y noche. 6 llamadas a Gemini (de 8).
Nota general: 7,5/10. Nota de diseño: 7,5/10.

## Quejas de la ronda anterior
- Botones de peso cortados en el entreno: ARREGLADO (-2,5 kg / +2,5 kg / -1 rep / +1 rep enteros).
- "Volver a analizar" cortado: ARREGLADO (se ve entero, 44-analisis / 45-analisis-1).
- Ayuda del mapa de colores contraria a la leyenda: ARREGLADO (80-ayuda-mapa, "más intenso = más completo").
- Encabezado de Estudio salta 4 px: ARREGLADO (los 5 títulos están a la misma altura).
- Hoja Registrar oculta Estudio y Ánimo y sueño: ARREGLADO a medias (se ven al hacer scroll, pero no hay pista de que se pueda).
- Toasts tapan el botón principal: ARREGLADO en la hoja (aviso dentro: "Sumaste 250 ml / Deshacer"); pero ahora el toast de arriba tapa el título.
- Comida a mano confusa e IA sin carga: ARREGLADO (51-manual, "Calculando...", ingredientes ajustables).
- Iconos repetidos o sin texto: SIGUE (chispa en Foto y Galería; lupa, "i" y play sin texto).

## Hallazgos (ordenados)
1. Consejo del día obsoleto: tras guardar 608 kcal sigue diciendo "Anota tu primera comida" (76-consejo, 75-inicio-noche2). Medio, bug.
2. Primera tecla perdida al escribir en campos numéricos justo tras tocar (160 -> 60, 62 -> 2, 14 -> 4) en el alta (09-onb-p5, 08-estatura). Si espero medio segundo va bien. Medio, confianza media (puede ser de Playwright).
3. El toast superior ("Comida guardada", "Peso guardado") pisa el título de la pestaña y el engranaje (57-comida-guardada, 63-peso-guardado). Menor, visual.
4. Hoja Registrar: "Ánimo y sueño" queda cortado abajo sin pista de scroll (15-registrar vs 16-registrar-scroll). Molesto.
5. Resumen de estudio con IA muy largo y denso para una chica de 17 (72-resumen, 73-resumen2): 5 bloques y un "Ver análisis detallado". Útil pero pesado. Molesto, ux.
6. Análisis de sesión de entreno repite los números que ya veo y "Cerrar" queda flotando sin alinear (45-analisis-1). Menor.
7. Iconos sin texto: "i" suelto en Nutrición (47-nutricion), lupa junto a "Anotar comida", play junto a "Nueva sesión", icono de intercambio arriba a la derecha en el modo en vivo (28-ejercicio). Molesto.
8. "Otra tarjeta" en Ánimo y sueño (22-sueno-8h): no se entiende qué cambia; "Listo" flota sola bajo el paso (22). Molesto.
9. Sueño: sin dato, el primer "+" salta a 6,5 h y el contador va de 0,5 en 0,5; para llegar a 8 h hay 3 toques. Menor.
10. "Sin descanso" queda cortado fuera de pantalla antes de terminar la serie 1 (28-ejercicio) y luego baja a otra línea (30). Menor, visual.
11. Nueva materia: chips Escuela/Personal + "Añadir" gris parecen deshabilitados (68-nueva-materia); "Guardar sesión" parece activo con el formulario vacío (66). Menor, ux.
12. Gráfica de Estudio: una barra negra gigante sola con etiquetas de semana (99-plan2); pesa más que el resto de la pantalla. Menor, visual.

## Lo mejor
- La IA responde en 5-10 s con skeleton / "Calculando..." y el resultado se entiende (608 kcal para 3 tacos, con ingredientes ajustables).
- Modo en vivo: números grandes, descanso automático, se reanuda si cierro la app, entrena con una mano.
- Alta en 5 pasos clara; las hojas y la ayuda "¿Qué significa?" explican sin jerga.
- Modo oscuro limpio (90-dark-inicio, 95-dark-nueva-sesion).

## Frustraciones
- Tengo que adivinar qué hace "Otra tarjeta", la "i" y el play.
- Textos de IA largos: me rindo a mitad.
- El toast tapando el título me hace pensar que falló.
- No puedo confirmar nada del teclado móvil real, solo web: ver hallazgo 2.
