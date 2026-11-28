# Spec 036: Repetir la última sesión de un ejercicio

> Redactada por Claude Code el 2026-11-28 (ronda 2 de la noche). La propuesta original de esta ronda era una copia de seguridad local, pero ya existe desde la Spec 025 (`services/respaldo.js`, que cubre todas las claves actuales, incluidas las preferencias y la meta de nutrición). Por eso la 036 pasa a «entrenos más rápidos». El autocompletado del nombre tampoco hace falta: el catálogo ya tiene búsqueda y una fila de ejercicios recientes.

## 1. Problema
Al abrir Live Mode para un ejercicio que ya se hizo antes, la tabla empieza con una serie vacía. El usuario tiene que recordar (o ir a «Ver progreso») qué peso y cuántas repeticiones hizo la última vez y escribirlo serie por serie. Es lo más lento del registro en el gimnasio, con el teléfono en una mano.

## 2. Requerimientos Funcionales
- **RF-1 (Última sesión, lógica pura).** Nueva función `ultimaSesionEjercicio(entrenamientos, nombre)` en `utils/progresoEjercicio.js`:
  - Compara nombres con `normalizarNombre` (sin acentos ni mayúsculas).
  - Toma la fecha válida (`YYYY-MM-DD`) más reciente con ese ejercicio. Si hay varios registros ese día, junta sus series en orden de `creadoEn` ascendente (los que no tienen `creadoEn` cuentan como 0 y conservan su orden original).
  - Las series salen con `seriesDeRegistro` (el legado se expande).
  - Descarta las series con peso 0 y repeticiones 0 a la vez. Si no queda ninguna, devuelve `null`.
  - Devuelve `{ fecha, series: [{ peso, repeticiones }] }` o `null`. Máximo 20 series (las primeras).
- **RF-2 (Tarjeta «La última vez» en Live Mode).** `LiveModeModal` acepta la prop `ultimaSesion` (el resultado de RF-1).
  - Se muestra solo si no es edición, `ultimaSesion` tiene series y la tabla está «sin tocar»: una sola serie con peso y repeticiones vacíos.
  - Va dentro del `ScrollView`, debajo de la tarjeta del ejercicio y antes de la tabla (nunca entre el scroll y la barra inferior, INC-017).
  - Texto: título «La última vez · {día} {d} de {mes}» (con `etiquetaFecha` sin año) y una línea de resumen con las series, por ejemplo «60 × 10 · 60 × 8 · 55 × 8 kg». Si hay más de 5 series, se muestran las 5 primeras y «+N».
  - Botón «Repetir», icono `rotate-ccw`, altura mínima de 44 pt, `accessibilityRole="button"` y etiqueta «Repetir las {n} series del {fecha legible}» («Repetir la serie del …» si es una).
  - Iconos `Feather`, sin emojis, tokens del tema.
- **RF-3 (Repetir).** Al pulsar «Repetir»:
  - La tabla se reemplaza por las series de la última vez (como texto: `String(numero)`), numeradas desde 1.
  - Se cancela el autoguardado pendiente y se guarda el borrador de sesión activa de inmediato (igual que al añadir una serie).
  - Háptico de selección (`vibrarSeleccionBascula`) y anuncio accesible «Series de la última vez cargadas».
  - La tarjeta desaparece (la tabla ya no está sin tocar). Los valores se pueden editar, quitar o añadir como siempre.
  - No arranca el temporizador de descanso ni guarda el ejercicio.
- **RF-4 (Datos desde la vista).** `EntrenamientosView` calcula `ultimaSesion` con `useMemo` a partir de `entrenamientos` y `ejercicioActivo.nombre`, y la pasa a Live Mode. En edición pasa `null`.

## 3. Fuera de alcance
- Rutinas o plantillas de varios ejercicios.
- Sugerencias de progresión (subir peso automáticamente).

## 4. Criterios de Aceptación
- **CA-1:** Tests de `ultimaSesionEjercicio`: nombre con acentos y mayúsculas distintas; varios días (gana el más reciente); dos registros el mismo día ordenados por `creadoEn`; legado sin `seriesDetalle` expandido; fechas inválidas ignoradas; todas las series en 0 → `null`; sin historial → `null`; tope de 20.
- **CA-2:** Test de UI: con `ultimaSesion` y tabla vacía se ve la tarjeta con su título y resumen; al pulsar «Repetir» los inputs muestran los valores, se llama a `guardarSesionActivaDraft` con esas series y la tarjeta desaparece.
- **CA-3:** Test de UI: la tarjeta no aparece en edición (`registroEditando`), ni con un borrador que ya tiene datos, ni con `ultimaSesion = null`.
- **CA-4:** El resumen con más de 5 series muestra «+N»; la etiqueta accesible del botón dice el número real de series.
- **CA-5:** `npm run gate` en verde (lint, tests, bundle). Los snapshots existentes no cambian o, si cambian, se justifica.
- **CA-6:** Emulador `medium_phone` con Expo Go: registrar un ejercicio, abrirlo de nuevo, ver la tarjeta, pulsar «Repetir» y guardar. Con letra al 130 % el título y el botón caben sin cortarse. Datos de prueba borrados después.
