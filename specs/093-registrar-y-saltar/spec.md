# Spec 093 — «Registrar» sin tapar nada y «Saltar por ahora» sin perfil inventado

Origen: pruebas con 7 perfiles (2026-11-29), hallazgos 2 y 3. 6 de 7 usuarios vieron el «+» encima de otros controles. Quien salta el alta ve un perfil falso (16 años, hombre, 182 cm, 74 kg) y la bienvenida vuelve en cada recarga.

## 1. Objetivo
Que ningún botón flotante tape contenido en Inicio ni en Estudio, y que saltar el alta deje la app sin datos personales inventados y sin volver a preguntar en cada arranque.

## 2. Requisitos
- **RF-1. Inicio:** el «+» redondo flotante se cambia por una barra fija abajo, a todo lo ancho y opaca (fondo `canvas`), con el botón «Registrar» (icono `plus`, `Boton` grande), igual que el botón fijo de las otras pestañas. El `ScrollView` deja abajo un hueco de la altura de la barra, así que el final del contenido nunca queda detrás. El nombre accesible sigue siendo «Registrar algo» y abre la misma hoja.
- **RF-2. Estudio:** la barra de «Nueva sesión» pasa a ser opaca y a todo lo ancho, y el hueco inferior del listado se calcula con la altura real de la barra más `TOKENS.spacing.md` (hoy quedan unos 16 px).
- **RF-3. Saltar por ahora:** al saltar se guarda `onboardingSaltado: true` en el perfil (con `onboardingCompletado: false`). En el siguiente arranque no se abre la bienvenida. Completar el alta más tarde pone `onboardingCompletado: true`. `onboardingSaltado` se sanea como booleano y viaja en el respaldo con el perfil.
- **RF-4. Sin datos inventados:** con `onboardingCompletado !== true`:
  - Físico (`renderCabeceraLista`): las celdas Edad, Entrenando, Estatura y Peso muestran «—» y una sola acción «Completar perfil» (abre el alta). El peso sí se muestra si hay un registro de peso real.
  - Configuración (Pasaporte): los mismos campos muestran «—» y «Completar perfil».
  - Los registros de Físico que se guarden no copian edad, antigüedad, altura ni peso base del perfil por defecto (quedan en `null`).
  - Nutrición: sin meta propia (`modo: 'manual'`) no se muestra una meta automática calculada con el perfil por defecto. En su lugar sale «Completa tu perfil para ver tu meta» con el botón «Completar perfil» (como ya hace Inicio con `perfilCompleto`).
  - Agua: la meta automática sin perfil usa 2000 ml fijos, sin «según tu perfil».
  - Gemini (`gemini.js`): sin perfil completo, el prompt no lleva edad, sexo, altura ni peso.
- **RF-5.** Inicio y la Siguiente acción ya miran `perfilCompleto`; no cambian.

## 3. Fuera de alcance
El rediseño del alta (Spec 095). La racha (Spec 099).

## 4. Criterios de Aceptación
- **CA-1:** Test de Inicio: no existe `boton-registrar` flotante redondo; hay un botón «Registrar algo» dentro de una barra con `testID="barra-registrar"`, opaca, y el `contentContainerStyle` tiene `paddingBottom` ≥ altura de la barra + barra de pestañas.
- **CA-2:** Test de Estudio: el `paddingBottom` del listado ≥ alto de la barra de pestañas + alto del botón + `spacing.md`, y la barra tiene `backgroundColor`.
- **CA-3:** Test de `cargarPerfilUsuario`/guardado: `onboardingSaltado` se guarda y se lee; un valor no booleano queda en `false`. Test de App (o de la función que decide): con `onboardingSaltado: true` no se abre la bienvenida; sin perfil, sí.
- **CA-4:** Test de Físico y de Configuración sin perfil completo: no aparecen «182», «74», «16 años» ni «Hombre»; aparece «Completar perfil», que abre el alta completa (no la edición). Con un registro de peso de 80 kg, la celda Peso muestra 80.
- **CA-5:** Test de Nutrición sin perfil ni meta propia: aparece «Completa tu perfil para ver tu meta» y no una cifra de kcal de meta; con meta manual, se ve la meta. Meta de agua: 2000 ml.
- **CA-6:** Test de `gemini.js`: ni el prompt de Físico ni el de comida (foto y texto) llevan «182» ni «Hombre» sin perfil completo. Al completar el alta, `onboardingSaltado` vuelve a `false`.
- **CA-7:** `npm run gate` en verde; snapshots que cambien, justificados.
