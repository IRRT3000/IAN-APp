# Plan Spec 277

`constancia.js` (549 líneas) y `MenuBienvenida.jsx` (867) solo con grep y rangos. Sin claves nuevas guardadas.

## 1. Semana pasada con la meta de entreno (CA-1 a CA-4)
`src/utils/constancia.js`:
- `datosSemanaPasada` (líneas 349-454): parámetro nuevo `metaDiasEntreno = null` tras `metaDiasEstudio` (línea 357) y en el JSDoc (líneas 343-347). Junto a `diasEntreno` (línea 432): `const metaEntreno = Number(metaDiasEntreno) > 0 ? { meta: Number(metaDiasEntreno), dias: diasEntreno } : null;` y `metaEntreno` en el objeto devuelto (líneas 438-452).
- `lineasSemanaPasada` (líneas 457-484): tras la línea «Activo …» (línea 459) y antes de la de estudio, si `datos.metaEntreno`: `dias >= meta ? \`Meta de entreno cumplida: ${conNumero(dias, 'día', 'días')} con entreno\` : \`Entrenaste ${dias} de ${conNumero(meta, 'día', 'días')} de tu meta\``. Mismo patrón que la meta de estudio (líneas 461-467). El tope de 3 líneas (`MAX_DATOS_SEMANA`, línea 26) no cambia: con la línea nueva puede quedar fuera la última de las otras, como ya pasa con la de estudio.
- `sugerenciaSemana` (desde la línea 487): primera regla nueva en lugar de la línea 491: `if (datos.metaEntreno) { if (datos.metaEntreno.dias < datos.metaEntreno.meta) return \`Esta semana, apunta a tus ${conNumero(datos.metaEntreno.meta, 'día', 'días')} de entreno.\`; } else if (datos.diasActivos <= 2 && datos.diasActivos < posibles) return '…prueba con 3 días…';` (la regla de hoy queda dentro del `else`, sin cambiar su texto). Lo demás, igual.

`src/components/MenuBienvenida.jsx` (líneas 505-517): `metaDiasEntreno: motivacion.cuenta === 'entreno' ? motivacion.meta : null` junto a `metaDiasEstudio` (línea 514). Las dependencias del `useMemo` (línea 517) ya incluyen `motivacion.cuenta` y `motivacion.meta`.

## 2. Meta semanal al pulsar «Continuar» (CA-5, CA-6)
`src/components/onboarding/useAccionesOnboarding.js`:
- Importar `cargarMetaCuenta` y `guardarMetaSemanal` de `../../services/preferenciaMetaSemanal` (los mismos que usa `useAccionesMetas.js:8`).
- En la rama `guardaAlSeguir` (líneas 576-595), dentro de `conCandado`, tras `guardarPerfilCompletoUsuario` y solo si `escena === PASO_DIAS`: `if (diasElegidos && Number.isInteger(diasEntrenoSemana) && (await cargarMetaCuenta()) === 'entreno') { try { await guardarMetaSemanal(Math.max(1, diasEntrenoSemana)); } catch { anunciarError('No se pudo guardar la meta semanal.'); } }`. Es el mismo bloque que `useAccionesMetas.js:206-212`; no se extrae a una función común para no tocar `useAccionesMetas.js` (cambio quirúrgico; la repetición se anota en `tasks.md`).
- `diasElegidos` y `diasEntrenoSemana` ya llegan a este hook (línea 53). `guardarMetaSemanal` avisa a los suscriptores, así Inicio y Entrenos se actualizan sin recargar.

## 3. Estatura con un decimal (CA-7)
`src/components/onboarding/renderPaso2Antropometria.js` (líneas 43-52): añadir `decimales={1}` al `CampoNumeroAlta` de la estatura. Nada más: `CampoNumeroAlta` ya trata los decimales (línea 70, `limpiarDecimal`) y el peso ya lo usa; `ajustarEstatura` (`useAccionesOnboarding.js:160-165`) redondea antes de sumar; `sanitizarAlturaCm` redondea al guardar.

## 4. Tests
`__tests__/spec277.test.js`:
- CA-1 a CA-3: `datosSemanaPasada` con y sin `metaDiasEntreno`; `lineasSemanaPasada` con 2 de 5 y con 5 de 5; `sugerenciaSemana` con 2 de 5 (texto nuevo y sin «prueba con 3 días»), con 5 de 5 (sigue a las reglas de kcal) y sin meta (igual que hoy).
- CA-4: render de `MenuBienvenida` como en `spec265.test.js`, con meta 5 y cuenta entreno y agua dos días de la semana pasada → las dos líneas del CA-4.
- CA-5 y CA-6: con el patrón de los tests del flujo de metas (`spec267.test.js`, «Terminar mis metas»), elegir 7 y «Continuar» → `cargarMetaSemanal()` da 7 sin pulsar «Guardar metas»; con cuenta estudio, sigue en 3; sin tocar el número, no cambia.
- CA-7: render del paso de medidas: teclear «175.5» carácter a carácter → el campo muestra «175,5» y el IMC con 70 kg es 22,7; «Continuar» sin error.
- Correr antes y después: `spec116Logica`, `spec256`, `spec258`, `spec265`, `spec267`, `spec230*`, `spec189*`, `spec159CamposPostel`, `spec112LenguajeClaro`, las suites del onboarding (`grep -l OnboardingBienvenidaModal __tests__`).

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `constancia.js` (parámetro y campo nuevos, dos reglas) | `MenuBienvenida`, `spec116Logica`, `spec256`, `spec258`, `spec265` | Las líneas y la sugerencia de hoy | Sin `metaDiasEntreno` nada cambia (los tests de la 265 llaman sin él). Con él, solo se añade una línea y cambia la primera regla de la sugerencia. |
| `MenuBienvenida.jsx` (un argumento) | Inicio | Que la tarjeta cambie para quien cuenta estudio o cualquier área | Solo se pasa con cuenta `entreno`. |
| `useAccionesOnboarding.js` (guardar al seguir) | Alta nueva y «Terminar mis metas» | Pisar una meta de estudio; un fallo que bloquee el paso | Misma condición de cuenta que la Spec 267 (CA-6); el fallo solo se anuncia. Con `diasElegidos` false no se escribe. |
| `renderPaso2Antropometria.js` (decimales) | Alta y edición del perfil | Teclado distinto (decimal), estatura con coma en el borrador del alta | El borrador guarda un número; al guardar el perfil se redondea. Tests del alta (`spec095*`, `spec112*`, `spec144*`, `spec159*`) se corren. |
| Guardas estáticas | `mensajesHonestos`, `sinRachas`, `spec112LenguajeClaro` | Palabras vetadas en los textos nuevos | Frases sin «racha» ni regaños. |
