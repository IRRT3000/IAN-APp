# Plan Spec 283

Archivos de menos de 700 líneas, salvo `storage.js` (no se toca) y `metaNutricional.js` (solo grep y rangos). Sin claves guardadas nuevas.

## 1. Aviso de menor (CA-1)
`src/components/cambioFisico/useAccionesCambioFisico.js`:
- Línea 26: importar también `AJUSTE_POR_OBJETIVO` de `../../utils/metaNutricional`. `etiquetaObjetivo` ya está importado (línea 30).
- Líneas 62-73: comentario «Spec 274 (CA-5) y Spec 283 (CA-1): siendo menor, se pregunta antes de cualquier objetivo con déficit.». Condición `(AJUSTE_POR_OBJETIVO[nuevoObjetivo] ?? 0) < 0 && esMenorConPerfilReal(perfilActivo)`. Título `\`${etiquetaObjetivo(nuevoObjetivo)} con menos de 18 años\``.

## 2. Macros con la regla (CA-2, CA-3)
`src/utils/metaNutricional.js`:
- Tras `repartoMacros` (línea 225), `export function macrosParaKcal(perfil, calorias, fechaReferencia = new Date())`:
  ```js
  const p = perfil || {};
  const peso = numeroPositivo(p.pesoKgActual ?? p.pesoKgBase, PERFIL_USUARIO_BASE.pesoKgBase);
  const objetivo = OBJETIVOS_PERFIL_VALIDOS.includes(p.objetivo) ? p.objetivo : 'Mantenimiento';
  return repartoMacros({ peso, pesoRef: pesoReferencia(p, fechaReferencia), objetivo, preferencia: p.preferenciaProteina,
    calorias, prudente: proteinaPrudente(p, fechaReferencia), sinPesas: sinPesas(p) });
  ```
- `detalleMetaNutricional` (líneas 256-266): `const { proteinas, carbohidratos, grasas } = macrosParaKcal(p, calorias, fechaReferencia);`. Mismos argumentos que hoy: `peso` y `objetivo` se calculan igual (líneas 235 y 238).

`src/components/onboarding/useAccionesMetas.js`:
- Línea 15: cambiar el import de `reescalarMacros` por `macrosParaKcal`. `reescalarMacros` sigue exportada: la usa `ModalMetaNutricion.jsx:126`.
- Líneas 89-92: `: macrosParaKcal(perfilBorrador, kcalResumen);`. Comentario «Spec 283 (CA-3): al cambiar las kcal, la proteína y la grasa siguen su regla».

## 3. Estatura de la tarjeta (CA-4)
`src/components/onboarding/renderPaso2Antropometria.js:165`: `{\`${conDato(typeof estaturaCm === 'number' ? Math.round(estaturaCm) : estaturaCm)} cm\`}`, con el comentario «Spec 283 (CA-4): la estatura que se guarda (cm enteros)».

## 4. «Peso de hoy» en «Editar perfil» (CA-5)
- `src/components/onboarding/useEstadoOnboarding.js:327`: `const peso = Number(modoEdicion ? (base.pesoKgActual ?? base.pesoKgBase ?? base.pesoInicialKg) : (base.pesoKgBase ?? base.pesoKgActual ?? base.pesoInicialKg));`. `modoEdicion` ya está en las dependencias del efecto (línea 465). Se devuelve `pesoPerfilInicial: inicialPeso` desde el hook: se guarda en un estado o ref junto a `pesoInicialKg` (línea 62) y se añade al objeto de la línea 624.
- `src/components/OnboardingBienvenidaModal.jsx:85`: pasar `pesoPerfilInicial` a `useAccionesOnboarding`.
- `src/components/onboarding/useAccionesOnboarding.js`, `guardarPerfilBase` (líneas 390-442): tras `pesoRedondeado` (línea 398), `const enEdicion = modoEdicion && !altaNueva; const pesoSinTocar = enEdicion && redondear1(pesoPerfilInicial) === pesoRedondeado;`. En `payloadPerfil` (líneas 411-434), `pesoKgBase` y `pesoInicialKg` solo van si `!enEdicion`, y se añade `...(enEdicion ? (pesoSinTocar ? { actualizarPesoActual: false } : { pesoKgActual: pesoRedondeado }) : {})`. `storage.js` ya entiende las dos formas: si `pesoKgBase` no llega usa el guardado (líneas 492-500), con `pesoKgActual` lo guarda (líneas 506-512), y con `actualizarPesoActual: false` lo conserva (líneas 513-517).
- `handleFinalizarCelebracion` (líneas 648-666) solo se usa en el alta: no cambia.

## 5. Tests
`__tests__/spec283.test.js`:
- CA-1: render de Físico o el hook (patrón de `spec274.test.js`, CA-5) con una menor en Mantener → «Perder grasa y ganar músculo» abre el diálogo con el título nuevo. «Cancelar» → objetivo sin cambiar. Adulto → sin diálogo. «Bajar de peso» → título de hoy.
- CA-2: `macrosParaKcal(perfil, detalle.calorias)` da los mismos macros que `detalleMetaNutricional(perfil)` en 4 perfiles: adulto, menor, 60+ sedentario y sin pesas.
- CA-3: flujo de «Tus metas» (patrón de `onboardingMetas.test.js` o `spec189MetasRespondidas.test.js`) con el perfil del CA-3 → 25 «Bajar 50 kilocalorías» → resumen con 160 g de proteína. «Guardar metas» → la meta guardada con 160 g.
- CA-4: render del paso de medidas con «161,5» → «162 cm» en la tarjeta e IMC 19,9 con 52 kg.
- CA-5: «Editar perfil» (patrón de `spec107Onboarding.test.js`, `montar({ modoEdicion: true })`) con base 74,6 y actual 74,3 → el campo muestra 74,3. Guardar sin tocar → perfil con 74,3 y 74,6. Cambiar a 74 → 74 y 74,6. El alta nueva guarda base y actual iguales, como hoy.
- Revisar el snapshot `__snapshots__/caracterizacionOnboarding.test.js.snap`: si fija «161.5 cm» o el peso del alta en edición, se actualiza a propósito y se anota en `tasks.md`.
- Correr antes y después: `spec274`, `spec277`, `spec267`, `spec189MetasRespondidas`, `onboardingMetas`, `perfilCamposMeta`, `spec107Onboarding`, `caracterizacionOnboarding`, `spec144*`, `spec257`, `metaNutricional*` (grep) y `spec283`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| Condición del aviso de menor | Físico (objetivo) | Preguntar a quien no hace falta | Solo con ajuste negativo y menor con perfil real. Hoy eso son «Definición» y «Recomposición». |
| `detalleMetaNutricional` usa `macrosParaKcal` | Toda meta automática, revisión semanal, IA | Cambiar metas ya calculadas | Mismos argumentos. Test de igualdad en 4 perfiles y suites de metas. |
| Macros de «Tus metas» con kcal propias | Meta manual guardada | Con kcal muy bajas, macros cuyas kcal suman más que la meta (proteína y grasa fijas, carbohidratos 0) | Es coherente con lo elegido. El aviso de meta muy baja queda como propuesta (R4-13). Se anota en el informe. |
| Estatura en la tarjeta | Alta y «Editar perfil» | Que el IMC cambie | El IMC sigue con el valor del campo. Solo cambia el texto. |
| Payload del perfil en edición | `guardarPerfilCompletoUsuario`, Físico, metas automáticas | Que el peso del alta deje de poder corregirse desde el perfil | En edición, el campo es «Peso de hoy»: el peso del alta queda fijo, que es lo que dice la etiqueta. Se anota en el informe para Ian. |
