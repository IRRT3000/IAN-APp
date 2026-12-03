# Plan Spec 267

Cada punto se localizó con grep; los archivos grandes (`storage.js`, `EntrenamientosView.jsx`) solo se tocan en las líneas citadas. Sin dependencias nuevas, sin llamadas a Gemini.

## 1. Proteína sin pesas (CA-1, CA-2, CA-3)
Comportamiento actual: `repartoMacros` (`src/utils/metaNutricional.js:177-187`) elige `PROTEINA_G_KG[preferencia]` (`:46`), si no la prudente (`:54-55`), si no `PROTEINA_AUTO_POR_OBJETIVO[objetivo]` (`:47-52`, Definición 2,0) o el legado 2 g/kg. Lupita: 25 × 1,6² = 64 kg de referencia × 2,0 = 128 g. Nada mira si entrena fuerza.
1. `metaNutricional.js`, junto a `PROTEINA_AUTO_POR_OBJETIVO`: `export const PROTEINA_SIN_PESAS_POR_OBJETIVO = { Mantenimiento: 1.2, Volumen: 1.4, 'Definición': 1.6, 'Recomposición': 1.6 };` con un comentario que cite las fuentes (ISSN de la Spec 069; Leidy 2015).
2. Mismo archivo, junto a `proteinaPrudente` (`:97`): `export function sinPesas(perfil)` → `perfil?.preferenciaProteina === 'sin_pesas' || diasValidos(perfil?.diasEntrenoSemana) === 0` (`diasValidos` ya existe en `:71`).
3. `repartoMacros`: nuevo parámetro `sinPesas = false`. Orden: explícita (`PROTEINA_G_KG`) → prudente → si `sinPesas`, `PROTEINA_SIN_PESAS_POR_OBJETIVO[objetivo]` → auto/legado como hoy. `'sin_pesas'` no está en `PROTEINA_G_KG`, así que cae en la rama nueva.
4. Pasar `sinPesas: sinPesas(p)` en `detalleMetaNutricional` (`:220-227`) y `sinPesas: sinPesas(perfil)` en `metaPropuesta` (`src/utils/gastoAdaptativo.js:122-130`).
5. `src/services/storage.js:101`: añadir `'sin_pesas'` a `PREFERENCIAS_PROTEINA_VALIDAS` (lo usan `sanearCamposMeta` `:115` y `services/borradorAlta.js:27`).
6. `src/components/onboarding/base.js:89-94` (`CATALOGO_PROTEINA`): añadir tras «Según mi objetivo» `{ id: 'sin_pesas', titulo: 'No hago pesas', subtitulo: 'Entre 1,2 y 1,6 g por kilo, según tu objetivo.' }`.
7. `src/components/onboarding/renderPasosMeta.js:171`: subtítulo «Si no haces pesas, elige «No hago pesas»: necesitas menos.».

## 2. Cardio y meta (CA-4)
Comportamiento actual: `TarjetaCardio.jsx:27-33` muestra «Cardio · unas N kcal» sin explicar nada.
1. `src/components/entrenamientos/TarjetaCardio.jsx`: bajo el subtítulo, solo si `kcal !== null`, `<Text style={styles.subtitulo}>Tu meta ya cuenta tu actividad.</Text>` (mismo estilo, tokens existentes). Sin tocar el cálculo de la meta.

## 3. Aviso de meta ajustada por el peso (CA-5)
Comportamiento actual: `guardarPesoRapido` (`src/components/cambioFisico/useAccionesCambioFisico.js:257-309`) muestra «Peso guardado» (`:289-290`), recarga el perfil (`:295`) y no compara la meta.
1. `src/utils/useMetaNutricionActiva.js`, junto a `resolverMetaParaMostrar` (`:36`): `export function avisoMetaPorPeso(antes, despues, guardada)`: si `guardada?.modo === 'manual'` → `null`; `a = resolverMetaParaMostrar(antes, guardada)`, `d = resolverMetaParaMostrar(despues, guardada)`; si falta alguno o `a.calorias === d.calorias` → `null`; si no, `` `Tu meta se ajustó a ${d.calorias} kcal por tu nuevo peso` ``.
2. `useAccionesCambioFisico.js`, tras `cargarPerfilUsuario()` (`:295`): `const aviso = avisoMetaPorPeso(perfilActivo, perfilActualizado, await cargarMetaNutricion())` (ya importado en `:9`); si hay aviso, `anunciar(aviso)` y `mostrarConfirmacion(aviso)` (la confirmación reemplaza a «Peso guardado»: es una sola, de 1,6 s). Dentro del `try` que ya existe, así un fallo no afecta al guardado.

## 4. Bug: días de entreno y meta de estudio (CA-6)
Comportamiento actual: `guardarMetas` (`src/components/onboarding/useAccionesMetas.js:205-211`) llama a `guardarMetaSemanal(Math.max(1, diasEntrenoSemana))` sin mirar `metaSemanalCuenta`; la meta semanal es un solo número compartido (`services/preferenciaMetaSemanal.js:36-49`).
1. `useAccionesMetas.js:205`: añadir la condición `(await cargarMetaCuenta()) === 'entreno'` (importar `cargarMetaCuenta` de `preferenciaMetaSemanal`, que nunca lanza y devuelve `'entreno'` por defecto).

## 5. Bug: meta de estudio en Entrenos (CA-7)
Comportamiento actual: `EntrenamientosView.jsx:1141` pinta la fila «Semana» con cualquier cuenta; con estudio dice «Meta cumplida · N días con estudio» (`utils/motivacionEntrenos.js:134`).
1. `EntrenamientosView.jsx:1141`: añadir `celebraEntreno &&` a la condición (`celebraEntreno = motivacion.cuenta === 'entreno'` ya existe en `:388`). La línea de ventana «Entrenaste…» va dentro del mismo bloque y también se oculta: se deja dentro (es una sola condición). *Nota para la revisión:* si se prefiere conservar «Entrenaste N días…», sacar solo la fila; el plan elige la condición única por simplicidad.

## 6. Experiencia con comas (CA-8)
Comportamiento actual: `calcularTiempoEntrenando` (`src/services/storage.js:331`) hace `partes.join(' y ')`.
1. `storage.js:331`: `texto: partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes[0]`.

## 7. «Recién iniciado» antes de responder (CA-9)
Comportamiento actual: el alta corta guarda `fechaInicioEntreno` = hoy (`useAccionesOnboarding.js:385-386`); «Terminar mis metas» la carga (`useEstadoOnboarding.js:339-353`) y la tarjeta del paso (`renderPaso3Antiguedad.js:170-193`) dice «Recién iniciado» antes de elegir nada.
1. `src/services/storage.js:94`: añadir `'fechaInicioEntreno'` a `METAS_RESPONDIBLES`.
2. `src/components/onboarding/useEstadoOnboarding.js:339`: si `modo === 'metas' && base.metasPendientes === true` y `metasRespondidas` no incluye `'fechaInicioEntreno'`, la fecha de inicio empieza en `null` (rama del `else` de `:354-357`). Misma condición que `sinResponder` (`:366-369`), escrita en línea porque `sinResponder` se declara después.
3. `src/components/onboarding/useAccionesOnboarding.js:536-546`: al guardar la experiencia, añadir `metasRespondidas: [...new Set([...previas, 'fechaInicioEntreno'])]` (con `previas` como en `:573`).
4. `src/components/onboarding/renderPaso3Antiguedad.js:170-193`: el bloque 3 (tarjeta «Tiempo entrenando») solo se pinta si `fechaInicioEntrenoEfectiva` no es `null`.
La validación del paso ya exige fecha (`useAccionesOnboarding.js:344-359`, `validarFechaAlta`), así que nadie avanza sin dato.

## 8. «Paso 5» en «Perfil listo» (CA-10)
Comportamiento actual: la celebración no pinta cabecera (`OnboardingBienvenidaModal.jsx:142-207`), pero `transicionarAEscena` anuncia «Paso 5» al llegar a Objetivo (`useAccionesOnboarding.js:375`), y en la web `RegionAnuncios.jsx:20-26` lo deja 5 s en un nodo oculto que sí sale en el texto de la página.
0. Verificar primero en la web (Playwright, 360 px): alta completa y, al ver «Perfil listo», buscar «Paso 5» en `document.body.innerText` y en el árbol de accesibilidad. Si no viene de la región de anuncios, parar y replantear este punto.
1. `src/utils/accesibilidad.js`: `export const vaciarAnuncios = () => suscriptores.forEach((fn) => fn(''));` (solo web lo escucha).
2. `src/components/base/RegionAnuncios.jsx:20-26`: si el texto llega vacío, limpiar temporizadores, `setMensaje('')` y no programar nada más.
3. `src/components/onboarding/useEstadoOnboarding.js:597`: si `nuevaEscena > ULTIMO_PASO` (celebración), `vaciarAnuncios()`. El foco ya va al título «Perfil listo» (`useFocoTituloPaso`).

## Tests
- Nuevo `__tests__/spec267.test.js`:
  - CA-1/CA-2: perfil de Lupita con `sin_pesas` → 102 ± 1; `auto` + 0 días → 102 ± 1; `auto` + 3 días → 128 ± 1; Mantenimiento 1,2 y Volumen 1,4 con `sin_pesas`; `alta` + 0 días → 2,0 g/kg; 60+ sedentario → 1,2; `metaPropuesta` con un perfil `sin_pesas` usa 1,6 g/kg.
  - CA-3: `sanearCamposMeta({ preferenciaProteina: 'sin_pesas' })` la conserva; render del paso de proteína: existe «Proteína No hago pesas» y no existe el texto «para quien entrena fuerza».
  - CA-4: render de `TarjetaCardio` con zumba 50 min y 64 kg → «Tu meta ya cuenta tu actividad.»; sin peso → no aparece.
  - CA-5: `avisoMetaPorPeso` con 72 → 71,1 kg (Lupita) da el texto con las kcal nuevas; mismo peso → `null`; meta manual → `null`; perfil incompleto → `null`.
  - CA-6: con `metaSemanalCuenta: 'estudio'` y meta 3, `guardarMetas` con 2 días elegidos deja 3; con `entreno`, 2 (render del asistente en modo metas, como `spec123Onboarding.test.js`).
  - CA-7: `EntrenamientosView` con cuenta `estudio` y `cualquiera` no muestra «Meta cumplida» ni «de 3 días esta semana»; con `entreno`, sí.
  - CA-8: `calcularTiempoEntrenando` con 3 años, 3 meses y 2 días; con 2 partes; con 1.
  - CA-9: modo metas con `metasPendientes: true` y fecha de hoy guardada: no hay «Recién iniciado» ni «Tiempo entrenando»; tras «Empecé hoy», sí; con `metasRespondidas: ['fechaInicioEntreno']`, la fecha guardada aparece.
  - CA-10: `RegionAnuncios` en web (`Platform.OS = 'web'`): `anunciar('Paso 5')`, avanzar 60 ms, `vaciarAnuncios()` → sin texto; render de la celebración sin `/Paso \d/`.
- Cambios a propósito en tests existentes:
  - `__tests__/spec123MetaSemanal.test.js:148`: en Entrenos con meta de estudio, `queryByText('Meta cumplida · 1 día con estudio')` pasa a ser `null` (CA-7). El resto del test (sin franja ni vibración) sigue.
  - `__tests__/perfilFechas.test.js`: ningún caso tiene tres partes (`:58`, `:74`, `:79`, `:84`), no cambia; buscar con grep «años y» en el resto de tests por si alguno lo fija.
  - `__tests__/__snapshots__/caracterizacionOnboarding.test.js.snap`: el paso de proteína (opción nueva y subtítulo, CA-3) y, en «Terminar mis metas», el paso de experiencia sin tarjeta (CA-9). Regenerar con justificación en `tasks.md`.
- Al final, `npm run gate` una vez.

## Riesgos
- **Proteína legada:** un perfil con 0 días y preferencia `null` (legado) pasa de 2 g/kg a 1,2–1,6 g/kg. Es lo buscado (no entrena), pero cambia números guardados en automático; la meta manual no cambia.
- **Meta automática que baja con el aviso:** el aviso sale solo si cambian las kcal; un pesaje de un día pasado que no cambia el peso actual no avisa.
- **CA-9:** quien deja «Terminar mis metas» a medias y no guardó la experiencia la verá vacía otra vez (es lo correcto: no la respondió). Quien la guardó la recupera gracias a `metasRespondidas`. «No entreno» no guarda la experiencia en ese paso (como hoy) y al volver vuelve a salir vacía.
- **CA-10:** la causa es una deducción a partir del código; el paso 0 la verifica antes de cambiar nada.
- **CA-7:** ocultar el bloque también oculta «Entrenaste N días en las últimas 2 semanas» con meta de estudio (ver nota del punto 5).
