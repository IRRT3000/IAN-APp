# Informe de Valeria — ronda 4

**Perfil:** 24 años, quiere bajar de peso (74,6 → 63 kg), principiante en el gym (máquinas 3 días), camina; anota comidas por texto con IA, agua y peso; lee el consejo y el resumen del día; móvil nivel medio · **Días vividos:** 5 (lun 14 – vie 18 dic 2026, mañana, tarde y noche) · **IA:** real · **Llamadas a la IA:** 12 (1 validación de clave, 4 consejos, 5 análisis de comida por texto contando una petición repetida en los chilaquiles, 1 resumen con IA; 1 comida analizada que no guardé)
**Nota general (1–10):** 7 (ronda anterior: primera vez)

Commit `0587a7f`, web en 127.0.0.1:8099, Playwright 412×915, perfil `/tmp/ixn-perfiles/r4-valeria`. Pestaña Estudio oculta y fuera de «Qué cuenta en tu día» (no estudio).

## Fallos encontrados

### F-1 · El consejo del día desaparece tras el segundo registro de la mañana
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Inicio, tarjeta «Consejo del día»
- **Pasos para reproducir:** 1. Con clave, abrir Inicio por la mañana: sale el consejo. 2. Anotar el desayuno: al volver, el consejo se renueva (bien). 3. Anotar otra cosa en la misma franja (una manzana) y volver a Inicio.
- **Esperado:** sigue el último consejo (o uno nuevo). · **Real:** la tarjeta desaparece entera y no vuelve en toda la mañana; no hay «Otra tarjeta» ni aviso. Sin red no pasa: es la caché (`renovaciones: 1` y la firma ya no coincide → devuelve vacío).
- **Estado guardado (localStorage):** coincide (consejo guardado con firma `e0|c1|…`, `renovaciones: 1`; la interfaz no lo enseña)
- **Captura:** `Valeria-r4-capturas/05b-consejo-desaparece.png`

### F-2 · Caminar cuenta como día de entreno y «cumple» la meta del gym
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Inicio («Tu constancia») y Entrenos
- **Pasos para reproducir:** 1. Meta de 3 días que cuenta «Entreno». 2. Lunes gym + caminata, martes solo «Caminé 30 min», miércoles gym. 3. Mirar Entrenos el miércoles; el viernes, tras el tercer gym y otra caminata el jueves.
- **Esperado:** «2 de 3» el miércoles (solo fui 2 veces al gym). · **Real:** miércoles «¡Meta de la semana cumplida!» y «Entrenaste 3 de 3 días»; el viernes «Entrenaste 5 días esta semana» y «Entrenaste 5 de 5 días desde tu primer registro». El anillo «Entreno» del martes y el jueves sale «Hecho» por una caminata de 20 min.
- **Estado guardado (localStorage):** coincide (la caminata se guarda como ejercicio «Caminar», grupo Cardio, en entrenamientos)
- **Captura:** `Valeria-r4-capturas/17-inicio-viernes.png`

### F-3 · «Editar perfil» devuelve el peso actual al del primer día
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Físico → Editar (paso «Tu estatura y peso»)
- **Pasos para reproducir:** 1. Martes, anotar 74,3 kg. 2. Físico → Editar → Continuar hasta estatura: «Peso de hoy» trae 74,6 (el del alta). 3. Seguir y «Guardar cambios».
- **Esperado:** «Peso de hoy» con 74,3. · **Real:** el perfil vuelve a `pesoKgActual: 74.6`. Físico sigue enseñando 74,3 (lo saca de los pesajes), así que no vi un número malo en pantalla, pero el perfil y la gráfica no coinciden.
- **Estado guardado (localStorage):** no coincide (perfil 74,6; último pesaje 74,3)
- **Captura:** sin captura

### F-4 · El resumen con IA me pide comer más cuando estoy bajando de peso
- **Tipo:** ux (IA) · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Inicio → Resumen del día → Resumen con IA (jueves 21:30, 1165 de 1600 kcal)
- **Pasos para reproducir:** 1. Objetivo «Bajar de peso». 2. Quedarse 435 kcal por debajo de la meta. 3. Pedir «Resumen con IA».
- **Esperado:** que lo cuente como bien (la meta es un techo) o que hable de la proteína (73 de 131 g). · **Real:** «Faltó llegar a la meta de calorías… Come algo nutritivo y descansa bien esta noche.» A las 21:30, para mí es invitarme a cenar otra vez. Tampoco menciona la proteína.
- **Estado guardado (localStorage):** no comprobado
- **Captura:** `Valeria-r4-capturas/13-resumen-ia.png`

### F-5 · «Por ejemplo: 4 pechugas de pollo»
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio, tarjeta del día de proteína
- **Pasos para reproducir:** 1. Tener 21–30 g de proteína a media tarde. 2. Volver a Inicio.
- **Esperado:** un ejemplo que quepa en mis calorías. · **Real:** «Te faltan 110 g de proteína hoy. Por ejemplo: 4 pechugas de pollo (30 g cada una).» (lunes y jueves; el martes y el viernes «3 pechugas»). Me hace sentir que nunca voy a llegar.
- **Estado guardado (localStorage):** no aplica
- **Captura:** `Valeria-r4-capturas/17-inicio-viernes.png`

### F-6 · Meta propia de 1100 kcal sin ningún aviso
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Nutrición → Editar meta diaria → Meta propia
- **Pasos para reproducir:** 1. Escribir 1100 kcal (mi gasto estimado es unas 2140). 2. «Guardar meta».
- **Esperado:** algún aviso, aunque sea adulta (el aviso del 90 % es solo para menores). · **Real:** se guarda directo («Meta guardada»), con macros 90/116/30. Lo volví a dejar en automática.
- **Estado guardado (localStorage):** coincide (`modo: manual, calorias: 1100`)
- **Captura:** sin captura

### F-7 · Un error de dedo en las calorías arrastra los macros y no avisa
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Nutrición → tocar una comida → Editar comida
- **Pasos para reproducir:** 1. Abrir «Desayuno avena» (460 kcal; P 21, C 71, G 11). 2. Escribir 46 en calorías y guardar. 3. Volver a abrirla y poner 460.
- **Esperado:** aviso de que no cuadra, o que al volver a 460 los macros regresen a 21/71/11. · **Real:** con 46 los macros bajan en proporción (2,4/8,2/1,3), así que el aviso «Las calorías no cuadran» nunca sale. Al volver a 460 quedan 24/82/13: se suman 11 g de carbohidratos por el redondeo. El aviso al crear una comida sí funciona: 50 kcal con macros que suman 500 → «Usar 500 kcal».
- **Estado guardado (localStorage):** coincide con la interfaz (460; 24/82/13)
- **Captura:** `Valeria-r4-capturas/10-aviso-kcal.png` (el aviso al crear, que sí sale)

### F-8 · La porción ignora mi corrección si solo cambio las calorías
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Editar comida → Porción
- **Pasos para reproducir:** 1. Avena de 460 kcal → corregir a 380. 2. Tocar «½».
- **Esperado:** 190. · **Real:** 230, la mitad de lo guardado; al tocar «1» vuelve a 460 y se pierde el 380. Es lo que pide la Spec 276 (CA-2), pero no lo entendí. Si edito antes un macro, sí escala desde lo corregido (400 → ½ = 200). Funciona como dice la spec, pero confunde.
- **Estado guardado (localStorage):** no comprobado para este caso
- **Captura:** sin captura

### F-9 · Estatura con decimal: la acepta, pero guarda 162 y mezcla punto y coma
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Alta, paso 4, y Editar perfil
- **Pasos para reproducir:** 1. Escribir 161,5. 2. Mirar el resumen. 3. Guardar.
- **Esperado:** ver 161,5 en todas partes. · **Real:** el resumen dice «161.5 cm» (con punto) junto a «74,6 kg» y el IMC usa 161,5; al guardar, el perfil y Físico dicen 162 cm (la Spec 277 CA-7 lo pide así). Me pareció que no me hizo caso.
- **Estado guardado (localStorage):** coincide (`alturaCm: 162`)
- **Captura:** `Valeria-r4-capturas/01-alta-estatura.png`

### F-10 · Al reabrir un ejercicio en curso se pierde la sugerencia
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Entreno en vivo
- **Pasos para reproducir:** 1. Con «Usar en mi próxima sesión» guardado, empezar «Prensa de piernas 45°»: sale «Sugerencia de tu próxima sesión: 45 kg × 13, 12, 12» y «Usar lo de la última vez». 2. Cambiar las repeticiones de la serie 1 y cerrar la app. 3. Volver a Entrenos.
- **Esperado:** que siga el aviso y se pueda volver a la sugerencia. · **Real:** el ejercicio se reabre con mis datos, pero sin el aviso, sin «Usar lo de la última vez» y sin «Volver a la sugerencia». No vi «Volver a la sugerencia» en ningún momento.
- **Estado guardado (localStorage):** la sugerencia pendiente sigue guardada (coincide)
- **Captura:** sin captura

### F-11 · Inicio me empuja a cosas que no son para mí
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio
- **Detalle:** el primer día, «¿Tu primer entreno? Empieza con un plan en casa, sin material», aunque voy al gym. El martes (descanso) sale «Aún no entrenas hoy. Te faltan 2 días esta semana». El consejo queda escondido detrás de la tarjeta de ánimo y sueño hasta que anoto las dos cosas. Si un día no anoto el sueño, no veo consejo salvo con «Otra tarjeta».
- **Estado guardado (localStorage):** no aplica · **Captura:** sin captura

### F-12 · Comida por texto: los chilaquiles parecen bajos
- **Tipo:** no-concluyente · **Gravedad:** menor · **Confianza:** baja
- **Detalle:** «chilaquiles verdes con pollo, un poco de crema y queso, porción mediana» → 485 kcal, con 80 g de totopos fritos = 240 kcal (sale a 3 kcal/g; un totopo frito suele andar en 5). Ese día hubo 2 peticiones a la IA para un solo análisis. No pude confirmar si fue un reintento.
- **Estado guardado (localStorage):** coincide (485; 30/38/24) · **Captura:** sin captura

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Consejo del día (lun, mañana) | Automático tras agua, ánimo y sueño | «Empieza a registrar tus comidas… anota tu primera comida del día.» | 4 |
| Consejo renovado (lun, tras desayuno) | Automático | «Empieza con la fuerza… completar 1 sesión de entreno de tus 3 semanales.» | 4 |
| Consejo (lun, noche) | Automático | «Hoy ya bebiste 500 ml de 2000… beber un vaso más y sumar 250 ml.» (me faltaba 1,5 L) | 3 |
| Consejo (mar, mañana) | Automático | Título «Aumenta la proteína en tu comida», pero el texto dice que aún no anoto comida | 3 |
| Comida por texto ×4 guardadas | Avena, tacos, huevos con jamón, chilaquiles | Ingredientes que cuadran con el total (460, 485, 356, 485); añadió aceite a los huevos sin que lo dijera | 4 |
| Comida por texto (molletes, sin guardar) | 2 molletes con frijoles, queso y pico de gallo | 525 kcal, desglose razonable | 4 |
| Resumen con IA (jue, noche) | Botón «Resumen con IA» | «Faltó llegar a la meta de calorías… Come algo nutritivo» (ver F-4) | 2 |
| Explicar con IA (Mi próxima sesión) | No la gasté: llegué al tope de 12 | Con la IA bloqueada: «No se pudo redactar con IA. Te dejo la explicación de la app.», sin diálogo | — |

Tildes bien en todo; no vi frases cortadas ni texto en inglés.

## Novedades de esta versión
- Una sola sugerencia: coincide entre «Mi próxima sesión» («Mantén 45 kg y busca 13 repeticiones en la primera serie») y el entreno en vivo (45 × 13, 12, 12). Antes de las 3 sesiones dice «Necesito más sesiones… Llevas 1 de 3». Bien.
- «La última vez · miércoles 16 de diciembre» + «Objetivo de hoy» claros. Pero «Repetir» es el botón oscuro y «Usar objetivo» el secundario; de principiante, toqué «Repetir» por instinto.
- Meta ajustada: bajó de 1610 a 1600 tras pesarme y no avisó (es menos de 50 kcal): correcto.
- Aviso de calorías que no cuadran al crear: funciona (F-7 para el hueco al editar).
- Constancia con meta de días: ver F-2.

## Uso diario
- Qué usaría cada día y qué no: comida por texto con IA (lo mejor, en 15 s tengo los ingredientes), agua desde «Registrar», pesarme en ayunas, «Caminé 30 min» de un toque y el entreno en vivo con «Objetivo de hoy». No usaría Estudio (lo oculté sin problema) ni las fotos.
- Qué me haría borrar la app: que el consejo desaparezca justo cuando registro más (F-1) y que la IA me diga que coma más de noche (F-4). Si estoy a dieta, eso me hace desconfiar de todo lo demás.
- Momentos de frustración o confusión: celebrar «Meta de la semana cumplida» el miércoles por una caminata (F-2); las «4 pechugas» (F-5); poner 161,5 y ver 162; la porción que no respeta mi corrección (F-8); no saber que el consejo estaba detrás de «Otra tarjeta».

## Pago
- ¿Pagaría $59 MXN al mes? No: es casi lo que cuesta una app de conteo conocida y aquí la IA aún se equivoca de enfoque con mi objetivo.
- ¿$399 MXN al año? Probablemente sí, por la comida por texto y la progresión del gym, si arreglan F-1, F-2 y F-4.

## Huecos de cobertura
- «Explicar con IA» de Mi próxima sesión con IA real: no la pude probar, ya había usado las 12 llamadas (solo vi el texto que sale cuando falla).
- «1:30 = 90 s» en ejercicios por tiempo: no hago ejercicios por tiempo.
- Metas seguras para menores: tengo 24 años, no aplica.
- Notificaciones, cámara, código de barras y fotos de comida o progreso: no se pueden probar en este entorno.
- «Analizar mi sesión» y «Explicar mi progreso» (IA): sin presupuesto de llamadas.

## Lo que falta para la tienda (3 cosas)
1. Que el consejo del día no desaparezca (F-1) y sea visible aunque no haya anotado el sueño.
2. Separar caminar de entrenar en la constancia y en la meta semanal (F-2).
3. Que la IA y las tarjetas entiendan «bajar de peso»: las calorías son un techo, con ejemplos de proteína realistas y algún aviso con metas propias muy bajas (F-4, F-5, F-6).
