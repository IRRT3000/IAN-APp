# Tareas de la Spec 107: no perder lo escrito

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (3 bloqueantes), incorporados en «Ajustes tras la revisión» de plan.md, que manda sobre el resto. Tests obligatorios extra: instantánea con cargas asíncronas (B1), ida y vuelta de objetivoElegido en el respaldo (B2) y reconciliación del historial (B3). Las decisiones D1–D4 son de ian.

- [x] 1. RF-1: confirmar al salir de «Editar perfil» o de las metas (instantánea, `pedirCierre` en la X, en el primer paso y en `onRequestClose`, y el BackHandler de App).
  - Hecho: `useEstadoOnboarding` arma la foto con los mismos valores del inicio y expone `hayCambios`; los `.then` de agua y meta semanal la mueven solo si no se tocó nada. `onCerrarSinGuardar` en el primer paso; BackHandler de App devuelve `true` sin cerrar. Tests: `spec107Onboarding.test.js` (B1 comprobado quitando la lógica: fallan 2).
- [x] 2. RF-2: `trampaHistorial.js` con tests, conectado en `ModalAccesibleWeb`.
  - Hecho: reconciliación a 50 ms, `ignorarPop` caduca a 500 ms, el de arriba por `gestor.esSuperior`. Chromium: con «Editar perfil» y el nombre cambiado, `goBack()` deja la URL y abre la pregunta; el segundo Atrás la cierra; «Descartar» cierra todo con un solo `back()`. Capturas `rf2-*.png`.
- [x] 3. RF-3: 400 ms sin toques en la barra de pestañas tras cerrar un modal.
  - Hecho: la marca vive en `utils/ultimoCierreModal.js` (no en `ModalAccesible`, porque varios tests lo simulan) y se reinicia en `setupComponentes`. En nativo, `ModalNativo` envuelve el `<Modal>`.
- [x] 4. RF-4: reproducir y arreglar la bienvenida tras «Borrar todo».
  - No se reproduce en el export web actual (perfil completo, perfil «saltado», «reducir movimiento» y 1280 px): la bienvenida sale a los 300 ms sin recargar y `localStorage` queda vacío (M9: la marca `onboardingSaltado` se borra con la clave del perfil). Lo más probable es que el fallo del inventario fuera anterior al `manejarDatosBorrados` de la Spec 103. Sin cambio de código; queda el test CA-10 y uno nuevo con perfil «saltado» en `borrarTodo.test.js`. Capturas `rf4-*.png`.
- [x] 5. RF-5: `objetivoElegido` y el chip marcado sin perfil.
  - Hecho: base `false`, `cargarPerfilUsuario` solo acepta `true`, `actualizarObjetivoPerfil` escribe `true`; viaja en el respaldo (test de ida y vuelta). Desde la segunda elección sin perfil se ofrece Deshacer.
- [x] 6. RF-6: «Cámara» oculta en la web.
  - Hecho: en la web «Galería» pasa a primario y ocupa la fila (316 px a 390). Captura `rf6-fisico-web.png`.
- [x] 7. RF-7: contador «n/60» en los nombres de materia.
  - Hecho: `base/ContadorCaracteres` (color `danger`, no hay token de aviso; anuncia una vez por llegada).
- [x] 8. RF-8: orden de la sesión en los ejercicios del día.
  - Hecho: `utils/ordenSesionDia.js` (`registrosDelDiaEnOrden`); la lista usa `id` como clave, ningún índice depende de la posición.
- [x] 9. RF-9: media de Estudio desde la primera semana con datos.
  - Hecho: `mediaSemanal(semanas, { desde })` y `primeraSemanaConDatos`. Se actualizaron dos expectativas viejas (66 → 265 min y 8 → 60 min). Los textos «8 semanas» son de la gráfica, no de la media.
- [x] 10. Tests y `npm run gate`.
  - `npm run gate` en verde: 179 suites, 2683 tests. Capturas en `/tmp/claude-0/impl107/`; el video lo hace la sesión principal (no es una desviación).
  - Arreglos tras la revisión de código: texto de Deshacer sin perfil, ritmo por defecto fuera de `hayCambios`, `diasElegidos` fuera de la foto, Atrás antes de reconciliar y contador abierto en el tope.
