# Plan Spec 274

Archivos pequeños (todos bajo 500 líneas salvo `services/storage.js`, que no se toca). Sin datos nuevos guardados y sin claves nuevas.

## 1. Mínimo de kcal para menores (CA-1)
`src/utils/metaNutricional.js`:
- Tras `esMenorDeEdad` (línea 121), añadir `export function kcalMinimaMetaPropia(perfil, fechaReferencia = new Date())`: si `!esMenorDeEdad(perfil, fechaReferencia)` devuelve `LIMITES_KCAL.min` (constante de la línea 66); si no, `const { gasto } = detalleMetaNutricional(perfil, fechaReferencia)` y devuelve `Math.max(LIMITES_KCAL.min, Math.ceil((gasto * 0.9) / 10) * 10)`. Es la misma cuenta que `useAccionesMetas.js:78-83` (sin el `Math.min` con la meta, que allí solo sirve para el «−» del resumen). No se toca `useAccionesMetas.js`.
- `edadDelPerfil` (línea 85) sin fecha válida da una edad que no es de menor, así que un perfil sin fecha cuenta como adulto, igual que en el resto del archivo.

## 2. Editor de la meta (CA-2, CA-3, CA-4)
`src/components/ModalMetaNutricion.jsx`:
- Importar `esMenorDeEdad` y `kcalMinimaMetaPropia` de `../utils/metaNutricional` (línea 13 ya importa de ahí).
- `validarMetaEditada(valores, { kcalMin } = {})` (líneas 35-46): `const min = Number.isFinite(kcalMin) ? kcalMin : lk.min`. Si `kcal < min` y `min > lk.min`, devuelve «Por tener menos de 18 años, la meta no baja de ${min} kcal.»; el resto igual (el mensaje de rango general sigue para el máximo y para adultos).
- En el componente, tras la línea 64: `const menor = esMenorDeEdad(perfilUsuario)` y `const kcalMin = menor ? kcalMinimaMetaPropia(perfilUsuario) : undefined` (cálculo en el render, sin estado).
- `guardarPropia` (línea 160): `validarMetaEditada(valores, { kcalMin })`. El camino «sin tocar» (líneas 154-158) y «Usar meta automática» (línea 231) no cambian (CA-4).
- Línea nueva bajo la etiqueta «Meta propia» (línea 254), solo con `menor`: `<Text style={styles.textoAyuda} testID="linea-meta-menor">` con el texto del CA-3. Mismo estilo que la línea del médico (línea 220), sin estilos nuevos.
- `perfilUsuario` ya llega desde `NutricionView.jsx:1313`.

## 3. Cambio de objetivo siendo menor (CA-5)
`src/components/cambioFisico/useAccionesCambioFisico.js`:
- Importar `esMenorDeEdad` de `../../utils/metaNutricional`.
- En `cambiarObjetivo` (líneas 55-101): separar el cuerpo actual a partir de `vibrarSeleccionBascula()` (línea 61) en una función interna `aplicarObjetivo(nuevoObjetivo, anterior)` sin cambiar su contenido. Tras la comprobación de la línea 60, si `nuevoObjetivo === 'Definición' && esMenorDeEdad(perfilActivo)`, llamar a `mostrarAlerta` con los textos del CA-5 y los botones `{ text: 'Cancelar', style: 'cancel' }` y `{ text: 'Cambiar objetivo', onPress: () => aplicarObjetivo(nuevoObjetivo, anterior) }`, y salir. Si no, `await aplicarObjetivo(nuevoObjetivo, anterior)`.
- La guarda `analizando` (línea 56) se mantiene antes de la pregunta.

## 4. Umbral del aviso por pesaje (CA-6)
`src/utils/useMetaNutricionActiva.js`:
- `export const UMBRAL_AVISO_META_KCAL = 50;` encima de `avisoMetaPorPeso` (línea 46).
- Línea 51: `if (!a || !d || Math.abs(a.calorias - d.calorias) < UMBRAL_AVISO_META_KCAL) return null;`. La llamada de `useAccionesCambioFisico.js:298` no cambia.

## 5. Tests
`__tests__/spec274.test.js`:
- CA-1: `kcalMinimaMetaPropia` con el perfil de Sofía (> 1000 y múltiplo de 10), con un adulto (800) y sin fecha de nacimiento (800).
- CA-2: `validarMetaEditada` con `kcalMin` 1400 y 1000 kcal → mensaje de menor; con 1400 → ''; sin `kcalMin` y 1000 → ''.
- CA-2 y CA-3 (render, como `metaNutricionModal.test.js`): menor escribe 1000 y pulsa «Guardar meta» → error visible y `onGuardar` sin llamar; adulto con 1000 → `onGuardar` con `modo: 'manual'`; línea `linea-meta-menor` solo con el menor; «Usar meta automática» llama a `onGuardar` con `{ meta: { modo: 'auto' } }` en los dos.
- CA-5: con el patrón de `objetivoDeshacer.test.js` (perfil de 17 años): tocar «Bajar de peso» abre el diálogo; «Cancelar» deja el objetivo; «Cambiar objetivo» lo guarda y ofrece «Deshacer». Con un adulto, sin diálogo.
- CA-6: 10 kcal de diferencia → null; 50 o más → aviso.
- `spec267.test.js` (CA-5, línea 119): el peso «después» pasa de 71,1 kg a uno que mueva la meta 50 kcal o más (por ejemplo 66 kg); se anota en `tasks.md` como cambio de test, no de regla.
- Al final, `npm run gate` una vez (lo hace la ronda).

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `metaNutricional.js` (función nueva) | Toda la app de metas | Nada: no cambia ninguna función existente | Solo se añade una exportación; `metaNutricional.test.js`, `metaNutricionalV2.test.js` y `spec267` se corren antes y después. |
| `validarMetaEditada` | Solo `ModalMetaNutricion` (ningún test la importa) | Mensajes de rango de adultos | El parámetro es opcional; sin él, mismo resultado. |
| `ModalMetaNutricion.jsx` | `NutricionView` y 6 suites (`metaNutricionModal`, `confirmarDescarteFormularios`, `spec123Inicio`, `spec112LenguajeClaro`, `spec144AltaFocoProteina`, `anillosYLeyenda`) | Instantáneas o textos del editor | La línea nueva solo sale con un menor; esas suites usan adultos o sin perfil. Se corren todas. |
| `cambiarObjetivo` | `CambioFisicoView`, `objetivoDeshacer`, `hooksExtraidos`, `spec255` | «Deshacer», toque sobre el ya elegido, perfil sin completar | El cuerpo se mueve sin cambios a `aplicarObjetivo`; la pregunta solo entra con menor + Definición. `objetivoDeshacer` se corre antes y después. |
| `avisoMetaPorPeso` | `useAccionesCambioFisico` y `spec267` | Que un cambio real deje de avisarse | Umbral de 50 kcal, por debajo del 2 % de cualquier meta real; se ajusta el test de la 267 y se añaden casos de 10 y 50 kcal. |
| Guardas estáticas | `mensajesHonestos`, `spec108Nombres`, `accesibilidadEstatica`, `spec112LenguajeClaro` | Textos nuevos con palabras vetadas o botones sin nombre | Los textos son frases llanas; la pregunta usa `mostrarAlerta` (botones con texto). Se corren. |

## Riesgos
- Un menor con una meta propia ya guardada por debajo del mínimo la conserva hasta que la edite (no se reescribe sola). Es lo conservador: no se cambian datos guardados; al abrir el editor verá la línea de menor y, si guarda, el error.
- La pregunta del CA-5 es un paso más para un menor; es intencionado (es el aviso que ya existe en «Tus metas»).

## Correcciones tras la revisión
Estas correcciones mandan sobre lo escrito arriba cuando se contradigan.

### C1. Quién cuenta como menor (resuelve el bloqueante)
- Lo dicho en §1 (línea 8) es falso. `edadDelPerfil` (metaNutricional.js:85-89), sin fecha, usa `PERFIL_USUARIO_BASE.fechaNacimiento` ('2010-11-26', `storage.js:72`), que hoy da 16 años: `esMenorDeEdad` devuelve true para un perfil null o sin fecha.
- Además, la guarda `fechaNacimientoValida` sola no basta: un perfil sin completar es una copia de `PERFIL_USUARIO_BASE` (`cargarPerfilUsuario`, `storage.js:374`, y el estado inicial `perfilInterno` de `useEstadoCambioFisico.js:18`), con una fecha válida de 16 años; y `cargarPerfilUsuario` rellena con esa fecha un perfil guardado sin fecha (`storage.js:386-389`). Por eso hace falta también que el alta esté completada.
- `src/utils/metaNutricional.js`, justo tras `esMenorDeEdad` (línea 121-123), añadir y exportar:
  `export function esMenorConPerfilReal(perfil, fechaReferencia = new Date())` → `perfil?.onboardingCompletado === true && fechaNacimientoValida(perfil.fechaNacimiento) && esMenorDeEdad(perfil, fechaReferencia)`.
  Usa la guarda privada `fechaNacimientoValida` (línea 93) dentro del mismo archivo; no se exporta. No se importa `perfilCompleto` (`useMetaNutricionActiva.js` ya importa de `metaNutricional.js` y crearía un ciclo).
- `esMenorDeEdad` no cambia (la usan el alta, `ritmosPermitidos` y la línea 184).
- `kcalMinimaMetaPropia` (§1): la condición pasa a `if (!esMenorConPerfilReal(perfil, fechaReferencia)) return LIMITES_KCAL.min;`.
- `ModalMetaNutricion.jsx` (§2): se importa `esMenorConPerfilReal` en vez de `esMenorDeEdad`, y `const menor = esMenorConPerfilReal(perfilUsuario)`. Con `perfilUsuario` null (valor por defecto, línea 60), sin fecha o sin alta, no hay línea `linea-meta-menor` y el mínimo es 800. Las 6 suites de la tabla de impacto que usan «sin perfil» quedan igual.
- `useAccionesCambioFisico.js` (§3): se importa `esMenorConPerfilReal` y la condición es `nuevoObjetivo === 'Definición' && esMenorConPerfilReal(perfilActivo)`. `perfilActivo` (`useEstadoCambioFisico.js:55`) es el perfil externo, el de la app o el interno, y lleva la `fechaNacimiento` y el `onboardingCompletado` reales del perfil guardado. Perfil sin completar → sin pregunta (caso de la tabla de impacto).

### C2. Tests añadidos o cambiados (§5)
- CA-1, con `fechaReferencia` fija `new Date(2026, 11, 3)` (fecha local, sin `toISOString` ni `new Date('YYYY-MM-DD')`): Sofía (`onboardingCompletado: true`, `fechaNacimiento: '2009-06-15'`, 17 años) → > 1000 y múltiplo de 10; adulto ('1990-01-01') → 800; `null` → 800; perfil con alta y sin `fechaNacimiento` → 800; `{ ...PERFIL_USUARIO_BASE }` (sin alta, 16 años por defecto) → 800.
- `esMenorConPerfilReal` con la misma `fechaReferencia`: true solo para Sofía; false para adulto, null, sin fecha, fecha inválida ('2009-13-40') y `PERFIL_USUARIO_BASE`.
- Render del modal y test de objetivo: fecha de nacimiento relativa, calculada al correr el test, para que no caduque: `const anio = new Date().getFullYear(); const fecha17 = \`${anio - 17}-01-01\`;` (siempre 17 años cumplidos) y `\`${anio - 30}-01-01\`` para el adulto. Perfiles con `onboardingCompletado: true`, `alturaCm` y `pesoKgActual`.
- Modal (CA-2, CA-3): además de menor y adulto, `perfilUsuario` null y perfil con alta sin fecha → sin `linea-meta-menor` y 1000 kcal se guarda con `modo: 'manual'`.
- Objetivo (CA-5): perfil de 17 años con `onboardingCompletado: true` (fecha relativa) → diálogo. Sin diálogo con adulto, con perfil sin alta (`onboardingCompletado: false`) y con perfil con alta sin `fechaNacimiento`.

### C3. Líneas corregidas para el implementador
- `ModalMetaNutricion.jsx`: `perfilUsuario = null` en la 60; insertar `menor` y `kcalMin` tras el `useState` de `valores` (líneas 63-68); `guardarPropia` empieza en la 150, el camino «sin tocar» va de la 151 a la 157 y la llamada a `validarMetaEditada(valores)` está en la 158; «Usar meta automática» en la 228; línea del médico (`linea-consultar-medico`) en la 221; «Meta propia» en la 254; `validarMetaEditada` en las 35-46.
- `useMetaNutricionActiva.js`: `avisoMetaPorPeso` empieza en la 43 (la constante va encima, en la 42) y la condición a cambiar está en la 48.
- `useAccionesMetas.js` es `src/components/onboarding/useAccionesMetas.js` (la cuenta del 90 % está en sus líneas 78-83).

### C4. Notas aceptadas sin cambio
- `LIMITES_KCAL` (línea 66) no se exporta; se usa solo dentro de `metaNutricional.js`.
- El mensaje de `validarMetaEditada` para el máximo sigue siendo el general también con un menor.
