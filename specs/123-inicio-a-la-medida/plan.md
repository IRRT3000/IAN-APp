# Plan de la Spec 123

Archivos de más de 500 líneas que se tocan: `storage.js`, `MenuBienvenida.jsx`, `PanelConfiguracionLateral.jsx`, `OnboardingBienvenidaModal.jsx` y sus hooks. En ellos se localiza con `grep` y se lee solo el rango que hace falta.

## Pasos
1. **Preferencia de áreas** (`src/services/preferenciaAreas.js`, nuevo; patrón de `preferenciaMetaSemanal.js`).
   - `areasDelDia` se guarda en `CLAVE_PREFERENCIAS`.
   - Funciones: `sanearAreas(v)`, `cargarAreas()` y `guardarAreas(lista)`, más un suscriptor `suscribirAreas(fn)` para que Inicio, el mapa y Configuración se actualicen sin recargar.
   - `AREAS_SALUD = ['comida','agua','animo','sueno']`.
   - `sanearPreferencias` (`respaldo.js:114`) aplica `sanearAreas` si la clave existe.
2. **Motor del mapa** (`waterGlassEngine.js`):
   - `contextoDeFecha(contextoHabitos, fecha)` añade `areasActivas` a partir de `contextoHabitos.areasActivas`.
   - `calcularAreasDia` devuelve `null` en las áreas que no están en `areasActivas`. `entreno` y `comida`, que hoy nunca son `null`, también pueden serlo. Si no se pasa `areasActivas`, el resultado es el mismo que hoy.
   - `calcularScoreVaso` hace la media de lo que no es `null`. Si todo es `null`, porque ningún área marcada cuenta todavía ese día, el score es 0.
   - `textoAreasDelDia(areas = todas)` admite una lista y usa `plural`/`conNumero`.
3. **Resumen anual** (`storage.js`, en torno a la línea 1980):
   - La función que arma el resumen recibe las áreas (o las lee con `cargarAreas`) y las mete en `contextoHabitos`.
   - Hay que confirmar con `grep` que el resumen no se guarda en disco. El plan supone que se calcula en cada carga, como indica el grill-me; si hubiera una caché, se invalida al cambiar las áreas.
   - `DaySummaryModal` ya usa `resumen.areas` y no pinta las áreas `null`. Hay que comprobarlo y, si hace falta, filtrarlas.
4. **Inicio** (`MenuBienvenida.jsx:171-250`):
   - `anillos.filter((a) => areasActivas.includes(claveArea(a.clave)))`, donde `calorias` corresponde al área `comida`.
   - `siguienteAccion` recibe `d.areas` y cada regla comprueba la suya: la de entreno mira `entreno`; las de `comida-pendiente`, `kcal-alta` y `proteina` miran `comida`; la de `agua` mira `agua`. La de `regreso` sigue igual. La de `estancamiento` exige `entreno`.
   - Si la 117 ya está implementada, `resumenDia.js` recibe las áreas y omite las desmarcadas.
5. **Meta semanal**:
   - `preferenciaMetaSemanal.js` añade `metaSemanalCuenta: 'entreno' | 'estudio' | 'cualquiera'`, saneada y con `'entreno'` por defecto.
   - `metaCuentaEfectiva(cuenta, areas)` devuelve `'cualquiera'` si el área elegida no está marcada.
   - `diasQueCuentanSemana(resumenSemana, cuenta, areas)`:
     - `entreno`: lo de hoy (días con entreno; el descanso no cuenta).
     - `estudio`: días con minutos de estudio mayores que 0.
     - `cualquiera`: días con alguna área marcada mayor que 0.
   - Se buscan con `grep` los usos de `diasEntrenadosSemana` en `MenuBienvenida` y `useCelebracionMetaSemanal` y se cambian a este recuento.
   - Los textos van en `src/utils/textosMetaSemanal.js` (nuevo): «días entrenados», «días con estudio» y «días con actividad».
6. **Configuración** (`src/components/configuracion/SeccionAreasDia.jsx`, nuevo):
   - Lista de 6 `Pulsable` con `role="checkbox"`, `aria-checked` y la etiqueta del área.
   - El botón «Solo cuidar mi salud» y otro «Todas las áreas».
   - La nota «Deja al menos un área» aparece en una región `aria-live`.
   - Se inserta en `PanelConfiguracionLateral.jsx` antes de «Recordatorios», con `EncabezadoSeccion etiqueta="Qué cuenta en tu día"`.
   - El selector «La meta cuenta días con» es un `radiogroup` de `Chip` junto al ajuste de la meta semanal que ya existe (hay que localizarlo con `grep` «Meta semanal»). Muestra el aviso cuando la meta pasa a «Cualquier área».
7. **Alta** (`useAccionesOnboarding`, `useEstadoOnboarding` y los `renderPaso*`):
   - Se localizan con `grep` la pregunta de antigüedad (`anioInicio`/`seleccionarEmpeceHoy`) y la de proteína (`seleccionarProteina`).
   - El hook recibe `areasActivas`. Si `entreno` no está, esos pasos se saltan como hace hoy `saltarPregunta`, sin pantalla intermedia. Los valores quedan así:
     - `fechaInicioEntreno` es `null`, que ya se acepta como «sin dato» (hay que confirmarlo en `guardarPerfilCompletoUsuario`).
     - La preferencia de proteína es `'auto'`.
   - El enlace «No entreno: solo quiero cuidar mi salud» va en la primera pantalla de metas del alta nueva (no en la edición). Llama a `guardarAreas(AREAS_SALUD)` y fija el salto.
8. **Metas del médico.** Se añade una línea de texto en `ModalMetaNutricion.jsx` sobre el formulario.
9. **Tests**:
   - `spec123Areas.test.js`: preferencia, motor del mapa y textos.
   - `spec123Inicio.test.js`: anillos y Siguiente acción.
   - `spec123MetaSemanal.test.js`.
   - `spec123Onboarding.test.js`: el salto de preguntas.
   - Pasan sin cambios los tests existentes del mapa, que no reciben `areasActivas`.
10. **Playwright y video** a 390 px: aplicar «Solo cuidar mi salud» y ver cómo cambian Inicio y el mapa.

## Riesgos
- **El alta es grande y delicada** (specs 106 y 113). Se toca solo la condición de salto, con tests.
- **Rendimiento del mapa.** Recalcular al vuelo ya es lo que se hace hoy, y solo se añade un filtro.
- **Textos con 1 a 6 áreas.** CA-4 cubre los casos extremos, y hay un test con 2 y 3 áreas.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 5 bloqueantes. Todos quedan resueltos aquí y también se aplican los menores. La spec se actualiza en los puntos marcados.

**B1 y B2. Alta (el RF-5 se reduce y se concreta).**
- **Dónde va el enlace.** «No entreno: solo quiero cuidar mi salud» va en la propia pantalla de `PASO_EXPERIENCIA` («¿Desde cuándo entrenas?», `onboarding/base.js:55-61`), junto a «Empecé hoy». Al tocarlo:
  1. Hace lo mismo que «Empecé hoy» (`seleccionarEmpeceHoy`): `fechaInicioEntreno` queda en la fecha local de hoy. No se usa `null` en ningún momento, así que `faltaDato`, `guardarPerfilCompletoUsuario` y `calcularTiempoEntrenando` no cambian.
  2. Guarda `guardarAreas(AREAS_SALUD)`.
  3. Pone `sinEntreno = true` en el estado del alta y avanza.
- **Paso de proteína.** `pasosDelFlujo` recibe `sinEntreno`. Con `sinEntreno`, o si las áreas cargadas no incluyen `entreno`, quita `PASO_PROTEINA` y deja la preferencia en `'auto'` (que es válida, `storage.js:84`).
  - `anuncioDe` («Paso x de n») y `textoDuracionAlta` se calculan con la lista ya filtrada.
  - El índice no salta: el filtro solo quita un paso que está por delante del actual.
- **Edición.** En modo edición, `PASO_EXPERIENCIA` sigue apareciendo, para que se pueda editar la fecha. Solo se quita la proteína si Entreno está desmarcado.
- **Celebración.** Con `sinEntreno`, la celebración final no muestra la línea «Desde …» (`renderEscenaCelebracion.js:140`).
- **Carga de las áreas.** El modal recibe `areasActivas` como prop desde App (ya cargadas), así que no parpadea. Mientras no lleguen, se usan las seis.
- **Tests:**
  - Alta con «No entreno»: el perfil se guarda con la fecha de hoy, las áreas quedan en `AREAS_SALUD`, no aparece el paso de proteína, el contador dice «Paso x de n» con n − 1 y la celebración sale sin «Desde».
  - Edición con Entreno desmarcado: aparece la experiencia y no aparece la proteína.
- La CA-6 queda redactada así: «el alta con "No entreno" no pregunta la proteína y guarda la fecha de hoy; la edición conserva la pregunta de la fecha».

**B3. Dónde va «La meta cuenta días con».** Va dentro de la sección nueva `SeccionAreasDia` de Configuración, debajo de las casillas, porque en Configuración no hay ningún ajuste de meta semanal. La meta en sí (el número de días) se sigue cambiando en `TarjetaMotivacion`, como ahora.

**B4. Recuento de la meta.**
- **Datos.** `useMotivacionEntrenos` recibe además `resumenHabitos`. Si la 116 ya está implementada, es `resumenReciente`, que junta el año anterior al principio de enero, y así una semana que cruza el año no pierde días. Si no, es `resumenAnioActual`, con esa limitación documentada.
- **Cálculo.** `resumenSemanaEntrenos` (`motivacionEntrenos.js:30-51`) sigue igual para `entreno`. Para `estudio` y `cualquiera` hay una función nueva, `resumenSemanaHabitos(resumenHabitos, { cuenta, areas, hoy, meta })`, con la misma forma de salida (`diasEntrenados`, `cumplida`…), fechas locales y construcción inmutable.
  - `estudio`: cuenta los días con `minutosEstudio > 0`.
  - `cualquiera`: cuenta los días con alguna área activa mayor que 0 según `calcularAreasDia`. Ahí el descanso cuenta, porque el área de entreno vale 1 en un día de descanso.
- **Celebración.** `useCelebracionMetaSemanal` solo se activa con `cuenta === 'entreno'`, así que el flujo actual no cambia y no hay celebraciones falsas al cambiar de ajuste. Con `estudio` o `cualquiera`, la tarjeta muestra el estado «Meta cumplida» (Spec 111) sin animación.
- **Textos.** `textosMetaSemanal.js` cubre `TarjetaMotivacion.jsx:28-30,86`, `EntrenamientosView.jsx:282` y `MenuBienvenida.jsx:300`. Por ejemplo:
  - «Esta semana entrenaste» o «Esta semana estudiaste»
  - «Días con actividad esta semana»
  - «Semana 2/3»
- **Persistencia de la meta.** `metaCuentaEfectiva` se deriva y no se guarda: si vuelves a marcar Estudio, la meta vuelve sola a contar estudio. El aviso dice «La meta cuenta "cualquier área" mientras Estudio esté desmarcado». Hay un test.
- La CA-5 queda así: «con la cuenta en Estudio y 2 de 3 días con estudio, la tarjeta dice "2 de 3 días con estudio"; al tercer día muestra "Meta cumplida" sin animación; al desmarcar Estudio aparece el aviso y la cuenta efectiva es "cualquiera"».

**B5. Cableado del mapa.**
- `calcularContextoHabitos` recibe `areasActivas` y la devuelve. `contextoDeFecha` la copia solo si viene, de modo que, sin `areasActivas`, el objeto devuelto es idéntico al de hoy. Hay un test de igualdad exacta.
- App lee `cargarAreas()` dentro del `Promise.all` de `refrescarHabitosConcurrentes` y la pasa en `opciones` a `obtenerResumenAnualHabitos`, que la mete en el contexto.
- `guardarAreas` llama a `avisarCambioHabitos()` (`utils/avisoHabitos.js`), y con eso `useRefrescoHabitos` recalcula.
- `DaySummaryModal.jsx:70-125`: las filas se generan desde `AREAS_DEL_DIA` filtrado por las áreas activas, y un área desmarcada no se pinta.
- `HeatmapView.jsx:59` y `LeyendaNiveles.jsx:15,37` usan `textoAreasDelDia(areas)` y el número de áreas activas. `textoAreasDelDia()` sin argumentos devuelve el mismo texto que hoy, para no tocar los snapshots de la 104 y la 110.
- Confirmado: el resumen no se guarda en disco.

**Menores**
- `calcularScoreVaso` devuelve 0 con todas las áreas en `null`. Hay un test.
- `sanearPreferencias` sanea `areasDelDia` y `metaSemanalCuenta`. Tras restaurar un respaldo, se llaman `recargarAreas()` y `recargarMetaCuenta()`, junto a `recargarMetaSemanal` (`PanelConfiguracionLateral.jsx` ~734).
- Escrituras en las preferencias: `guardarAreas` y `guardarMetaSemanalCuenta` pasan por una cola común (`encolarPreferencias`, en el mismo módulo que lee y escribe `CLAVE_PREFERENCIAS`), para que no se pisen entre sí.
- `sanearAreas` devuelve las áreas en el orden de `AREAS_DEL_DIA`.
- La regla `regreso` de `siguienteAccion`:
  - Con Agua desmarcada, el texto es «Qué bueno verte de nuevo. Empieza con algo pequeño.» y la acción es la de la primera área activa (por ejemplo, «Registrar comida»).
  - Con Agua marcada, todo sigue igual.
- Anillos con 1 a 3 elementos: hay que revisar el diseño de `AnillosDelDia` (columnas con `columnasAnillos`). Los snapshots se regeneran y se justifican.
- Casillas de `SeccionAreasDia`:
  - Nativo: `accessibilityRole="checkbox"` y `aria-checked`, como en `SeccionRespaldo.jsx:165`. Web: `role="checkbox"` como prop.
  - La última área marcada no lleva `disabled`, para que siga enfocable y muestre la nota.
- **CA nuevas:**
  - **CA-8.** `ModalMetaNutricion` muestra la línea del médico.
  - **CA-9.** Desmarcar Estudio no borra ninguna sesión, y la pestaña Estudio sigue mostrándolas.
  - **CA-10.** Esta es condicional a la 117: el resumen hablado omite las áreas desmarcadas. Si la 117 aún no está implementada, queda como tarea suya.
- Las tareas se dividen (ver `tasks.md`).
- **Re-revisión (PLAN_APROBADO), menor:** `sinEntreno` se reinicia si el usuario vuelve atrás desde el paso siguiente y elige una fecha, o si en la edición marca Entreno.
- **Revisión de código (decisión):** en «Recalcular» con Entreno desmarcado no se pregunta la proteína y se conserva la preferencia que ya tenía el perfil (no se fuerza a `'auto'`); solo el alta con «No entreno» la deja en `'auto'`.
