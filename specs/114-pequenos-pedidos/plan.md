# Plan de la Spec 114

Reglas generales: archivos de más de 500 líneas, con grep y por rangos. `aria-*`. Los roles web van por `role` (INC-035). En RNW, `flex: N` necesita base (INC-036). Fechas locales. Inmutabilidad. `mostrarAlerta`. `ModalAccesible` para cada hoja nueva (Spec 108: título, foco y Escape).

1. **Meta de estudio (RF-1).**
   - En `src/services/storage.js`: `cargarMetaEstudio()` y `guardarMetaEstudio(min)`, con la clave `@fitness_tracker_meta_estudio_v1` y validación de entero entre 5 y 720. Hay que añadirla a la lista de claves del respaldo (`respaldo.js`), a «Borrar todo» y a la validación de importación.
   - En `src/utils/estudio*` o en un util nuevo `metaEstudio.js`: `metaEstudioValida(v)` y `META_ESTUDIO_POR_DEFECTO = 60`.
   - En `EstudioView.jsx`: un control «Meta diaria: N min» con «Cambiar». Abre una hoja pequeña con un campo numérico y las chips 30/60/90/120.
   - En `App.js`: cargar la meta y pasarla a `MenuBienvenida`, que la usa en lugar de `META_ESTUDIO_MIN` (líneas 48, 196 y 198). La constante se queda como valor por defecto.
   - Siguiente acción: si alguna regla usa los 60 fijos, cambiarla por la meta.
2. **Archivar materias (RF-2).**
   - En `GestionMateriasModal.jsx`: el botón «Archivar» (o «Recuperar») por materia, y una sección plegable «Archivadas (N)».
   - En storage: `actualizarMateria` con `archivada`, sin cambiar el id.
   - En `SesionEstudioModal.jsx` y en los filtros de `EstudioView.jsx`: filtrar `!m.archivada`, salvo la materia de la sesión que se está editando.
   - Las estadísticas y el historial no filtran.
   - El respaldo acepta el campo opcional.
3. **Agua (RF-3).**
   - En `nutricion/TarjetaAgua.jsx`: los botones «+500 ml» y «Otra cantidad».
   - En `inicio/HojaRegistro.jsx:107`: «+500 ml» junto a «250 ml».
   - Un util `cantidadAguaValida(texto)` con `numeroEstricto`, entero de 50 a 2000. El campo sale en línea, debajo de los botones, con «Sumar» y el error con `TextoErrorCampo` (Spec 108).
   - Se reutiliza la misma función de suma con tope y «Deshacer» que ya usa «+250».
4. **Ánimo y sueño (RF-4).**
   - En `OPCIONES_REGISTRO` (`HojaRegistro.jsx:19`): `{ tipo: 'checkin', icono: 'smile', titulo: 'Ánimo y sueño', ayuda: 'Cómo te sientes y cuánto dormiste', destino: 'Abrir registro' }`.
   - `MenuBienvenida` lo trata abriendo el mismo modal o flujo de `TarjetaCheckin`. Si `TarjetaCheckin` lo resuelve con estado interno, se sube a una prop `abrirCheckin`, o se expone con ref.
5. **Cronómetro en Inicio (RF-5).**
   - Un componente nuevo, `inicio/FranjaCronometro.jsx`, que lee el estado de `useCronometroEstudio` (o lo recibe de App, si el hook vive en `EstudioView`; en ese caso se sube el hook a App para compartir el estado). Muestra «Estudiando · Materia · 12:34», «Pausar» o «Seguir» y «Abrir Estudio».
   - El reloj usa el tick ya existente de `BarraCronometroEstudio`. Se reutiliza la lógica, sin duplicar el intervalo.
6. **«¿Qué significa?» (RF-6).**
   - `src/constants/glosario.js` con `{ termino, explicacion }`: frases de una o dos oraciones, sin jerga.
   - `src/components/base/HojaGlosario.jsx` sobre `ModalAccesible`, con una lista con encabezados de nivel 2.
   - Los botones `BotonTexto` «¿Qué significa?» van en `heatmap/LeyendaNiveles.jsx`, en `entrenamientos/ModalProgresoEjercicio.jsx` y en `PanelConfiguracionLateral` (sección Ayuda).
   - Se abre con un parámetro opcional `enfoque` (por ejemplo `'mapa'`) que lleva el scroll y el foco al término.
7. **Respaldo (RF-7).** En `SeccionRespaldo.jsx`: un `Pressable` desplegable con `aria-expanded`, que muestra los 4 pasos en una lista numerada.
8. **Tests.**
   - Unitarios de `metaEstudioValida` y `cantidadAguaValida`.
   - RNTL de CA-1 a CA-7.
   - Respaldo con la meta y con las materias archivadas (ida y vuelta).
   - Snapshots solo si cambian, justificados.
9. **Cierre.** Gate, Playwright a 390/320 y «Más grande», video de 30 s o menos, `tasks.md`, MEMORY.md y TROUBLESHOOTING.md si aparece una trampa.

## Ajustes tras la revisión (mandan sobre lo anterior)

**Bloqueantes**
- **B1, cronómetro (RF-5).** `useCronometroEstudio` se sube a `App.js` como instancia única y se pasa por props a `EstudioView` y a `MenuBienvenida`. Así hay un solo `estadoRef`, un solo `revisar()` y un solo `persistir`. Se quita la llamada interna de `EstudioView.jsx:170`. El aviso del tope de 12 h se dispara desde App aunque se esté en otra pestaña, con el mismo texto y el mismo háptico. Hay que probarlo. El tiempo visible de la franja se calcula con un hook compartido nuevo, `useAhoraCronometro(estado)`, extraído del `setInterval` de `BarraCronometroEstudio`. La barra y la franja lo usan; solo corre mientras hay un cronómetro en marcha. Los tests de `EstudioView` que dependían del hook interno se reescriben pasándolo por props (tarea propia).
- **B2, glosario en la leyenda (RF-6).** El botón «¿Qué significa?» va como hermano de `LeyendaNiveles`, fuera de su contenedor `role="img"`. Está en Inicio y en «Tu año» (`MapaCalorAnual.jsx:103`).
- **B3, archivar (RF-2).** Nueva `archivarMateria(id, archivada)` en `estudioStorage.js`, dentro de la cola `encolar`, que solo pone o quita `archivada` con spread, sin `validarMateria`. Las listas completas (`useEstudio`, `SesionEstudioModal`, la validación de duplicados y la resolución de nombres) siguen recibiendo todas las materias. Solo se filtra `!archivada` al pintar los selectores y los filtros, salvo la materia de la sesión que se edita. Si al crear una materia su nombre coincide con una archivada, sale el error «Ya existe en Archivadas: recupérala».
- Al archivar la materia del filtro activo, `materiaFiltro` vuelve a «Todas» (`EstudioView.jsx:346`). Con todas las materias archivadas, «Nueva sesión» se porta como si no hubiera materias (el mismo flujo de crear materia), sin tomar `materias[0]` de una archivada.

**Importantes**
- **Meta (RF-1).** «Borrar todo» ya borra por prefijo: solo se prueba. La clave va en `respaldo.js` `CLAVES_EXACTAS`, con el validador `esMetaEstudioValida` (entero de 5 a 720). Al restaurar un valor inválido, la meta se omite y el resto del respaldo sigue (patrón `sanearPreferencias`). Se exporta `STORAGE_KEY_META_ESTUDIO`.
- La constante pasa a llamarse `META_ESTUDIO_POR_DEFECTO` (una sola, en `utils/metaEstudio.js`). `MenuBienvenida` la importa y los tests se actualizan.
- Siguiente acción y `consejoDiario` no usan una meta de estudio: no se tocan.
- App carga la meta en el `Promise.all` (`App.js:~263`) y la guarda en un estado. EstudioView la cambia con un callback de App, así que Inicio se actualiza al momento.
- Las chips de la hoja reutilizan `MINUTOS_RAPIDOS` (`validacionEstudio.js:5`) como `radio`, dentro de un `radiogroup` con nombre.
- **CA-1, precisado.** Se mide la etiqueta accesible `Estudio: 30 de 30 minutos. Abrir Estudio` y el anillo completo (`valor >= meta`). También: restaurar un respaldo sin la clave (queda 60) y uno con 9999 (se omite y queda 60).
- **Agua (RF-3).** No hay «Deshacer» de agua y no se añade (la spec queda corregida: el «−250 ml» sirve para eso).
  - `useSumarVaso` pasa a `sumar(ml)`, con un único candado de módulo que comparten `TarjetaAgua` y la hoja.
  - `TarjetaAgua.cambiar(delta)` lo reutiliza.
  - El anuncio y la confirmación dicen la cantidad que se sumó de verdad (`nuevo − previo`). A 9800 ml, «+500» dice «Sumaste 200 ml (tope de 10 L)».
  - Con 10 L se desactivan «+250», «+500» y «Otra cantidad».
  - «Otra cantidad» acepta decimales con coma y redondea a ml enteros. El rango es de 50 a 2000. CA-3 añade el caso «330,5» → 331 ml.
- **Ánimo y sueño (RF-4).** `MenuBienvenida.jsx:415` intercepta `onElegir('checkin')`: cierra la hoja y, cuando termina el cierre (en `onDismiss`, o al siguiente tick después de que el gestor devuelve el foco), llama a `irACheckin()` con `pedirEdicion` (el patrón de `MenuBienvenida.jsx:95-97`). Con `checkin.cargado` en false, la opción se ve desactivada. Se comprueba en Playwright que el foco acaba en el registro y no en «Registrar». También se mide la hoja con 5 opciones a 320 px con «Más grande» (`tamanoTexto: 'grande'`, el valor real del ajuste), y el `ScrollView` tiene que cubrirla.
- **Glosario (RF-6).**
  - El botón es `Boton variante="fantasma"` (no existe `BotonTexto`).
  - Cada pantalla que lo abre tiene su propio estado y su propio `ModalAccesible` con `cerrarConEscape`. Con dos modales apilados (Progreso del ejercicio → glosario), Escape cierra solo el de arriba, y hay que probarlo.
  - El foco va al título y `enfoque` solo hace scroll al término, sin moverle el foco.
  - Cada término es un encabezado de nivel 2 seguido de su explicación.
  - Antes de escribir un término, comprobar que ese elemento existe en la app con ese nombre (el número de la barra de pestañas, la tendencia de peso). Si no existe, se quita.
- **CA ampliados.**
  - CA-2: archivar la materia del filtro activo; todas archivadas; editar una sesión de una materia archivada; crear una materia con el nombre de una archivada.
  - CA-5: en pausa sale «Seguir»; «Abrir Estudio» cambia de pestaña; el tope de 12 h avisa estando en Inicio.
  - CA-6: Escape o Atrás en los tres sitios; los términos tienen `role=heading`.
  - CA-8: «Más grande» = `tamanoTexto: 'grande'`, sin textos recortados.

**Menores**
- Los util nuevos van en `src/utils/metaEstudio.js` y `src/utils/cantidadAgua.js`.
- `SeccionRespaldo.jsx` está en `src/components/`. Los 4 pasos van en la constante `PASOS_PASAR_RESPALDO`, y el desplegable usa `aria-expanded`.
- Leer por rangos `PanelConfiguracionLateral`, `EstudioView`, `MenuBienvenida` y `storage.js`.
- **Re-revisión (PLAN_APROBADO), menores:**
  - Hay 9 archivos de test que renderizan `<EstudioView>`: `cronometroEstudioUI`, `estudioSemanasAnteriores`, `estudioV2`, `letraGrande`, `registrarYSaltar`, `registroRapido`, `spec108Nombres`, `tecladoYFoco` y `cronometroEstudio`. Para ellos se crea en `test-utils/` un helper compartido, `EstudioConCrono`, un host que llama al hook y pasa `crono`. El test «desmontar y volver a montar → 10:00» remonta el host. El host respeta el `AppState` simulado.
  - El reintento de `registradoSinBorrar` también se hace en `limpiar`, porque con el hook en App ya no hay montajes al volver a Estudio.
  - «Sin duplicar» quiere decir «un intervalo por cada consumidor visible».
  - `respaldo.js` está en `src/services/`.
