# Plan — Spec 099

**Orden y dependencias**
- Va después de que estén integradas la 094 (borrar con deshacer) y la 097 (cardio). Las tres tocan `EntrenamientosView.jsx` y `App.js`, y la 097 también `utils/tarjetaCompartir.js` (`soloFuerza`). Por eso las líneas citadas son de antes de la 094 y la 097: se localizan por nombre con grep y se leen solo rangos.
- No depende de la 095 (onboarding): ningún texto del onboarding habla de rachas.
- Con la 097, `MenuBienvenida.jsx` solo cambia su l. ~131 (`etiquetaAccesible`). La 099 toca otras líneas, así que no chocan.

**Por qué se borra `rachas.js` y no se deja sin uso**
- Después de esta spec, `rachaDias`, `DIAS_POR_COMODIN` y `MAX_COMODINES` no tienen ningún consumidor.
- `sumarDias` ya existe, equivalente, en `utils/tendenciaPeso.js:29`, y ya la usan `descubrimientos`, `recordatorios` y `gastoAdaptativo`.
- Dejar el módulo invitaría a volver a mostrar rachas. CA-1 lo impide.

**Por qué `regreso` se queda:** usa `utils/actividadDias.js`, no `rachas.js`. Cuenta los días desde la última actividad, no los días seguidos. No muestra cifra ni habla de pérdida.

1. **Fechas**
   - Cambiar `import { sumarDias } from './rachas'` por `'./tendenciaPeso'` en `utils/estadisticasEstudio.js:5`, `utils/motivacionEntrenos.js:6` y `utils/resumenNutricion.js:7`.
   - Comprobar que no se crea un ciclo: `tendenciaPeso` solo importa `dateUtilsLocal`.

2. **Hook** (`utils/useMotivacionEntrenos.js`)
   - Quitar el import de `cargarDiasDescanso` (l. 5), `fechasEntreno` del import de l. 8, `rachaDias` (l. 9), `claveDe` (l. 11), el estado `descansos` (l. 15), `claveRecarga` (l. 17), el efecto de descansos (l. 36-44) y los `useMemo` `fechas` y `racha` (l. 46-50).
   - `cargado` pasa de `meta !== null && descansos !== null` a `meta !== null`; lo consume `useCelebracionMetaSemanal` (cubierto por CA-10).
   - La firma queda `({ entrenamientos, fechaHoy })` y devuelve `{ semana, meta, cargado: meta !== null, cambiarMeta }`.
   - Comentario de l. 2: «Semana de entrenos frente a la meta…».

3. **Inicio**
   - `components/TarjetaMotivacion.jsx`:
     - quitar l. 12 (`textosRacha`), `racha` de las props (l. 32), el bloque `cifraRacha` (l. 85-99) y la fila de comodines (l. 102-107);
     - quitar los estilos `filaComodin`, `iconoComodin`, `textoComodin`, `cifraRacha`, `cifraTitulo`, `cifraRachaValor` y `cifraDetalle` (l. 186-188 y 212-215);
     - en `ALTO_TARJETA_RESERVADA` (l. 170-182), cambiar `TY.label.lineHeight + TY.headline.lineHeight + TY.caption.lineHeight` por `TY.metricL.lineHeight`;
     - comentario de l. 2;
     - `Feather` sigue en uso (`award`).
   - `components/MenuBienvenida.jsx`:
     - quitar el import de `rachaDias` (l. 27), la prop `recargaDescansos` (l. 58), el `useMemo` `rachaCheckin` (l. 77-85) y `racha={rachaCheckin}` (l. 314);
     - l. 73 queda `useMotivacionEntrenos({ entrenamientos, fechaHoy })`;
     - comentarios de l. 46, 72 y 74 sin «racha»;
     - `hayCheckinRegistrado` y `useMemo` siguen en uso (l. 234 y 94).
   - `components/inicio/TarjetaCheckin.jsx`:
     - quitar l. 11, `textoRachaCheckin` (l. 20-21), la prop `racha` (l. 23), `textoRacha`, `textoComodines` y `lineaRacha` (l. 34-38), `{lineaRacha}` (l. 69 y 125) y el estilo `racha` (l. 159);
     - comentario de l. 3.

4. **Entrenos** (`components/EntrenamientosView.jsx`, por rangos)
   - Quitar la prop `recargaDescansos` (l. 204).
   - El hook (l. 242-247) queda `useMotivacionEntrenos({ entrenamientos, fechaHoy: hoyDinamico })`, con el comentario «la misma meta que en Inicio».
   - En la línea de motivación (l. 569-586):
     - la etiqueta queda `Esta semana ${d} de ${meta === 1 ? '1 día' : `${meta} días`}`;
     - el texto queda `Semana ${d}/${meta}`.
   - En `resumenParaCompartir` (l. 681-686), quitar `racha` y su comentario.
   - `diasConActividad` se queda (lo usa `SelectorSemanal`, l. 532).

5. **App.js**
   - Quitar `versionDescansos` y su comentario (l. 55-56), `setVersionDescansos` (l. 253 y 328) y las props `recargaDescansos` (l. 519 y 542).
   - `manejarAlternarDescanso` se queda: la usa el mapa.

6. **Estudio** (`components/EstadisticasEstudioCard.jsx`)
   - Quitar los imports de `Feather`, `rachaDias` y `textosRacha` (l. 9-11), `textoDias` (l. 26), la cifra «RACHA» (l. 78-83), la fila de comodines (l. 92-97) y sus estilos (l. 165-167).
   - Cambiar `racha` (l. 48-54) por `const hayHistorial = useMemo(() => (Array.isArray(sesiones) ? sesiones : []).some((x) => sesionValida(x, fechaHoy)), [sesiones, fechaHoy]);` y `if (!hayHistorial) return null;`.
   - Comentario de l. 2.

7. **Compartir**
   - `utils/tarjetaCompartir.js`:
     - quitar `RACHA_MINIMA_COMPARTIR` (l. 9), `racha` del JSDoc y de los parámetros (l. 23-26), l. 41 y la clave `racha` del objeto devuelto (l. 48);
     - se respeta el `soloFuerza` de la 097.
   - `components/entrenamientos/TarjetaCompartirEntreno.jsx`: quitar `textoRacha` (l. 18), l. 27, el pie (l. 83-88) y los estilos `pie` y `racha` (l. 132-133).

8. **Textos restantes**
   - `utils/siguienteAccion.js:34`, comentario: «recibir bien al que vuelve tras 3 días o más, sin reproches.».
   - `utils/consejoDiario.js:161`, regla 3 (es una adición: hoy la línea no habla de rachas): «Nada médico ni dietas extremas. Sin emojis. No menciones rachas ni días seguidos. Español neutro, en segunda persona.».

9. **Borrar** `src/utils/rachas.js` y `src/utils/textosRacha.js`.

10. **Tests**
    - Borrar `__tests__/rachas.test.js`, que es todo de `rachaDias`. Su prueba de `sumarDias` (l. 45-48) pasa a `__tests__/tendenciaPeso.test.js`, junto a l. 42 (CA-11).
    - Borrar `__tests__/rachaSinCulpa.test.js`. Su bloque `regreso (CA-4)` (l. 111-150) se mueve tal cual a `__tests__/regresoActividad.test.js` y se le añade `not.toMatch(/racha/i)` (CA-8). Lo demás (comodines y su UI) deja de tener sentido.
    - `motivacionEntrenos.test.js`: quitar l. 5 y el bloque `rachaDias con puentes` (l. 10-49); ajustar el comentario de l. 2. Se queda `resumenSemanaEntrenos` (CA-10).
    - `motivacionUI.test.js`:
      - quitar `racha` de `props` (l. 34-40) y las aserciones de l. 44 y 56;
      - añadir `queryByText(/racha|comod/i)` null (CA-2);
      - borrar las dos pruebas de descansos (l. 90-121) y sustituirlas por «no lee los descansos y devuelve 4 claves» (CA-3);
      - quitar `recarga` de l. 128;
      - en l. 141-146, el nombre «muestra la semana», la etiqueta «Esta semana 1 de 3 días» y el texto «Semana 1/3» (CA-4).
    - `celebracionMeta.test.js:191`: quitar `racha`.
    - `entrenosV2.test.js:70`: `getByText(/^Semana \d\/\d$/)`.
    - `estadisticasEstudioUI.test.js`: quitar l. 28, 43 y 50 y añadir `queryByText('RACHA')` null y `queryByText(/comod/)` null (CA-6).
    - `tarjetaCompartir.test.js`:
      - quitar `racha` (l. 21 y 30);
      - la prueba de l. 60-65 pasa a «no devuelve racha aunque la reciba» con `not.toHaveProperty('racha')` (CA-7).
    - `compartirEntrenoUI.test.js`: quitar `racha: 3` (l. 75) y cambiar l. 99 por `not.toContain('Racha')`.
    - `areasAnimoSueno.test.js`:
      - quitar l. 19;
      - el `describe` de l. 109 pasa a «CA-6: resumen del día»;
      - las pruebas de l. 124-133 se sustituyen por «la tarjeta no muestra días seguidos», compacta y abierta (CA-5).
    - `consejoDiario.test.js`: el contexto sin `/racha/i` y el prompt con la regla nueva (CA-9).
    - Nuevo `__tests__/sinRachas.test.js` (CA-1):
      - `fs` recursivo sobre `src/` (`.js` y `.jsx`) y `App.js`, sin coincidencias de `/racha|comod[ií]n|d[ií]as seguidos/i`;
      - se ignoran solo las líneas que contienen «No menciones rachas» (la regla del prompt de `consejoDiario.js`), con un comentario que lo explica, y se comprueba que esa excepción aparece exactamente una vez;
      - `fs.existsSync` es false para los dos módulos borrados.

11. **Cierre**
    - `npm run gate` en verde. Ningún `.snap` debe cambiar (ninguno contiene «racha»).
    - Escribir `tasks.md` y pasar la revisión de código.
    - MEMORY:
      - en «Rachas y estadísticas (033)» y «Racha sin culpa (082)», dejar solo «Sin rachas (Spec 099): quitadas en toda la app; queda `regreso` (`actividadDias`)»;
      - en «Motivación (034)», quitar `rachaDias` y `versionDescansos`;
      - en «Ánimo y sueño», quitar «y racha…».
    - TROUBLESHOOTING: no hace falta ninguna entrada (no hubo falla). La prueba `sinRachas.test.js` hace de guarda.
