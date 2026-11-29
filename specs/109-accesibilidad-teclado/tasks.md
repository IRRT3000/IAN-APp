# Tareas de la Spec 109: accesibilidad II

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (3 bloqueantes), incorporados en «Ajustes tras la revisión» de plan.md (manda). Se implementa después de la 107. Decisiones D1–D3 de ian.

- [x] 1. `tecladoGrupos.js` (flechas, Inicio y Fin, Espacio, foco itinerante y observador) con tests e instalado en `App.js`.
  - `activar` = `el.click()`: comprobado en Chromium que dispara `onPress` en `Pressable`, `TouchableOpacity` y `BotonInteractivo` (no hizo falta el `keydown` de Enter).
  - `jsdom@26.1.0` como devDependency con `npm i -D` (`npx expo install --dev jsdom` falló: el proxy bloquea React Native Directory).
- [x] 2. Los `radiogroup` que faltan y la lista de radios revisados.
  - Añadidos: Estudio («Materia», «Categoría», «Tiempo dedicado»; los chips de minutos van en su propio grupo y «Otro» queda fuera), `GestionMateriasModal` (2 × «Categoría»), `CalculadoraPesoModal` («Sentido de la conversión»), `CatalogoEjerciciosModal` («Filtrar por grupo muscular», «Grupo muscular», «Implemento»), `renderModalBascula` («Momento del día»), `renderPasoSexo` («Sexo»), `renderPaso4Objetivo` («Objetivo»), `SelectorSemanal` («Día de la semana»).
  - Fuera de la lista I8, también: `renderPasosMeta` (actividad, ritmo, proteína y grasa no tenían grupo) y las pestañas de materia de `EstudioView` (`tab` sin `tablist`: ahora `tablist` «Filtrar por materia»).
  - Ya tenían grupo: `ModalProgresoEjercicio` (línea 156), `onboarding/base.js` (recibe el rol por props). `SelectorSemanal` no es una FlatList: son 7 días montados.
  - Guarda: `__tests__/spec109Grupos.test.js`.
- [x] 3. Mapa: rejilla de fechas, una sola parada, flechas entre meses y Enter.
  - `dataSet` llega al DOM como `data-*` en RNW 0.21. La celda lleva además `data-hoy="1"` para elegir la parada inicial.
  - Trampa: RNW pinta `role="button"` como `<button>` y, con `aria-disabled`, le pone `disabled`, que no admite foco. El gestor quita solo el atributo nativo `disabled` de los días futuros del mapa (siguen con `aria-disabled` y sin `onPress`).
- [x] 4. `main` y niveles de encabezado. 45 encabezados: 1 en `EncabezadoPantalla`, 3 en los subtítulos de `ModalRutinas` («Mis rutinas», «Plantillas» y cada programa), 2 en el resto.
- [x] 5. «Otro» de 44 px y días del mapa de 40 px, comprobando a 320 px. El campo usa `marginVertical: -1` para cubrir también el borde de la caja (44 en Chromium).
- [x] 6. Tests, `npm run gate`, comprobación en Chromium y video. Snapshots de `caracterizacionOnboarding` y `caracterizacionCambioFisico`: solo añaden `aria-level` y `radiogroup` con su nombre.
