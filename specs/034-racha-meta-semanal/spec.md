# Spec 034: Racha de entrenos y meta semanal

> Redactada por Claude Code el 2026-11-28, en el trabajo nocturno pedido por el dueño (roadmap: 034 Motivación).

## 1. Problema
La app registra entrenos y marca días de descanso, pero no dice cuántos días seguidos lleva entrenando ni si va bien en la semana. No hay una meta que dé motivo para volver.

## 2. Requerimientos Funcionales
- **RF-1 (Racha con días de descanso).** `rachaDias` de `utils/rachas.js` (Spec 033) acepta un tercer argumento opcional `{ puentes }`: fechas que no suman pero tampoco rompen la racha (los días de descanso marcados).
  - Al contar hacia atrás, un puente se salta sin sumar. Hoy sin actividad sigue sin romper la racha (regla de la 033).
  - `mejor` también trata los puentes como saltos sin suma.
  - Un puente sin ningún día de actividad alrededor no crea racha (`actual` y `mejor` cuentan solo días de actividad).
  - Sin `puentes`, el comportamiento es idéntico al de la 033 (sus tests siguen pasando).
  - Los puentes se filtran igual que las fechas de actividad (válidas y no futuras); un puente que coincide con un día de actividad no suma dos veces; `puentes` que no es lista se trata como vacía.
- **RF-2 (Meta semanal guardada).** Nuevo `src/services/preferenciaMetaSemanal.js`, gemelo de `preferenciaDescanso.js` (Spec 031):
  - Guarda `metaSemanalEntrenos` en el objeto de preferencias `@fitness_tracker_preferencias_v1`, que ya viaja en el respaldo.
  - Valores válidos: enteros de 1 a 7. Por defecto, o con un valor inválido o un objeto corrupto, 3.
  - `guardarMetaSemanal(n)` conserva el resto de claves (`sonidos`, `descansoSegundos`…) y lanza con un valor inválido o si falla la escritura.
  - `suscribirMetaSemanal(fn)` avisa a todos los suscriptores cuando cambia la meta, para que Inicio y Entrenos se actualicen a la vez. Devuelve la función para darse de baja.
  - `guardarMetaSemanal` avisa a los suscriptores **antes** de escribir. Si la escritura falla, la meta queda como «meta de sesión» en el módulo (la devuelve `cargarMetaSemanal` hasta reiniciar la app) y luego lanza: así las dos vistas siguen iguales aunque falle el disco.
  - `recargarMetaSemanal()` olvida la meta de sesión, lee la guardada y avisa a los suscriptores. La llama el panel tras restaurar un respaldo (`onRestauradoInterno` de `PanelConfiguracionLateral`).
- **RF-3 (Cálculo de la semana).** Nueva utilidad pura `src/utils/motivacionEntrenos.js`:
  - `resumenSemanaEntrenos(entrenamientos, hoy, meta)` ignora entrenos con fecha posterior a hoy y toma una `meta` fuera de 1–7 como 3. Devuelve `{ dias: [{ fecha, inicial, entreno, esHoy, futuro }] ×7 (lunes a domingo), diasEntrenados, meta, restantes, cumplida }`. `restantes = max(0, meta − diasEntrenados)`.
  - `fechasEntreno(entrenamientos)` devuelve las fechas con al menos un entrenamiento.
  - Usa `inicioSemana` y `sumarDias` de la 033 y fechas locales.
- **RF-4 (Hook compartido).** Nuevo `src/utils/useMotivacionEntrenos.js`: recibe `entrenamientos`, `fechaHoy` y `recarga` (la lista de días con actividad). El efecto de recarga depende de una **clave de texto** derivada de `recarga` (`join('|')`), no de la referencia, para que un array nuevo en cada render no provoque un bucle. Se suscribe a la meta **antes** de cargarla; si llega un aviso antes de que termine la carga, el resultado de la carga se descarta. `fechaHoy` se usa en cada render (sin congelarla); pasada la medianoche con la pantalla quieta no cambia hasta el siguiente render (límite aceptado, igual que el resto de la app). Carga la meta y los días de descanso (`cargarDiasDescanso`), se suscribe a la meta y devuelve `{ racha, semana, meta, cargado, cambiarMeta }`. `cambiarMeta` aplica la meta en el momento, la guarda y, si falla, avisa con `mostrarAlerta` y la mantiene en esta sesión. Mientras no ha cargado, `cargado` es `false`.
- **RF-5 (Tarjeta en Inicio).** Nuevo `src/components/TarjetaMotivacion.jsx`, en `MenuBienvenida` justo después de la caja de KPIs:
  - Etiqueta «MOTIVACIÓN». Dos bloques: «RACHA» con «N días» (singular «1 día») y «Mejor: M»; «ESTA SEMANA» con «D/M días».
  - Fila de 7 puntos L M X J V S D: lleno si entrenó, con borde si es hoy, atenuado si es futuro. La fila es una imagen accesible (`accessible`, hijos ocultos con `aria-hidden`/`importantForAccessibility`): «Esta semana entrenaste 2 de 4 días: lunes y miércoles» (o «aún no entrenaste»).
  - Texto de estado: «Te faltan 2 días para tu meta.» / «Te falta 1 día para tu meta.» / «Meta de la semana cumplida.».
  - Botón «Cambiar meta» (44 pt) que muestra un `radiogroup` «Meta semanal de días» con radios «1»…«7» (`aria-checked`, nombres «1 día por semana»…«7 días por semana», 44 pt). Elegir uno lo guarda, oculta la fila y anuncia «Meta semanal: N días por semana» con `anunciar`. El botón lleva `aria-expanded`. Los radios van en una fila con `flexWrap` y ancho mínimo de 44 pt, para que con letra al 130 % pasen a dos líneas en vez de salirse.
  - Cada bloque de cifras se lee agrupado: «Racha: 3 días seguidos. Mejor racha: 9 días», «Esta semana: 2 de 4 días».
  - Mientras `cargado` es `false`, la tarjeta no se muestra (se acepta el pequeño salto al aparecer; la carga es local y tarda milisegundos).
- **RF-6 (Línea en Entrenos).** En `EntrenamientosView`, bajo «Entrenamientos de Hoy» (solo con el día de hoy elegido), una línea compacta con icono `zap`: «Semana 2/4 · Racha 3 días», con etiqueta accesible «Esta semana 2 de 4 días. Racha de 3 días».
- **RF-7 (Reglas).** Fechas locales, inmutable, `Texto` base, tokens, cero emojis, `Feather`, sin `accessibilityState`, sin dependencias nuevas.

## 3. Fuera de alcance
- Notificaciones o recordatorios.
- Metas de minutos, volumen o series.
- Racha de nutrición o estudio en esta tarjeta.

## 4. Criterios de Aceptación
- **CA-1.** Tests de `rachaDias` con puentes: un descanso entre dos días de entreno une la racha sin sumar; un descanso hoy con entreno ayer mantiene la racha; dos días seguidos sin entreno ni descanso la rompen; solo puentes dan 0; `mejor` con puentes; puente que coincide con actividad; puente futuro o inválido; `puentes` que no es lista. Los tests de la 033 siguen en verde.
- **CA-2.** Tests de `preferenciaMetaSemanal`: 3 por defecto, con valores inválidos (0, 8, 2.5, texto) y con objeto corrupto; guardar conserva `sonidos` y `descansoSegundos`; lanza con inválidos; los suscriptores reciben la meta nueva y dejan de recibirla al darse de baja; si la escritura falla, los suscriptores ya recibieron la meta, `cargarMetaSemanal` la devuelve y `recargarMetaSemanal` vuelve a la guardada.
- **CA-3.** Tests de `resumenSemanaEntrenos`: semana de lunes a domingo con `esHoy` y `futuro`; varios entrenos el mismo día cuentan 1; `restantes` y `cumplida`; entrenos de la semana pasada y posteriores a hoy no cuentan; meta inválida da 3; `hoy` en domingo, en lunes y con cambio de mes y de año.
- **CA-4.** Test de UI de `TarjetaMotivacion` (props fijas): etiquetas accesibles exactas de racha, semana e imagen, y los puntos de la fila no son accesibles; texto de estado en singular y plural; «Cambiar meta» muestra los 7 radios, elegir «5 días por semana» llama a `cambiarMeta(5)`, anuncia y oculta la fila; `aria-expanded` cambia. Test del hook: sin bucle cuando `recarga` es un array nuevo en cada render (cuenta de cargas acotada) y aviso de meta antes de terminar la carga. Test de la línea de Entrenos montando `EntrenamientosView` con un entreno de `obtenerFechaLocal()`, esperando con `findBy` a que cargue, con su etiqueta exacta; y sin pasar `diasConActividad`.
- **CA-5.** `npm run gate` pasa; snapshots existentes sin cambios (ninguno cubre `MenuBienvenida` ni `EntrenamientosView`).
- **CA-6.** En el emulador Android: la tarjeta sale en Inicio; registrar un entreno de prueba sube «Esta semana» y la racha, y la línea de Entrenos coincide; cambiar la meta en Inicio cambia la línea de Entrenos; con letra al 130 % no se trunca nada y los 7 radios caben (en una o dos líneas). Se borran los datos de prueba y se devuelve la meta a su valor anterior.
