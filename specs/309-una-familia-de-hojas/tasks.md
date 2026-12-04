# Tareas de la Spec 309
- [x] CA-1: token `typography.tituloHoja` (igual a `headline`) y los 31 títulos de hoja, modal y diálogo con `tituloHoja` y `textPrimary` (los de `renderModalBascula` en `cambioFisico/estilosParte2.js` y los de HojaAnadirReciente, HojaBuscarPlato, ModalComidaManual y ModalMetaNutricion en `nutricion/estilosFormulario.js`). Los encabezados de nivel 3, el sub-modal del catálogo y el `nombre` del glosario no cambian.
- [x] CA-2: la X pasa a la derecha en DetalleSesionEstudioModal, GestionMateriasModal, SesionEstudioModal (cambia de sitio con el espaciador) y CatalogoEjerciciosModal (título a la izquierda; «Crear» y la X a la derecha). Todas las X se llaman «Cerrar» y miden `touchTarget.minSize` (ModalAnalisisComida pasa de 36 y DaySummaryModal de 38).
- [x] CA-3: `spacing.md` en los modales a pantalla completa. CatalogoEjerciciosModal: cabecera, barra de búsqueda, filtros y lista (de 16 literal) y estados vacíos (de 20). SesionEstudioModal: cabecera y contenido (de 16 literal). GestionMateriasModal: estado vacío (de 16 literal). Campos y chips no se tocan.
- [x] CA-4: `src/theme/iconos.js` (`ICONOS`). Objetivos, pilar de comida, fila «Comida» de Inicio, recordatorio de entreno y Calorías usan el mapa; el sexo va sin icono (se borran `sexCardIconCircle` y `sexCardIconCircleActive`, que quedaron sin uso); «Guardar» del alta y «Perfil guardado» con `check`; las acciones de IA (análisis de sesión, analizar comida, calcular con IA, calibración del objetivo y pie del resumen de estudio) con el destello. `zap` del implemento «Otro» pasa a `more-horizontal` (también en `constants/catalogoEjercicios.js`) y el de la sugerencia de estudio a `info`.
- [x] CA-5: «Por hábito» con `EncabezadoSeccion`; las cabeceras plegables (Clave de Gemini y Más opciones) con el texto de `EncabezadoSeccion` (`label`, `textMuted`); «Exportar» igual que «Restaurar» (`botonSecundario`; se borran `botonPrimario` y `textoBotonPrimario`, que quedaron sin uso); placeholder «Pega tu clave» / «Pega la clave nueva».
- [x] CA-6: fuera `listaContenido: { paddingTop: 4 }` de EstudioView.
- [x] CA-7: sin cambio de código. `validarPasoActual` ya llama a `fallar` en sexo, fecha, medidas, antigüedad, objetivo, actividad y días, y «Continuar» solo se apaga mientras guarda. El test lo fija.
- [x] CA-8: pista nueva. La serie hecha ya mostraba el check `onAccent` sobre `accent`.
- [x] Test `__tests__/spec309UnaFamilia.test.js` y gate.

## Tests actualizados a propósito
- `spec200CasillaSerie` y `spec306FormulariosYGraficas`: texto nuevo de la pista (CA-8).
- `spec302Mezcla`: la fila «Comida» usa `ICONOS.comida` (`coffee`) (CA-4).
- `spec303BotonesClaros`: el color del icono solo se exige en el objetivo; el sexo ya no tiene icono (CA-4).
- `codigoBarrasUI`, `confirmarDescarteFormularios`, `cronometroEstudioUI`, `spec114PequenosPedidos`, `spec122BuscarPlato`, `spec124Modal`, `spec125UI`, `spec299ModalesSinCajas`: la X se llama «Cerrar» (CA-2). Donde hay dos «Cerrar» (catálogo y su submodal, progreso y glosario, X y botón de abajo) se elige el que toca.
- `spec266`: ModalAnalisisComida tiene dos «Cerrar» (la X y el botón del aviso) (CA-2).
- Snapshots `caracterizacionOnboarding` (sin icono de sexo) y `caracterizacionCambioFisico` (título de la báscula con `tituloHoja`).
