# Plan: Spec 107, no perder lo escrito

`OnboardingBienvenidaModal`, `storage.js`, `SesionEstudioModal`, `EntrenamientosView` y `App.js` son archivos largos: usa grep y lee solo rangos. No pases prettier sobre archivos completos.

## 1. RF-1. Confirmar al salir de «Editar perfil» o de las metas
- En `OnboardingBienvenidaModal.jsx`, un objeto `camposEditables` con lo que el usuario puede cambiar en el flujo de edición o de metas: nombre, sexo, fecha de nacimiento (año, mes y día), estatura, peso inicial, fecha de inicio de entreno, objetivo, nivel de actividad, días de entreno, días elegidos, ritmo, proteína, grasa, ajuste de kcal y agua.
  - `hayCambios = JSON.stringify(camposEditables) !== instantanea`.
- **La instantánea.**
  - Se toma cuando el modal pasa a visible, después de que `useEstadoOnboarding` haya cargado `perfilInicial`. Revisa en ese hook cómo y cuándo resetea los campos.
  - Lo más robusto es un efecto con dependencias `[visible, escena]` que la toma la primera vez que `visible` es verdadero y la escena es la del primer paso del flujo.
  - Al cerrar (`visible` falso), se pone a null. Mientras sea null, `hayCambios` es falso.
- `pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar })`. Úsalo en estos sitios:
  1. La rama final de `onRequestClose`.
  2. El cierre desde el primer paso de `handleRetrocederPaso` en `useAccionesOnboarding.js:447-451`. Pásale `pedirCierre` como prop nueva, `onCerrarSinGuardar`, y deja `onCerrar` para el cierre tras guardar.
  3. La X de `renderCabeceraWizard.js:53-60`, a través de `ctxRender`.
- `App.js:324-327` (BackHandler): `cerrarOnboarding()` directo saltaría la pregunta. En nativo, el `Modal` ya recibe `onRequestClose` con el Atrás de Android mientras está abierto. Comprueba si ese handler de App llega a ejecutarse con el modal visible; si es así, haz que no cierre (`return true`) y que se encargue el `onRequestClose` del modal.
- Tests en RNTL: con cambios pregunta, sin cambios no pregunta, y Guardar no pregunta.

## 2. RF-2. Atrás del navegador
- Nuevo `src/utils/trampaHistorial.js`, puro, con dependencias inyectadas: `crearTrampaHistorial({ history, escucharPopstate })`.
  - Lleva la cuenta de las «aperturas».
  - Al pasar de 0 a 1, `history.pushState({ ixnModal: true }, '')`.
  - En `popstate`: si hay modales, llama a `alVolver()` del de arriba (el último registrado) y vuelve a hacer `pushState`. Si en ese momento hay una bandera de «ignorar», la limpia y no hace nada.
  - Al pasar de 1 a 0 por otra vía que no sea `popstate`, pone la bandera de ignorar y llama a `history.back()`.
  - API: `registrar(id, alVolver)` devuelve `quitar()`.
- `ModalAccesible.jsx` (`ModalAccesibleWeb`): cuando `visible`, registra el modal con `onRequestClose` como `alVolver` y lo quita al cerrarse o desmontarse. Usa una sola instancia por módulo, como `gestor`. Solo en la web y si existe `window.history`.
- Hay que considerar el caso de un `popstate` que cierra el modal: el modal deja de estar visible y su `quitar()` cuenta de 1 a 0. Ahí no se debe llamar a `back()`, porque la entrada ya la consumió el usuario. Para eso, la trampa marca «cerrando por popstate» durante esa llamada y, si el modal sigue abierto (por ejemplo, porque pregunta por los cambios), vuelve a empujar la entrada. Cubre estos casos en el test.

## 3. RF-3. Toque fantasma
- En `ModalAccesible.jsx`, una variable de módulo `ultimoCierreMs`, que se actualiza en la web y en nativo cuando un modal pasa de visible a oculto. Exporta `msDesdeUltimoCierreModal(ahora = Date.now())`.
- `BarraNavegacionInferior.jsx`, en `manejarPulsarTab`: si `msDesdeUltimoCierreModal() < 400`, ignora el toque.
- El tope de 400 ms va en una constante exportada.

## 4. RF-4. Bienvenida tras borrar
- Reproduce con Playwright en un export de la web:
  1. Perfil sembrado.
  2. Configuración y luego «Borrar todos los datos».
  3. Confirmar.
  4. Comprobar si sale la bienvenida.
- Pistas para buscar la causa:
  - el `setTimeout` de 220 ms de `manejarDatosBorrados` (`App.js:313-318`) contra `sincronizarDatos`;
  - `setVersionDatos`, que remonta vistas;
  - que el modal de bienvenida se abra mientras se cierra el panel;
  - `onboardingVisible`, que ya podría ser true y quedarse igual;
  - `debeAbrirBienvenida`.
- Arregla la causa. Deja un test, o al menos anota en tasks.md por qué no se reprodujo.

## 5. RF-5. Objetivo sin perfil
- `storage.js`, en `actualizarObjetivoPerfil` (línea 566): guarda también `objetivoElegido: true`.
  - Comprueba que `cargarPerfilUsuario` conserva el campo (reconstruye el objeto) y que `guardarPerfil` o el alta no lo borran.
  - Sanéalo como booleano.
- `renderCabeceraLista.js`: `objetivoActivo = perfilReal || perfilActivo?.objetivoElegido === true ? (perfilActivo?.objetivo || base) : null`.
- `useAccionesCambioFisico.js:53`: la misma regla para `anterior`. El anuncio «Objetivo X guardado» se mantiene la primera vez.
- Revisa que el respaldo o los topes no rechacen el campo nuevo.

## 6. RF-6. Cámara en la web
- `renderCabeceraLista.js:150-170`: si `Platform.OS === 'web'`, no se pinta el botón «Cámara» y «Galería» va a lo ancho. Ajusta el estilo para que no quede la mitad vacía.

## 7. RF-7. Contador del nombre de la materia
- Nuevo componente pequeño, `ContadorCaracteres({ actual, max })`, en `components/base/`, si no existe ya uno.
  - Pinta el texto «n/max» con el estilo del contador de apuntes de `SesionEstudioModal`.
  - Al llegar a max, el color pasa a aviso (`TOKENS.colors.warning` o el token que exista; comprueba el nombre) y anuncia «Máximo 60 caracteres» con `anunciar`, una sola vez cada vez que se llega.
- Se usa debajo de los tres campos de nombre: `SesionEstudioModal.jsx:378-388` y `GestionMateriasModal.jsx:198-206` y `:288-296`, con `MATERIA_MAX`.

## 8. RF-8. Orden del día
- `EntrenamientosView.jsx:343-345`: después de filtrar, ordena de forma estable.
  - Si los dos registros tienen `creadoEn` numérico, por `creadoEn` ascendente.
  - Si no, por el índice inverso en `entrenamientos`.
- Comprueba qué campo de fecha de creación tiene un registro de entreno en `storage.js:~896`: puede ser `creadoEn`, `timestamp` o el `id` con `Date.now()`.
- Revisa que ningún índice de la UI (expandido, editar, borrar) dependa de la posición y no del `id`.

## 9. RF-9. Media de Estudio
- `estadisticasEstudio.js`: `mediaSemanal(semanas, { desde } = {})` filtra las semanas con `inicio >= desde`. Sin `desde`, se comporta como hoy.
  - Nueva `primeraSemanaConDatos(sesiones, hoy)`, que devuelve el `inicioSemana` del registro válido más antiguo, o null.
- `EstadisticasEstudioCard.jsx:65`: pasa `desde`. Si es null, la media es 0 como hoy.
- Revisa los textos de la tarjeta, por si dicen «últimas 8 semanas».

## 10. Tests y cierre
- Tests de cada RF.
- `npm run gate`.
- Verificación en Chromium: RF-2, RF-4 y RF-6, y un video de 30 segundos o menos con Atrás en «Editar perfil» y la bienvenida tras borrar.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. Instantánea de RF-1.** No se toma con un efecto `[visible, escena]`.
  - Se guarda un `valorInicialRef`, que actualizan el propio init de `useEstadoOnboarding.js:193-335` al terminar y los `.then` de `cargarMetaAgua` (setAguaElegidaMl, l.~310) y de `cargarMetaSemanal` (setDiasEntrenoSemana, l.~318).
  - Los `.then` solo lo actualizan mientras el usuario no haya editado nada. Para saberlo, se compara el valor actual con la instantánea vigente antes de pisarla.
  - El hook expone `instantaneaInicial` (o `hayCambios`) al modal.
  - La escena de entrada sale de `escenaDeEntrada` (l.35), no de una constante.
  - Solo entran campos editables. Test obligatorio: abrir en `metas` con agua guardada, esperar las promesas, pulsar la X y comprobar que no hay pregunta. Lo mismo en `Editar perfil` sin `diasEntrenoSemana` en el perfil.
- **B2. `objetivoElegido` (RF-5).**
  - `src/services/storage.js:386-398` (`cargarPerfilUsuario`) devuelve `objetivoElegido: parsed.objetivoElegido === true`.
  - `PERFIL_USUARIO_BASE.objetivoElegido = false`.
  - `actualizarObjetivoPerfil` (l.566) escribe `true`.
  - Revisar `guardarPerfilCompletoUsuario` (l.416) y el saneado del respaldo. Test de ida y vuelta de un respaldo.
- **B3. Trampa de historial (RF-2).** Se reconcilia en lugar de usar contadores síncronos.
  - Estado: `n` (modales registrados), `hayEntrada` e `ignorarPop`.
  - `registrar(id)` y `quitar(id)` cambian `n` y llaman a `programarReconciliacion()`, diferida con un `setTimeout` de unos 50 ms y cancelable.
  - Reconciliar:
    - si `n > 0` y no `hayEntrada`, hace `pushState` y `hayEntrada = true`;
    - si `n === 0` y `hayEntrada`, pone `ignorarPop = true`, llama a `back()` y `hayEntrada = false`.
  - En `popstate`:
    - si `ignorarPop`, lo apaga y sale;
    - si `n === 0`, no hace nada (comportamiento de hoy, también con Adelante);
    - si no, `hayEntrada = false`, llama a `alVolver` del modal de arriba y programa la reconciliación (vuelve a empujar si el modal sigue abierto, por ejemplo con la pregunta de descartar).
  - El modal de arriba lo decide `gestor.esSuperior(id)`, el mismo orden que el gestor, no el orden de registro.
  - En `ModalAccesibleWeb`, el registro va con deps `[visible, id]`, y `onRequestClose` se lee desde un `ref` que se actualiza en cada render. La limpieza del efecto (también al desmontar) llama a `quitar`.
  - Tests con `history` falso y fake timers:
    - modales anidados (Editar perfil y su diálogo de descartar): un primer Atrás abre la pregunta, el segundo cierra el diálogo y «Descartar» cierra los dos con un solo `back()`;
    - cerrar por botón;
    - desmontar;
    - un cierre y una apertura en el mismo instante (sin `back()` ni `push` de más);
    - `popstate` sin modales.
- **I5. RF-3.** `ultimoCierreMs` empieza en `-Infinity`.
  - Se actualiza en la limpieza del efecto (al pasar a oculto o al desmontar), en la web y en nativo.
  - En nativo, envolver el `<Modal>` en un componente con ese efecto.
- **I6. BackHandler de App.js:324-327.** Con «Editar perfil» o las metas abiertos, `return true` sin cerrar, porque el `onRequestClose` del modal se ocupa (con comentario). El alta nueva sigue igual.
- **I7.** «Saltar» y `saltarOnboarding` no pasan por `pedirCierre`. Guardar y `handleFinalizarCelebracion` cierran sin preguntar. Hay test de cada uno.
- **I8. Orden del día (RF-8).** Los registros de entreno nuevos ya tienen `creadoEn` (`storage.js:678/700/896`) y editar lo conserva (l.733).
  - Clave única: cada registro del día lleva su índice en `entrenamientos`.
  - Los que no tienen `creadoEn` van antes, ordenados por índice descendente (el almacén guarda el más nuevo primero).
  - Los que sí tienen `creadoEn` van después, por `creadoEn` ascendente y, en empate, por índice descendente.
  - Tests: todos con `creadoEn`, ninguno con `creadoEn` y mezcla.
- **M9. RF-4.** Comprobar primero con Playwright si `onboardingSaltado` sigue en true, si la clave del perfil se borra y si `abrirAltaCompleta` limpia el timer. Test: `AsyncStorage` vacío, `manejarDatosBorrados` y `onboardingVisible` verdadero.
- **M10.** Paréntesis explícitos en la expresión de `objetivoActivo`.
- **M11. RF-9.** Comprobar que los elementos de `minutosPorSemana` traen `inicio` (sí lo traen) y revisar los textos «8 semanas» de `EstadisticasEstudioCard.jsx`.
- **M12 (re-revisión).** `ignorarPop` caduca a los ~500 ms, para no tragarse un `popstate` ajeno, con su test.
