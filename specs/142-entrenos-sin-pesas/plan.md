# Plan — Spec 142

1. **`utils/sinPesas.js`** (nuevo, puro): `entrenaSinPesas(entrenamientos, hoy, dias = 28)` → true si en
   `[hoy − 27, hoy]` hay al menos un registro (fuerza o cardio) y ninguna serie de fuerza con `peso > 0`
   (usar `seriesDeRegistro` o el detalle crudo: el lastre de corporal cuenta; la asistida no suma peso).
   `minutosCardio(registros)` → suma de `minutos` de los registros con `esCardio`. Fechas locales.
2. **`EntrenamientosView.jsx`** (después de la Spec 139, sobre su código):
   - `const sinPesas = useMemo(() => entrenaSinPesas(entrenamientos, hoyDinamico), …)`.
   - `FilaMetricas`: con `sinPesas`, items «Ejercicios» y «Minutos» (`minutosCardio(entrenamientosFecha)`, unidad «min»).
   - Mover el bloque `resumenPlanHoy ? <TarjetaPlanActivo …/>` al principio de `ListHeaderComponent`, justo después
     de `BannerHistorial`. Revisar que `EntradaSuave` (índices) y el foco/`enfocarPorIdDiferido` no dependan del orden.
3. **«Mi peso»:** `utils/tipoSerie.js` (texto de peso: `'Mi peso'`, `` `Mi peso ${signo} … kg` ``), sus `leido` si
   dicen «PC» o «peso corporal» se quedan en «mi peso»; `TarjetaUltimaSesion.jsx:36`; `LiveModeModal.jsx:728`
   (marcador); `tarjetaCompartir.js` (comentario y lo que genere); `constants/glosario.js` (término
   «Mi peso (peso corporal)», explicación con «Mi peso + 10 kg» y «Mi peso − 20 kg»). Grep final de `'PC'`, `«PC`,
   `PC ×` y `PC +` en `src` para que no quede ninguno visible. Si el marcador no cabe a 320 «Más grande», el campo de
   peso con valor vacío y corporal usa `maxFontSizeMultiplier` compacto para el marcador.
4. **Pruebas** `__tests__/spec142SinPesas.test.js`: `entrenaSinPesas` (CA-1 a CA-3, lastre, asistida, ventana de 28
   días), render de Entrenos con métricas y con el plan primero (CA-6), textos «Mi peso» (CA-5). Actualizar las
   pruebas que esperan «PC» (grep en `__tests__`).

**Ajustes de la revisión del plan (aprobado, sin bloqueantes):**
- `minutosCardio` ya existe en `utils/cardio.js:147`: se importa, no se crea.
- La detección usa `seriesCompletasDeRegistro` (`progresoEjercicio.js:62`) y cuenta una serie como «con peso» si
  `!asistida && peso > 0`, incluidos calentamientos y planchas con lastre en segundos (quien los hace sí usa pesas).
  Se ignoran registros con fecha inválida o futura. La ventana se calcula con `sumarDias` local y se compara como
  texto `YYYY-MM-DD`. Pruebas: día 27 dentro, día 28 fuera, registro de mañana, calentamiento con peso.
- Comprobar que la métrica se lea «Minutos: 10 min» o similar sin repetir la unidad de forma rara.
- Glosario: se cambian `termino` y `explicacion`; la `clave` sigue siendo `'pc'`.
- El marcador «Mi peso» solo aplica fuera de edición (en edición es «kg»).
- `analisisSesion.js` (prompt de IA) ya dice «peso corporal» y no se toca.
- Pruebas a actualizar: `liveModeArreglos.test.js:111,113,286,288`, `objetivoSerie.test.js:57-58`,
  `spec120SeriesRapidas.test.js:286,288` (y su título), `spec121HojaOpciones.test.js:142,172`,
  `spec121TipoSerie.test.js:201-204,234,243`, `spec126Arreglos.test.js:179,251,259,263`,
  `spec134ArreglosEntrenos.test.js:149`.
- Se implementa después de la 139 (mismo bloque de `EntrenamientosView.jsx`).
