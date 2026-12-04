# Mateo (24, gym 5 dias, viene de Hevy y MyFitnessPal) - Ronda 4, commit ad73095
Movil 412x915, modo oscuro, Chromium. 4 dias (14 a 17/12/2026, manana y noche), perfil nuevo con alta completa. 6 llamadas a la IA (validar clave, analisis de sesion, explicar progreso, calcular comida, plan de repaso, resumen del dia). Capturas en Mateo-capturas/.

## Nota
- General: 7,5/10. Diseno: 7/10.
- Anotar series ya funciona como Hevy: teclear funciona, la serie 2 copia la 1, hay "La ultima vez", "Objetivo de hoy", "Usar objetivo", descanso y aviso de record. La IA ahora no se contradice.
- Lo que sigue flojo es lo que Mateo mas mira: las graficas (peso y estudio) y varios huecos y cortes de espaciado.

## Quejas de la ronda anterior
1. Teclear 2+ cifras: ARREGLADO. Probe 14/6/2002, 178, 76,4, 80, 100/8, 520/38/70, 75,8 con teclado y espera de 150 ms: todo bien. (Solo teclado de escritorio.)
2. Grafica de peso: SIGUE. Hay leyenda, 30 d/90 d/1 ano/Todo y Cambio/Minimo/Maximo, pero el trazado mide ~80 px, sin valores en puntos, sin linea de objetivo, eje 74/77/80 con datos entre 75,8 y 76,6 (linea casi plana), "76 kg" vs "76,4 kg".
3. Fecha del modal de progreso: ARREGLADO el choque con el valor; la fecha aun se parte en dos lineas ("15 de diciembre de / 2026").
4. Estudio > Estadisticas: SIGUE. Una barra blanca ancha pegada al borde derecho, tres semanas vacias, "Esta semana" y "Media semanal" con el mismo valor (1 h 50 min).
5. Alta: ARREGLADO "Paso 2 de 5" y el error de objetivo ahora sale pegado al boton; "Guardar perfil" sigue pareciendo activo sin elegir.
6. Meta diaria: SIGUE. "Escribelas aqui" pegado a "Meta propia"; enlaces con huecos desiguales; chips de agua con fila huerfana.
7. Modo en vivo 2a vez: SIGUE a medias. "Usar objetivo" y "Repetir" ya alineados y los placeholders son "kg/reps" la 1a vez; pero el bloque sigue empujando "Descanso entre series" y "180 s" queda cortado.
8. IA de sesion: ARREGLADO la contradiccion (dice "primera vez"); el texto sigue siendo generico.

## Hallazgos nuevos (por importancia)
1. UX, molesto. Grafica de peso: la etiqueta central "15/12" cae entre dos puntos (16/12 y 15/12) y no coincide con ninguno; 4 puntos, 3 fechas. 80-fisico-4.png.
2. VISUAL, molesto. Modo en vivo: los botones -2,5/+2,5 kg y -1/+1 rep se cuelan entre la serie 1 y la serie 2 al tener 2 series; no se sabe a cual afectan. 45-usar-objetivo.png.
3. VISUAL, menor. Registrar comida: el borde de foco del campo "Grasas" se corta por la derecha del modal. 14-form-lleno.png.
4. UX, menor. Sueno: el stepper de media hora arranca en 0/--, 15 toques dan 14 h; no hay valor por defecto razonable ni campo para teclear. 38-animo-sueno-hecho.png.
5. VISUAL, menor. En Inicio "Listo" queda suelto bajo el stepper de sueno; "Hoy te falta" se corta contra el boton Registrar. 38, 84-home.png.
6. VISUAL, menor. Catalogo: miniaturas azul claro muy brillantes sobre fondo oscuro. 71-Catalogo.png.
7. UX, menor. Banner "Nuevo record" al repetir 82,5 kg (el modal dice "0 kg (0 %)" en peso maximo). 75-dia16.png, 47-progreso.png.
8. UX, menor. Ajustes: la clave de Gemini esta al final del todo; "Ver ano" solo muestra diciembre. 93-ajustes-fin.png, 85-ano.png.

## Lo mejor
- Live mode rapido: "Usar objetivo" rellena todas las series de golpe; "La ultima vez" y descanso automatico.
- Grafica de progreso de ejercicio (1RM, record, recorrer puntos): clara. 47-progreso.png.
- Calcular con IA en comida: 791 kcal con ingredientes ajustables en ~8 s. 50-calculado.png.
- Plan de repaso con IA concreto (hoy 45 min, manana 30 min). Teclear ya es fiable.
- Barras de macros mas gruesas; el buscador del catalogo ya no tiene doble borde.

## Frustraciones
- La grafica de peso sigue sin parecerse a Hevy: pequena, plana, sin valores ni objetivo.
- Estudio: una barra gigante contra el borde y cifras repetidas.
- Los controles de la serie se mueven al anadir series.
- Los textos de la IA de sesion y progreso solo repiten lo que ya anote.

## No concluyente
- Teclado movil: solo probe escritorio.
