# Plan de la Spec 284

## Impacto en el resto de la app
- Solo cambia la meta semanal **de entrenos** (`resumenSemanaEntrenos`). `fechasEntreno` NO se toca: la usan la constancia de 14 días, `ventanaActividad`, anillos y recordatorios, que siguen contando la caminata como día activo (CA-4).
- `diasEntrenados` pasa a poder tener ,5. Lo leen: `MetaSemanalConstancia`, `TarjetaMotivacion` (cifra, texto e imagen), `textoSemana` (Entrenos), `useCelebracionMetaSemanal` (compara con `>` y `>=`, sirve igual), `MenuBienvenida` → `siguienteAccion` (`diasEntrenadosSemana`), `explicacionSemana` (ver paso 6).
- La regla de progresión cambia en dos puntos de `progresionSugerida.js`; Live Mode, «Usar en mi próxima sesión» y la IA leen la misma decisión.

## Pasos
1. **`src/utils/plural.js`:** añadir dos funciones puras.
   - `cifraDias(n)`: `formatearDecimal(n, { decimales: 1 })` («2,5», «3»).
   - `textoCantidadDias(n)`: 0,5 → «medio día»; entero → `conNumero(n, 'día', 'días')`; otro → `${cifraDias(n)} días` («1,5 días»).
   - `verboFaltar(n)`: «falta» si n ≤ 1, si no «faltan».
2. **`src/utils/motivacionEntrenos.js`, `resumenSemanaEntrenos`:** importar `esCardio` de `./cardio`. Construir un mapa fecha → valor solo con registros objeto y `esFechaValida(fecha)` (como `fechasEntreno`), y derivar `entreno` del mismo mapa: 1 si algún registro válido de esa fecha no es (`esCardio(r) && r.actividad === 'caminar'`), 0,5 si todos lo son. Cada día: `entreno` como hoy, más `medio: valor === 0.5` (solo si `entreno`). `diasEntrenados` = suma de los valores de los días con `entreno`. `restantes` y `cumplida` como hoy sobre la suma. Exportar la constante `VALOR_CAMINATA = 0.5`.
3. **`textoSemana` (mismo archivo):** quitar `Math.floor` de `dias` (`Math.max(0, Number(dias) || 0)`); la cifra visible y leída con `cifraDias(d)` en vez de `${d}`; `conNumero(d, …)` de la rama cumplida → `textoCantidadDias(d)`. La meta sigue entera.
4. **`src/components/inicio/MetaSemanalConstancia.jsx`, `lineaMetaSemanal`:** `textoDias(semana.diasEntrenados)` → `textoCantidadDias(...)` y `${semana.diasEntrenados} de` → `${cifraDias(semana.diasEntrenados)} de`. La meta y `elegir` siguen con `textoDias`.
5. **`src/components/TarjetaMotivacion.jsx`:** `textoEstadoSemana` → `Te ${verboFaltar(r)} ${textoCantidadDias(r)} para tu meta.`; `textoImagenSemana` líneas 33–34 → `textoCantidadDias` y `cifraDias` para `diasEntrenados`; la cifra de la línea 93 → `cifraDias(semana.diasEntrenados)`. `unidadDiasMeta` no cambia (2,5 → «días»).
6. **`src/utils/siguienteAccion.js` (≈166–171):** la rama «Te faltan…» usa `verboFaltar(faltan)` y `textoCantidadDias(faltan)`. La rama «Quedan N días» no cambia. `explicacionSemana.js` y `constancia.js` no usan `diasEntrenados`: no se tocan.
7. **`src/utils/progresionSugerida.js`:**
   - CA-6 (≈línea 245): `ultimas.every((s) => pesoMaximo(s) === peso)` → la última con `pesoMaximo === peso` y la penúltima con `pesoMaximo(s) <= peso` y `pesoMaximo(s) >= peso * (1 - TOPE_SUBIDA)` (95 %; excluye descargas al 90 %). (Cuando `ultimas` tiene 2: índice 0 penúltima, 1 última.)
   - CA-7 (`subirRepsPrimera`, ≈222): `const base = Math.max(objReps, trabajoUltima[0]?.repeticiones ?? objReps); const primera = base + paso;` y si `primera > tope` → `repetirComoLaUltima(motivoDe('topeReps', { tope, ...extra }))` en vez de `repetir(...)`, para no pedir menos repeticiones de las hechas. Las demás series siguen con `objReps`.
   - Actualizar el comentario de la regla y el CA-3 de `specs/271-progresion-sugerida/spec.md` con una nota «Cambiado por la Spec 284 (CA-6)».
8. **Tests:** `__tests__/spec284.test.js` con CA-1, CA-2, CA-3 (funciones puras y `lineaMetaSemanal`, `textoSemana`, `textoEstadoSemana`), CA-5 (`siguienteAccion` con 2,5 de 3), CA-6 (80→82,5 sube; descarga 72,5 → 80 completa NO sube; penúltima con más peso no sube; menor no sube peso), CA-7 (12,12,12 con rutina 10 → 13; con 15 hechas → repite 15; menor con `dosCompletadas`), CA-3 con 1,5 y 3,5 y `siguienteAccion` con faltan 0,5 y `diasQuedanSemana` 1. Ajustar solo los tests existentes que fallen por el CA-6 o el CA-7, anotándolo en `tasks.md`.
9. `npm run gate`.

## Riesgos
- Algún test o componente que haga `diasEntrenados === n` con caminatas: se ve en el gate.
- `sinRachas`/`mensajesHonestos` vigilan palabras: no usar «racha» ni «(s)».
