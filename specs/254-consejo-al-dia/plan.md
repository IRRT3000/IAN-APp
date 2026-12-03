# Plan Spec 254

1. `src/utils/consejoDiario.js` (CA-1, CA-3, CA-4, CA-5, CA-6):
   - `export function franjaDelDia(hora)`.
   - `construirContextoConsejo({ ..., areas, checkinHoy, checkins })`:
     - `diasUso`: fecha más antigua de `resumenAnual` con registro (mismo criterio que `diasConRegistro`) o de `checkins`; días entre esa fecha y `fechaHoy`, acotado a 0–7. Sin registros previos, 0.
     - Sueño y ánimo: de `checkinHoy` (hoy) y de `resumenAnual[f].suenoHoras/animo` en las 7 fechas previas (media y días con dato). Solo si `areas` incluye `sueno`/`animo` (sin `areas`, todas activas como hoy).
     - `areasActivas`: lista de las áreas del consejo activas (`estudio` solo si está en `areas`).
     - `recientes`: se rellena en el servicio, no aquí.
   - `construirPromptConsejo(c)`: «Días con algún registro: X de N» con N = `diasUso` (si 0, línea «Hoy es su primer día con la app»); omitir líneas de áreas apagadas; añadir sueño/ánimo; nuevas reglas: «Habla solo de estas áreas: …», «Si es su primer día, no hables de retomar ni de días anteriores», «El botón de agua suma 250 ml: no pidas otra cantidad», «No repitas el tema de estos consejos recientes: …» (si hay), y «Ten en cuenta lo que ya registró hoy: si ya cumplió algo, no se lo pidas».
2. `src/services/consejoDiario.js` (CA-1, CA-2, CA-5):
   - Caché `{ fecha, franja, consejo, creadoEn, recientes: [{fecha, area, titulo}] }` (máx. 5, el más nuevo primero).
   - `leerConsejoGuardado(fecha, franja)`; `leerRecientes()`.
   - `obtenerConsejoDelDia({ fechaHoy, franja, contexto, pedir })`: clave de `enCurso` y `fallidos` = `${fechaHoy}|${franja}`; al pedir, pasa `{ ...contexto, recientes }` y al guardar añade el nuevo a `recientes`.
3. `src/utils/useConsejoDelDia.js` (CA-2): acepta `franja` y lo pasa; el efecto depende de `[habilitado, fechaHoy, franja]`; `resuelto` compara fecha y franja.
4. `src/components/MenuBienvenida.jsx`: `franja = franjaDelDia(new Date().getHours())` dentro del `useMemo` del contexto (ya usa la hora) y se pasa al hook; el contexto recibe `areas`, `checkinHoy`.
5. Tests: adaptar `__tests__` del consejo existentes solo en la forma de la caché; nuevo `__tests__/spec254.test.js` con CA-1 a CA-6.

## Notas de la revisión del plan (PLAN_APROBADO)
- `franja` se calcula en el render de MenuBienvenida, fuera del `useMemo`, y se pasa al hook.
- El hook guarda `{ fecha, franja, consejo }` y `resuelto` compara las dos.
- El filtro por áreas activas cubre `entreno`, `comida`, `agua`, `estudio`, `sueno` y `animo` (`preferenciaAreas.js`); `AREAS_CONSEJO` usa `descanso` para el sueño.
- `leerConsejoGuardado`/`leerRecientes` toleran la caché antigua (null y []); al guardar sobre ella se conservan los recientes.
- `diasUso` con `new Date(y, m-1, d)` y `Math.round` en la diferencia; nunca `new Date('YYYY-MM-DD')` ni `toISOString`.
- Test: una franja sin datos (`hayDatos` falso) no pide nada.
