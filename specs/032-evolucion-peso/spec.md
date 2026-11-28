# Spec 032: Evolución del peso corporal en Físico

> Redactada por Claude Code el 2026-11-28, en el trabajo nocturno pedido por el dueño (roadmap: 032 Físico).

## 1. Problema
- Cada registro de Cambio Físico guarda el peso (`pesoKg`), pero la vista solo enseña los registros de un día. No hay forma de ver si el peso sube o baja con el tiempo.
- Los registros no guardan medidas corporales (cintura, brazo…), así que esta spec trata solo el peso.

## 2. Requerimientos Funcionales
- **RF-1 (Serie de peso).** Nueva utilidad pura `src/utils/evolucionPeso.js`:
  - `seriePeso(registros, { dias, hoy })` devuelve un punto por día `{ fecha, pesoKg }`, en orden de fecha ascendente. Si un día tiene varios registros, gana el de mayor `creadoEn`; si empatan, el que aparece antes en la lista (la lista guardada pone primero el más nuevo). Un `creadoEn` ausente o no numérico cuenta como 0.
  - Ignora registros sin fecha `YYYY-MM-DD` válida, con peso no numérico o fuera de 20–400 kg, y fechas posteriores a `hoy`.
  - `dias` = 30, 90 o 365 limita a los últimos N días contando hoy (fechas locales, sin `toISOString` ni `new Date('YYYY-MM-DD')`). `dias` = 0 es «Todo».
  - `resumenPeso(puntos)` devuelve `{ inicial, final, cambio, minimo, maximo }` (cambio = final − inicial, redondeado a 0,1) o `null` sin puntos.
  - `muestrearPuntos(puntos, maximo)` deja como mucho `maximo` puntos repartidos de forma uniforme, siempre con el primero y el último.
- **RF-2 (Tarjeta «Evolución del peso»).** Nuevo componente `src/components/cambioFisico/GraficaPeso.jsx`, al final de la cabecera de la lista de Físico:
  - Título «EVOLUCIÓN DEL PESO» y un selector de rango con radios `aria-checked`: «30 d», «90 d», «1 año», «Todo» (nombres accesibles «Últimos 30 días», «Últimos 90 días», «Último año», «Todo el historial»). Por defecto, 90 d.
  - Con 2 puntos o más: fila de cifras (peso actual, cambio con signo y flecha, mínimo y máximo del rango) y una gráfica de barras hecha con `View`, sin dependencias. Como máximo 24 barras (muestreo de RF-1). La altura de cada barra es `Math.round(12 + (peso − mínimo) / (máximo − mínimo) × 108)` px, de 12 a 120; si todos los pesos son iguales, todas miden 66 px. Cada barra lleva `testID` `barra-peso-N` y la gráfica `grafica-peso`. La barra más reciente se resalta.
  - Fechas `DD/MM` solo bajo algunas barras (siempre la primera y la última), y `DD/MM/AA` si el rango cruza de año, con los extremos alineados hacia dentro como en la Spec 030.
  - La gráfica es una sola imagen accesible (`accessibilityRole="image"`) con un resumen: «Peso en los últimos 90 días: de 80,1 a 78,4 kilos, 1,7 menos» (o «más»). Si el cambio redondeado a 0,1 es 0: «se mantiene en 80 kilos». Los números usan coma decimal y sin «,0» (`formatearKg`). Las barras y fechas están ocultas al lector.
  - Con 0 o 1 punto en el rango: el texto «Registra tu peso otro día para ver la evolución.» (con 1 punto, además, el peso de ese día).
  - El texto usa `components/base/Texto`; los radios van en un `radiogroup`, usan `aria-checked` (no `accessibilityState`, INC-015) y tienen `minHeight` de 44 pt.
  - La fecha de hoy se recibe por la prop `hoy` (por defecto `obtenerFechaLocal()` en cada render), para poder probarla y para que cambie al pasar la medianoche.
- **Limitación conocida.** `clonarCambioFisico` rellena un peso ausente o 0 con el peso base del perfil; la gráfica muestra ese valor igual que la tarjeta del registro.
- **RF-3 (Reglas del proyecto).** Inmutabilidad, fechas locales, cero emojis, iconos `Feather`, tokens Dark Luxury. Sin dependencias nuevas.

## 3. Fuera de alcance
- Medidas corporales (no existen en los datos).
- Editar o borrar pesos desde la gráfica.
- Meta de peso.

## 4. Criterios de Aceptación
- **CA-1.** `seriePeso` tiene pruebas: un punto por día con el de mayor `creadoEn` (empate y `creadoEn` ausente incluidos); rangos que cruzan mes, año y febrero bisiesto; descarta pesos inválidos, fechas inválidas y futuras; el rango de 30 días incluye hoy y el día −29 y excluye el −30; `dias = 0` devuelve todo; el resultado está ordenado y no muta la entrada.
- **CA-2.** `resumenPeso` y `muestrearPuntos` tienen pruebas: cambio negativo, positivo y cero; muestrear 100 puntos a 24 deja 24 con el primero y el último; con menos puntos que el máximo devuelve una copia igual.
- **CA-3.** Test de UI de `GraficaPeso`: con 3 registros en 90 días se ve el resumen accesible exacto y las alturas 12/120 de las barras extremas; con 40 días seguidos en «Todo» hay 24 barras; el radio «Últimos 30 días» cambia `aria-checked` y el resumen; con 1 punto sale el texto de ayuda y no hay imagen; los nodos de barras no son accesibles.
- **CA-4.** `npm run gate` pasa. Los snapshots de caracterización de `CambioFisicoView` se actualizan solo por la tarjeta nueva. Sus datos tienen dos registros del mismo día, así que el diff muestra el estado de 1 punto (texto de ayuda con el peso) en todos los casos, también en los días vacíos o pasados, porque la tarjeta no depende del día elegido.
- **CA-5.** En el emulador Android, con los datos que ya haya: si hay pesos de 2 o más días, la tarjeta muestra la gráfica, el cambio y el selector; con 0 o 1 punto, el texto de ayuda. Con letra al 130 % no se pierde información. Registrar un peso exige fotos y Gemini (red y clave) y solo vale para hoy, así que no se siembran datos: si el emulador no tiene 2 días con peso, la gráfica queda cubierta por CA-3 y se dice en tasks.md.
