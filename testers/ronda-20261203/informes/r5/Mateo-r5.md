# Mateo (24, 5 días de gym, viene de Hevy/MyFitnessPal) - Ronda 5, commit ad5c59f

Nota general: 7/10. Nota de diseño: 6,5/10.
Pasé el alta, definí metas, viví 19, 20 y 21/12 (mañana y noche). IA real usada unas 8 veces (validar clave, consejo del día x2-3, análisis de sesión, plan de repaso, resumen del día). No pude confirmar el modal de fotos de progreso (no se abrió en web).

## Quejas de la ronda anterior
- Gráfica de peso diminuta/plana/sin valores ni objetivo: SIGUE. Ahora mide ~135 px, pero el eje 74/77/80 deja los datos (75,8-76,6) en un hilo plano, sin valores y sin línea de meta (78 kg, que sí existe en Perfil).
- Etiqueta de fecha central desalineada: SIGUE con número par de puntos (4 puntos, '17/12' cae entre el 17 y el 18). Con 5 y 6 puntos coincide.
- Estudio > Estadísticas: SIGUE (barra gigante gris/blanca, semanas vacías como rayitas, '1 h' repetido, etiqueta superior '0 min' incoherente).
- Modo en vivo ± entre serie 1 y 2: SIGUE (se ven entre filas mientras la serie 1 está pendiente).
- Meta diaria 'Escríbelas aquí': SIGUE (pegado a 'Meta propia', huecos 52/38/23 px).
- Foco de Grasas cortado: SIGUE (falta el lado derecho del contorno).
- Sueño sin valor inicial: ARREGLADO a medias (arranca en 7 h, muestra 'Guardado'); sigue sin poder teclear y 'Listo' suelto.
- Guardar perfil activo sin objetivo: SIGUE (mismo aspecto con check; el error aparece encima al pulsar, eso sí está mejor).

## Hallazgos (por importancia)
1. Peso: gráfica plana sin valores ni meta. Físico, tras 4+ pesos. Esperado: eje ajustado a los datos, último valor etiquetado, línea de 78 kg. Captura: Mateo-capturas/29-fisico-4pesos.png, 98-fisico-d3.png
2. Estudio > Estadísticas ilegible. Estudio, bajar a Estadísticas. Captura: 50-estudio-stats.png, 94-estudio-stats-d3.png
3. Modo en vivo: botones ±2,5/±1 rep entre filas. Entrenos > Empezar ejercicio > Agregar serie. Captura: 39-serie2.png, 72-plantilla-empuje.png
4. La IA contradice a la app: el análisis dice 'consolida 8 reps con 82,5 kg' y 'Ver progreso' dice 'Próxima vez 80x9 · 82,5x7'. Captura: 56b-analisis-scroll.png, 57-ver-progreso.png
5. Meta diaria: textos pegados y huecos desiguales; '¿Tu médico...? Escríbelas aquí' no parece pulsable. Captura: 81-editar-meta.png
6. Foco de Grasas cortado en 'Registrar comida'. Captura: 33-manual-grasas-foco.png
7. Guardar perfil / Continuar con aspecto activo sin elegir. Captura: 09-guardar-sin-objetivo.png, 08-alta5.png
8. Toasts ('Peso guardado', 'Comida guardada', 'Cardio guardado') tapan los rótulos de la barra de pestañas. Captura: 29-fisico-4pesos.png, 34-comida-guardada.png
9. Entrenos: la fila de 4 cifras con cardio hace que 'Kilos movidos' se parta en dos líneas y desalinea. Captura: 80-cardio-guardado.png
10. Consejos/resumen de IA genéricos: 'gran inicio' a las 21:00, ignora que llevo 520 de 3020 kcal; el resumen repite lo que ya se ve. Captura: 55-consejo-ia.png, 97-resumen-ia.png
11. Comida: platos frecuentes solo 8 y sin proteína; chip 'Recientes' atenuado y partido en 2 líneas. Captura: 61-buscar-plato.png, 65-nutricion-dia2.png
12. Cronómetro de estudio: cerrar el modal tras 'Terminar' deja el cronómetro en pausa en la barra inferior. Captura: 85-terminar-cronometro.png, 91-plan-repaso.png
Menores: icono de flecha hacia abajo en 'Peso' (confuso si subes masa), 'Otro día' preselecciona 17/12 en vez de 18/12, 'Edad y experiencia 24 años · 3 años' ambiguo, números del calendario en gris sobre gris de bajo contraste.

## Lo mejor
- Entrenar es rápido: catálogo con ilustraciones, plantillas Empuje/Tirón, series precargadas de la sesión anterior, tipos de serie (calentamiento, dropset, fallo), descanso con +15 s y 'Saltar'.
- 'Recientes' y 'Copiar comidas de ayer' en Nutrición; formulario manual con Guardar desactivado claro.
- Agua: la hoja 'Registrar' se queda abierta con 'Deshacer'; peso con momento del día y pesaje de días anteriores.
- Validaciones en rojo, claras y en español; el alta se retoma con 'Seguir donde lo dejé'.
- 'Ver progreso' da récord, 1RM estimado y próxima sesión.

## Frustraciones
- Para ver mi progreso de peso real hay que adivinar sobre una gráfica casi plana.
- No puedo teclear las horas de sueño; solo pasos de media hora.
- La IA repite lo que ya veo y a veces choca con otra cifra de la app.
- Las gráficas de estudio parecen rotas.
- Los avisos tapan la barra de pestañas justo cuando quiero cambiar de pantalla.
