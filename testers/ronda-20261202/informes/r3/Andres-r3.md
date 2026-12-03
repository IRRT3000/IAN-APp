# Informe de Andres — ronda 3

**Perfil:** 22 años, gym 5 días (empuje, tirón, pierna), quiere ganar músculo, usa rutinas, Live Mode, récords y progreso; móvil experto · **Días vividos:** 5 (lun 7 a vie 11 dic 2026, mañana/tarde/noche) · **IA:** simulada (peticiones a Gemini bloqueadas, sin clave) · **Llamadas a la IA:** 0
**Nota general (1–10):** 7,5 (ronda anterior: no tengo la nota a mano)

Para tener 3 sesiones por ejercicio pasé al historial lo de la semana anterior (banca, militar, dominadas y remo del 30 nov al 4 dic), usando el selector de días de Entrenos. Además hice en vivo Empuje (lun y jue), Tirón (mar y vie) y Pierna (mié). Comprobé el `localStorage` después de cada guardado importante: coincide en todo (series, volumen, kilos movidos, peso, sueño, comidas).

## Quejas anteriores (solo si repites)
| Queja anterior | Estado (arreglado / sigue / empeoró) | Nota |
|---|---|---|
| Análisis de sesión cortado con «…» | no comprobado | Sin IA el botón está desactivado |
| IA sin tildes | no comprobado | IA simulada |
| Consejo del día que gasta llamadas y repite agua | no comprobado | Sin clave la tarjeta está desactivada |
| Consejo viejo dentro de la franja | no comprobado | Igual que arriba |
| Dibujo de comida guardable con 0 kcal | no comprobado | La foto necesita IA |
| Editar una serie tras terminar no actualiza récords ni análisis | arreglado (récords/progreso); análisis sin comprobar | Sentadilla 90×7 → 100×6: máx, 1RM 120, volumen y kilos movidos se actualizan al momento (captura 06) |
| Dominadas «0 kg × 10» y «1RM —» | arreglado | Ahora «Peso corporal × 9», gráfica de reps y sin 1RM (captura 05) |
| «3 años y 3 meses y 2 días» | arreglado | Ahora «3 años, 3 meses y 2 días» |
| Que la IA me diga cuándo subir de peso | a medias | Ya hay tarjeta «Mi próxima sesión» sin IA, pero en 4 sesiones de banca nunca me dijo «sube»; además dos sugerencias se contradicen (F-2) |

## Fallos encontrados

### F-1 · Los botones de IA parecen activos pero no hacen nada
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Entrenos (Rutina terminada → «Analizar mi sesión»), Inicio (tarjeta «Consejo del día con IA»), Progreso («Explicar con IA», «Explicar mi progreso»)
- **Pasos para reproducir:** 1. Sin clave de Gemini, terminar una rutina. 2. Tocar «Analizar mi sesión».
- **Esperado:** botón en gris o un texto visible «Activa la IA gratis en Configuración» con enlace, como ya hace Nutrición. · **Real:** se ve igual que un botón activo y al tocarlo no pasa nada. La explicación solo está en la etiqueta de accesibilidad (`aria-disabled`).
- **Estado guardado (localStorage):** no aplica
- **Captura:** `Andres-r3-capturas/01-rutina-terminada-ia-gris.png`, `03-consejo-dia-sin-ia.png`

### F-2 · Dos sugerencias distintas para el mismo ejercicio
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Progreso de press banca y «Empezar ejercicio» → press banca
- **Pasos para reproducir:** 1. Banca con 70×8,8,8 el jueves. 2. «Ver progreso»: dice «Mantén 70 kg y busca 9 repeticiones en la primera serie». 3. «Empezar ejercicio» → banca: dice «Objetivo de hoy: 70 × 9 · 70 × 9 · 70 × 9 kg».
- **Esperado:** un solo criterio. · **Real:** una dice +1 rep en la primera serie y la otra +1 rep en todas. No sé a cuál hacer caso.
- **Estado guardado (localStorage):** coincide
- **Captura:** `Andres-r3-capturas/09-dos-sugerencias-distintas.png`

### F-3 · «Usar lo de la última vez» no tiene vuelta atrás
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entreno en vivo con sugerencia precargada
- **Pasos para reproducir:** 1. En Progreso, «Usar en mi próxima sesión». 2. Empezar la rutina: precarga 70×8,8,8 con aviso (bien). 3. Tocar «Usar lo de la última vez».
- **Esperado:** poder volver a la sugerencia. · **Real:** carga 70×8,8,7 (correcto), pero el aviso desaparece y no se puede recuperar la sugerencia.
- **Estado guardado (localStorage):** coincide
- **Captura:** `Andres-r3-capturas/07-precarga-sugerencia-en-vivo.png`

### F-4 · «La última vez · jueves 10 de diciembre» cuando es hoy
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** ejercicio suelto en vivo
- **Pasos para reproducir:** 1. Hacer banca en la rutina del jueves. 2. El mismo jueves, «Empezar ejercicio» → banca.
- **Esperado:** «La última vez · hoy». · **Real:** pone la fecha completa del mismo día.
- **Estado guardado (localStorage):** no aplica · **Captura:** `09-dos-sugerencias-distintas.png`

### F-5 · La meta de calorías cambia con cada pesaje
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Registrar → Peso
- **Pasos para reproducir:** 1. Anotar 72,8, luego 72,6 y luego 73,0 en días seguidos.
- **Esperado:** ajustar con la tendencia semanal, no con cada pesaje. · **Real:** «Tu meta se ajustó a 2950 kcal por tu nuevo peso», luego vuelve a 2940 y otra vez a 2950. Son 10 kcal arriba y abajo con aviso casi cada día. Mete ruido.
- **Estado guardado (localStorage):** coincide · **Captura:** sin captura

### F-6 · Tarjeta de la semana con tono de principiante
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Inicio → «Otra tarjeta» → «Tu semana pasada»
- **Pasos para reproducir:** 1. Tener una meta de 5 días de entreno. 2. Ver la tarjeta.
- **Esperado:** algo acorde a la meta de 5 días. · **Real:** «Activo 2 de 7 días. Esta semana, prueba con 3 días: un vaso de agua anotado ya cuenta». A alguien que entrena 5 días le suena raro.
- **Estado guardado (localStorage):** no aplica · **Captura:** sin captura

### F-7 · Detalles de peso corporal y de mensajes de primera vez
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entrenos / Progreso
- **Real:** en la lista del día pone «Mi peso × 9» y en Progreso «Peso corporal × 9», dos nombres para lo mismo. La tarjeta de dominadas dice solo «3 series», sin el total de repeticiones. La primera Pierna dice «Sin récords hoy», mientras que el primer Empuje decía «Primera sesión hecha».
- **Estado guardado (localStorage):** coincide · **Captura:** `05-progreso-dominadas.png`

### F-8 · En la gráfica, las fechas de los extremos no caen bajo sus puntos
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Progreso de press banca
- **Real:** las etiquetas «30/11» y «10/12» quedan pegadas a los bordes y no bajo su punto.
- **Captura:** `Andres-r3-capturas/08-grafica-progreso-banca.png`

### F-9 · La sugerencia usada sigue guardada después de entrenar
- **Tipo:** no-concluyente · **Gravedad:** menor · **Confianza:** baja
- **Real:** `progresion_pendiente_v1` conserva banca, remo y dominadas después de haber hecho esas sesiones. En la siguiente rutina no se volvió a precargar, así que no lo vi como fallo. Además, el perfil guarda `objetivoElegido:false` aunque elegí «Ganar músculo», y el primer chequeo físico dice «Recién iniciado», cuando llevo 3 años entrenando. No vi efecto en pantalla; no pude confirmarlo.

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Entrenos | Analizar mi sesión | Nada: botón desactivado sin aviso visible | 1 |
| Inicio | Consejo del día | Nada: tarjeta desactivada sin aviso visible | 1 |
| Progreso | Explicar con IA | Nada: desactivado | 1 |
| Nutrición | Foto IA | Muestra «Para analizar fotos con IA, actívala gratis en Configuración» (bien) | 3 |
| Mi próxima sesión (sin IA) | Sugerencia | «Repite 70 kg × 8. La última vez quedaste corto en la serie 3» | 4 |

## Uso diario
- **Qué usaría cada día y qué no:** rutinas (copiar PPL y poner pesos fue rápido), Live Mode (precarga lo de la última vez, descanso, récords, retoma si cierro), Ver progreso y «Mi próxima sesión», el registro de peso y las comidas a mano con proteína. No usaría estudio. Sin IA, las fotos de comida no sirven.
- **Qué me haría borrar la app:** que la sugerencia nunca me diga «sube peso» o que me dé dos consejos opuestos (F-2). La regla de «+1 rep en la primera serie» está bien, pero quiero ver cuándo toca subir a 72,5.
- **Momentos de frustración o confusión:** tocar «Analizar mi sesión» y que no pase nada (F-1). El sueño se ajusta de media hora en media hora: para corregir un valor hay que tocar muchas veces. Y el aviso de la meta casi cada mañana (F-5).

## Pago
- ¿$59 MXN al mes? No: lo que más uso (rutinas, Live Mode, progreso) funciona sin IA y lo siento gratis. ¿$399 MXN al año? Tal vez, si la IA analiza bien la sesión y me dice claramente cuándo subir peso.

## Huecos de cobertura
- IA real (calidad de análisis, tildes, consejo del día y su aviso sin conexión): sin clave, todo está desactivado y no se llega a esos caminos.
- Fotos de comida y de progreso, cámara, notificaciones, hápticos: no se pueden probar en web.
- Sesión de más de 3 semanas (descarga, subir peso tras varias sesiones completas) y la regla de menores: no encajan con 5 días ni con mi edad.

## Lo que falta para la tienda (3 cosas)
1. Avisos visibles (no solo para lector de pantalla) en todos los botones de IA cuando no hay clave.
2. Un solo motor de progresión, que diga explícitamente cuándo subir peso.
3. Pulir textos: «hoy» en lugar de la fecha del día, tarjeta semanal según la meta y una sola etiqueta para el peso corporal.
