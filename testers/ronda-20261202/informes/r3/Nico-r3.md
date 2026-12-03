# Informe de Nico — ronda 3

**Perfil:** 20 años (cumplí durante la prueba, el 8 dic), estudiante, gym ~1 año; uso un poco de todo e intento romper la app · **Días vividos:** 5 (lun 7 – vie 11 dic 2026; el mié 9 no abrí la app de día) + salto extra al 31 dic → 1 ene 2027 para probar el cambio de año · **IA:** simulada (Google bloqueado) · **Llamadas a la IA:** 0 (la app no deja guardar la clave sin poder verificarla, así que nunca llegó a llamar)
**Nota general (1–10):** 7 (ronda anterior: primera vez)

Versión `f00ef44`, web en 127.0.0.1:8099, Playwright 412×915, perfil `/tmp/ixn-perfiles/r3-nico`. Scripts en `scripts-nico/`.

## Lo que aguantó (intenté romperlo y no pude)
- Doble toque en Guardar perfil, Guardar metas, Guardar comida, Añadir plato, Terminar ejercicio, Crear ejercicio, Guardar sesión de estudio y Deshacer agua: nunca duplicó (comprobado en localStorage).
- Recargar justo al pulsar Guardar comida: se guardó una vez. Cerrar la app a mitad del onboarding, del entreno en vivo y de una rutina: al volver, todo seguía («Seguir donde lo dejé», «En curso», rutina en el ejercicio 2 de 6).
- Cronómetro de estudio de 23:45 a 00:15: se pausa y la sesión va al día en que empezó. Entreno empezado el 31 dic a las 23:50 y terminado el 1 ene a las 00:12: se guarda el 31 dic («Registrando el jueves 31 de diciembre de 2026»). Semana «28 dic 2026 – 3 ene 2027» bien.
- Nombre con emojis y 60 letras: se corta a 40 y el saludo usa «…». Nombre de ejercicio `<b>Curl 🍑</b> "de" Nico; DROP TABLE`: se muestra como texto, sin romper nada. Apuntes de 6000 caracteres: se cortan a 5000 sin romper emojis.
- Rangos validados con mensajes claros: serie −20 kg / 0 reps / 9999 kg, agua −500 / 99999 / «2🍺0», minutos 0 / −10 / 999, peso 300,1, inicio de entreno antes de nacer o en 2027, sueño entre 0,5 y 14 h.
- Sin conexión (después de abrir): peso, agua, ánimo, sueño y platos del buscador se guardan. Al cambiar el peso avisa «Tu meta se ajustó a 2580 kcal por tu nuevo peso».

## Fallos encontrados

### F-1 · Las porciones borran lo que acabas de corregir
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Nutrición → tocar una comida (editar)
- **Pasos para reproducir:** 1. Guarda «Torta de milanesa» 650 kcal, P 30. 2. Ábrela y cambia proteína a 45 y calorías a 710. 3. Toca la porción «1» (o «½», «2»).
- **Esperado:** que la porción multiplique lo que tengo en pantalla. · **Real:** vuelve a 650 kcal / P 30 (los valores guardados) y pierdo mi corrección sin aviso. Con «2» pasó lo mismo: guardó P 1000 g partiendo del valor viejo de 500 g, no de mis 40 g.
- **Estado guardado (localStorage):** coincide con la pantalla (el fallo es de la pantalla de edición)
- **Captura:** `Nico-r3-capturas/11-porcion-borra-edicion.png`

### F-2 · Al crear una comida no avisa de macros imposibles y da la proteína por «cumplida»
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Registrar → Comida (Manual)
- **Pasos para reproducir:** 1. Nombre cualquiera, 100 kcal, proteína 500 g, carbos 30, grasa 12,5. 2. Guardar.
- **Esperado:** el aviso «Tus macros suman unas 2233 kcal» (que sí sale al editar). · **Real:** guarda sin decir nada; Nutrición muestra «Proteína 500 / 159 g · Meta cumplida» con 100 kcal en el día.
- **Estado guardado (localStorage):** coincide (`calorias:100, proteinas:500`)
- **Captura:** `Nico-r3-capturas/04-nutri-proteina-500.png`

### F-3 · Estatura «175.5» se convierte en 1755
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Primeros pasos → Paso 4 (estatura)
- **Pasos para reproducir:** 1. Escribe `175.5` en estatura.
- **Esperado:** 175 o 175,5. · **Real:** el campo queda en `1755` (quita el punto), sale «La estatura va de 120 a 230 cm» y el resumen muestra «IMC 0,2». No se guarda, pero confunde.
- **Estado guardado (localStorage):** coincide (no se guardó nada malo)
- **Captura:** sin captura

### F-4 · Plancha en segundos: «1:30» se guarda como 130 s y los botones dicen «rep»
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entreno en vivo → Plancha isométrica abdominal
- **Pasos para reproducir:** 1. Escribe `1:30` en «Seg». 2. Toca el número de la serie. 3. Toca otro campo de segundos.
- **Esperado:** 90 s o un aviso; botones «−5 s / +5 s». · **Real:** marca la serie con 130 s; debajo salen «−1 rep / +1 rep» en un ejercicio de segundos.
- **Estado guardado (localStorage):** coincide (`"repeticiones":"130","segundos":true`)
- **Captura:** `Nico-r3-capturas/06-plancha-rep.png`

### F-5 · Pedí entrenar 7 días por semana y la constancia sigue en «de 3 días»
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio y Entrenos (Tu constancia)
- **Pasos para reproducir:** 1. En «Tus metas», paso 3, elige 7. 2. Guarda. 3. Mira Inicio.
- **Esperado:** «0 de 7 días». · **Real:** «Entrenaste 0 de 3 días esta semana» y luego «Meta de la semana cumplida» con 3 días. El perfil guarda `diasEntrenoSemana:7`.
- **Estado guardado (localStorage):** no coincide (perfil 7, pantalla 3)
- **Captura:** sin captura

### F-6 · Añadir un entreno de un día anterior hunde mi constancia
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entrenos → Semana anterior → 30 nov → Añadir ejercicio
- **Pasos para reproducir:** 1. Instalo el 7 dic. 2. Registro un press banca el 30 nov. 3. Vuelvo a Inicio.
- **Esperado:** que el porcentaje no empeore por apuntar algo viejo. · **Real:** «4 de 12 días activos · Desde tu primer registro» y «Entrenaste 4 de 12 días» (antes era 2 de 4). Apuntar más me castiga.
- **Estado guardado (localStorage):** coincide (`fecha:"2026-11-30"`)
- **Captura:** sin captura

### F-7 · Doble toque en «Saltar ejercicio» abre «Cómo se hace» del siguiente
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Rutina «Torso» en vivo
- **Pasos para reproducir:** 1. En Press militar (sin «Cómo se hace»), doble toque en «Saltar ejercicio».
- **Esperado:** saltar uno y nada más. · **Real:** salta a Jalón (bien, solo uno) pero el 2.º toque cae en «Cómo se hace», que aparece en ese hueco, y se abre la ayuda.
- **Estado guardado (localStorage):** no comprobado
- **Captura:** sin captura

### F-8 · «Usar lo de la última vez» pisa lo que ya cambié y no deja volver a la sugerencia
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entreno en vivo con la sugerencia precargada
- **Pasos para reproducir:** 1. «Usar en mi próxima sesión». 2. Empieza press banca: sale 62,5 × 10,10,10. 3. Cambia la serie 1 a 65 kg. 4. Toca «Usar lo de la última vez».
- **Esperado:** preguntar o dejar volver a la sugerencia. · **Real:** carga 62,5 × 10,9,8, borra mis 65 kg y desaparece la sugerencia y la línea «La última vez / Objetivo de hoy».
- **Estado guardado (localStorage):** no comprobado
- **Captura:** `Nico-r3-capturas/09-precarga-sugerencia.png` (antes de tocar)

### F-9 · Mensajes de validación poco claros
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Onboarding (nacimiento), Anotar peso, Agua
- **Pasos para reproducir:** 1. Nacimiento 31/02/2006 o año 2030. 2. Peso «0». 3. Sumar agua y luego Deshacer.
- **Esperado:** decir qué está mal. · **Real:** 1) la fecha se queda en «--/--/----» y «-- AÑOS» sin explicar; 2) «Escribe el peso con números» cuando sí escribí un número; 3) tras Deshacer aparece «Escribe de 50 a 2000 ml.» con el campo vacío.
- **Estado guardado (localStorage):** coincide
- **Captura:** `Nico-r3-capturas/02-inicio-antes-de-nacer.png` (este sí explica bien)

### F-10 · En web no abre sin conexión
- **Tipo:** entorno · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** cargar la URL
- **Pasos para reproducir:** 1. Quita la red. 2. Abre la app.
- **Esperado:** abrir con mis datos (es local-first). · **Real:** `net::ERR_INTERNET_DISCONNECTED`. Si se pierde la red con la app ya abierta, todo funciona. Puede no importar si solo se publica nativa.
- **Estado guardado (localStorage):** no comprobado
- **Captura:** sin captura

### F-11 · Copia automática del peso a medias
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Rutina Torso → Remo con barra
- **Pasos para reproducir:** 1. Serie 1: 40 × 12 y márcala.
- **Esperado:** copiar a todas o a ninguna. · **Real:** serie 2 = 40 kg, serie 3 vacía (`copiaAuto` solo en la 2).
- **Estado guardado (localStorage):** coincide
- **Captura:** sin captura

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Ajustes → Clave | Probar y guardar una clave falsa con Google bloqueado | «Sin conexión a internet. Comprueba tu conexión Wi-Fi…» (había internet; solo fallaba Google). No guarda la clave | — |
| Entrenos / Inicio / Nutrición | Analizar sesión, Consejo del día, Calcular «chilaquiles» con IA | Diálogo «Activa la IA de IXN… Ir a Configuración». Los botones tienen la etiqueta accesible «No disponible» | — |
| Estudio / Progreso | Plan de repaso, Explicar con IA | Mismo diálogo; sin bloqueos ni errores | — |

Sin IA la app se usa entera; nada se cuelga. No pude ver el «Consejo del día… avisa sin conexión» porque exige clave verificada.

## Uso diario
- **Qué usaría cada día y qué no:** sí el entreno en vivo (precarga, descanso, «Mi próxima sesión» con «Repite 62,5 kg × 10»), el agua de un toque y el buscador de platos (encontró «Chilaquiles verdes ≈ 490 kcal»). Ánimo y sueño, sí, porque son dos toques. Fotos de progreso y apuntes largos, no.
- **Qué me haría borrar la app:** corregir una comida y que la porción me la deshaga (F-1). Ver «Meta cumplida» con datos absurdos me hace dudar de todos los números (F-2).
- **Momentos de frustración o confusión:** constancia «de 3 días» después de decir 7 (F-5); «4 de 12 días» tras apuntar un entreno viejo (F-6); si cierro a medias «Tus metas», al volver empieza siempre en el paso 1 y hay que pulsar Continuar varias veces; la sugerencia nunca me propuso subir peso, ni tras hacer 62,5 × 10,10,10 (no pude confirmar si debía).

## Pago
- ¿$59 MXN al mes? No: soy estudiante y lo que me da hoy sin IA también lo hace una app gratis. ¿$399 MXN al año? Tal vez, si la IA funciona bien y arreglan F-1 y F-2, porque el entreno en vivo con «Mi próxima sesión» sí me gusta.

## Huecos de cobertura
- IA real: estaba bloqueada y la clave no se guarda sin verificarla. No vi respuestas, tildes, consejo renovado ni aviso sin conexión del consejo.
- Foto de comida («foto que no es comida no se guarda»), código de barras, cámara, galería, notificaciones y recordatorios (permisos nativos del navegador).
- «A menores nunca subir peso»: no aplica (tengo 19 y luego 20) y nunca salió «subir peso».
- Plan de repaso guardado y barras de estudio en horizontal: necesitan IA o más días.
- Respaldo, exportar y borrar datos: no los toqué para no perder el perfil.
- El mié 9 dic no abrí la app de día (salté de la noche del 8 al día 10).

## Lo que falta para la tienda (3 cosas)
1. Que editar una comida sea fiable: porciones sobre lo editado (F-1) y aviso de macros imposibles también al crear (F-2).
2. Que la constancia use mi meta real de días y no castigue los registros atrasados (F-5, F-6).
3. Entrada de tiempos clara en ejercicios de segundos (`1:30`, botones en segundos) y mensajes de validación que expliquen el error (F-4, F-9).
