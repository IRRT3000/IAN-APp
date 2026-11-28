# Plan — Spec 083

## Archivos
- **`src/utils/objetivoSerie.js`** (nuevo, puro):
  - `REPS_TOPE = 12`, `REPS_REINICIO = 8`, `incrementoPeso(peso)`;
  - `objetivoDeHoy(ultimaSesion)` (RF-1). Pesos redondeados a 1 decimal.
  - `detectarEstancamiento(historial)` (RF-3).
  - `ejercicioEstancado(entrenamientos, hoy)`: indexa con `indexarHistoriales`, se queda con los ejercicios cuya última fecha está a 30 días o menos de `hoy` (con `diasEntre` local de `tendenciaPeso`), los ordena por última fecha descendente y nombre normalizado, y devuelve `{ nombre }` (el `ejercicio` del registro más reciente) del primero estancado, o `null`.
- **`src/components/entrenamientos/TarjetaUltimaSesion.jsx`**: nuevas props `objetivo`, `onUsarObjetivo` y `estancado`. Línea del objetivo, la explicación, el botón secundario «Usar objetivo» y la línea del estancamiento. `resumenSeriesCorto` acepta series sin peso («× 9»).
- **`src/components/LiveModeModal.jsx`** (archivo grande, grep y rangos): `objetivo = useMemo(() => objetivoDeHoy(ultimaSesion))`, `usarObjetivo()` copia el patrón de `repetirUltimaSesion` (mismo borrador, timers y anuncio). El estancamiento se calcula en `EntrenamientosView` (que ya tiene `entrenamientos`) y llega como prop `estancado` junto a `ultimaSesion`, siempre con las sesiones anteriores al día de Live Mode (como «Última vez», MEMORY Spec 059).
- **`src/utils/siguienteAccion.js`**: campo `estancado` y regla `estancamiento` (acción `{ id: 'entreno', texto: 'Ir a Entrenos', icono: 'trending-up' }`, reutiliza el manejador del entreno).
- **`src/components/MenuBienvenida.jsx`**: `useMemo(() => ejercicioEstancado(entrenamientos, fechaHoy))`.

## Tests
- `__tests__/objetivoSerie.test.js` (CA-1, CA-2, CA-4 parte pura), casos de UI en un test nuevo de Live Mode con la tarjeta (CA-3) y en `siguienteAccion.test.js` (CA-4).

## Riesgos
- La tarjeta vive en la zona de scroll de Live Mode, no en la barra absoluta (INC-017 no aplica), pero se revisa en web que el segundo botón cabe a 130 % de letra: los dos botones van en una fila que se apila si no caben (`flexWrap`).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 3 BLOQUEANTES)
- **Peso corporal en el estancamiento (B1).** Solo se evalúa si el historial tiene peso (`pesoMaximo > 0` en alguna sesión); un ejercicio de solo peso corporal nunca está estancado. Métrica única por ejercicio: si alguna sesión tiene `mejor1RM > 0` se compara el 1RM en todas (las sesiones con 1RM 0 valen su 1RM 0 y no cuentan como mejora); si ninguna lo tiene, `pesoMaximo`. Caso nuevo en CA-2.
- **Nunca bajar el objetivo (B2).** En la rama `reps`, cada serie con peso pasa a `max(reps, min(reps + 1, 12))`. 60×13, 60×10 → 60×13, 60×11. Caso nuevo en CA-1.
- **Series mixtas (B3).** «Subir peso» exige al menos una serie con peso y que **todas las series con peso** tengan 12 reps o más (las de reps 0 cuentan como < 12). Las series sin peso siempre pasan a `reps + 1` (también en la rama `peso`). Una sesión de solo peso corporal es siempre `reps`. Más de 12 reps con peso cuenta como ≥ 12 (sube peso). Casos nuevos en CA-1, incluido 17,5×12 → 18,5×8.
- **Redondeo.** Pesos con `Math.round(x * 10) / 10` y se cargan con `unDecimal` de Live Mode, igual que «Repetir».
- **Resumen mixto.** `resumenSeriesCorto` escribe cada serie sin peso como «× 9» y el sufijo « kg» solo si hay alguna serie con peso.
- **Fuente de Live Mode.** Se extrae a un `useMemo` propio en `EntrenamientosView` la lista `fuente` que hoy usa `ultimaSesion` (sesiones anteriores al día de Live Mode) y de ahí salen `ultimaSesion` y `estancado`. Con `registroEditando`, `estancado` es `null`.
- **Inicio.** `ejercicioEstancado` ignora fechas futuras. Los ejercicios borrados del catálogo cuentan igual (están en el historial): aceptado. Sin descarte: el aviso se repite hasta que el ejercicio mejore o pasen 30 días sin entrenarlo (decisión). El texto de la tarjeta ya es de varias líneas. Se comprueba que el manejador `entreno` de Inicio solo navega a Entrenos.
- **Tarjeta.** «Repetir» y «Usar objetivo» solo con la tabla sin tocar, como hoy: tras pulsar uno, la tarjeta desaparece (aceptado).
- **CA-5:** pueden cambiar los snapshots de caracterización que pinten Live Mode o Inicio; se listan y justifican al cerrar.
